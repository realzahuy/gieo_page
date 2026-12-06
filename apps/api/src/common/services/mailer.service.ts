import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import * as QRCode from 'qrcode';
import { PrismaService } from '../../prisma/prisma.service.js';
import { environment } from '../../config/environment.js';
import { SecurityService } from './security.service.js';

/**
 * A QR code drawn in the HTML body as table cells with background colours, not as an image:
 * mail clients that block images (Gmail does for messages in Spam) still show it.
 */
export interface HtmlQrCode {
  /** The text the QR code encodes. */
  value: string;
  /** Short line rendered above the code. */
  caption?: string;
}

export interface QueueOptions {
  qrCodes?: HtmlQrCode[];
}

interface QueuedMessage {
  toEmail: string;
  subject: string;
  bodyText: string;
  qrCodes?: HtmlQrCode[];
}

const QR_DARK = '#005447';
const QR_LIGHT = '#ffffff';
/** Size of one QR module in pixels. */
const QR_CELL = 6;
/** Light modules around the code, so scanners find its edges. */
const QR_QUIET_ZONE = 4;

/**
 * Renders a QR code as one table per row. Runs of same-coloured modules share one cell, which
 * keeps the markup small enough that Gmail does not clip the message.
 */
function renderQrTable(value: string) {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: 'M' });
  const size = modules.size + QR_QUIET_ZONE * 2;
  const isDark = (row: number, column: number) => {
    const r = row - QR_QUIET_ZONE;
    const c = column - QR_QUIET_ZONE;
    return r >= 0 && c >= 0 && r < modules.size && c < modules.size && modules.get(r, c) === 1;
  };
  const rows: string[] = [];
  for (let row = 0; row < size; row += 1) {
    const cells: string[] = [];
    let column = 0;
    while (column < size) {
      const dark = isDark(row, column);
      let run = 1;
      while (column + run < size && isDark(row, column + run) === dark) run += 1;
      const width = run * QR_CELL;
      const colour = dark ? QR_DARK : QR_LIGHT;
      // Attributes over CSS where they suffice: every byte repeats hundreds of times.
      cells.push(
        `<td width="${width}" height="${QR_CELL}" bgcolor="${colour}" style="background:${colour}"></td>`,
      );
      column += run;
    }
    rows.push(
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ` +
        `style="border-collapse:collapse;margin:0 auto;font-size:0;line-height:0">` +
        `<tr style="height:${QR_CELL}px">${cells.join('')}</tr></table>`,
    );
  }
  return (
    `<div role="img" aria-label="Mã QR" style="display:inline-block;font-size:0;line-height:0">` +
    rows.join('') +
    `</div>`
  );
}

function escapeHtml(value: string) {
  return value
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
}

function renderHtml(message: QueuedMessage) {
  const paragraphs = escapeHtml(message.bodyText)
    .replace(/(https?:\/\/[^\s<]+)/gu, '<a href="$1">$1</a>')
    .split(/\n{2,}/u)
    .map((block) => `<p style="margin:0 0 16px">${block.replace(/\n/gu, '<br>')}</p>`)
    .join('');
  const qrCodes = (message.qrCodes ?? [])
    .map(
      (qr) =>
        `<div style="margin:24px 0;text-align:center">` +
        (qr.caption
          ? `<p style="margin:0 0 12px;font-weight:600">${escapeHtml(qr.caption)}</p>`
          : '') +
        renderQrTable(qr.value) +
        `</div>`,
    )
    .join('');
  return (
    `<!doctype html><html><body style="margin:0;padding:24px;background:#f5f7f6">` +
    `<div style="max-width:560px;margin:0 auto;padding:32px;background:#ffffff;border-radius:12px;` +
    `font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1a2b27">` +
    paragraphs +
    qrCodes +
    `</div></body></html>`
  );
}

/** Safety-net sweep of the outbox; normal mail is sent at once and retried after 30 s. */
const SWEEP_INTERVAL_MS = 2 * 60 * 60 * 1000;
/** A send takes seconds: a job still PROCESSING after this was cut off by a restart. */
const STALE_PROCESSING_MS = 5 * 60 * 1000;
const RETRY_DELAY_MS = 30_000;
const MAX_ATTEMPTS = 5;

@Injectable()
export class MailerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MailerService.name);
  private transporter: Transporter | null = null;
  private sweep: NodeJS.Timeout | undefined;

  constructor(
    private readonly prisma: PrismaService,
    private readonly security: SecurityService,
  ) {}

  /** Sends what a previous run left waiting, then sweeps every 2 hours. */
  onModuleInit() {
    const run = () =>
      void this.processPending().catch((error: unknown) => this.logger.error(error));
    setImmediate(run);
    this.sweep = setInterval(run, SWEEP_INTERVAL_MS);
    this.sweep.unref();
  }

  onModuleDestroy() {
    clearInterval(this.sweep);
  }

  async queue(
    templateCode: string,
    toEmail: string,
    variables: Record<string, string>,
    options: QueueOptions = {},
  ) {
    const template = await this.prisma.emailTemplate.findUniqueOrThrow({
      where: { code: templateCode },
    });
    if (!template.isActive) throw new Error(`Email template ${templateCode} is inactive.`);
    const interpolate = (source: string) =>
      source.replace(/\{\{(\w+)\}\}/gu, (_, key: string) => {
        if (!(key in variables)) throw new Error(`Missing email variable: ${key}`);
        return variables[key]!;
      });
    const bodyText = interpolate(template.bodyText);
    const subject = interpolate(template.subject);
    const message: QueuedMessage = { toEmail, subject, bodyText };
    if (options.qrCodes?.length) message.qrCodes = options.qrCodes;
    // No sent-mail log is kept: the message only lives, encrypted, in the outbox job.
    const payload = this.security.encrypt(JSON.stringify(message));
    const job = await this.prisma.outbox.create({ data: { payload: { payload } } });
    setImmediate(
      () => void this.processPending().catch((error: unknown) => this.logger.error(error)),
    );
    return job.id;
  }

  async processPending() {
    if (environment.emailMode !== 'database' && environment.emailMode !== 'smtp') return;
    await this.releaseStale();
    const jobs = await this.prisma.outbox.findMany({
      where: { status: 'PENDING', availableAt: { lte: new Date() } },
      take: 20,
    });
    let retryLater = false;
    for (const job of jobs) {
      // availableAt doubles as the claim time while PROCESSING (see releaseStale).
      const claimed = await this.prisma.outbox.updateMany({
        where: { id: job.id, status: 'PENDING' },
        data: { status: 'PROCESSING', attempts: { increment: 1 }, availableAt: new Date() },
      });
      if (!claimed.count) continue;
      const input = job.payload as { payload: string };
      try {
        const message = JSON.parse(this.security.decrypt(input.payload)) as QueuedMessage;
        await this.deliver(job.id, message);
        // Sent: nothing about the message is kept.
        await this.prisma.outbox.delete({ where: { id: job.id } });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown delivery error';
        this.logger.error(`Email ${job.id} delivery failed: ${message}`);
        if (job.attempts + 1 >= MAX_ATTEMPTS) {
          // Out of attempts: drop the message; the server log keeps the reason.
          this.logger.error(`Email ${job.id} dropped after ${MAX_ATTEMPTS} attempts.`);
          await this.prisma.outbox.delete({ where: { id: job.id } });
          continue;
        }
        await this.prisma.outbox.update({
          where: { id: job.id },
          data: {
            status: 'PENDING',
            lastError: message,
            availableAt: new Date(Date.now() + RETRY_DELAY_MS),
          },
        });
        retryLater = true;
      }
    }
    if (retryLater) {
      setTimeout(
        () => void this.processPending().catch((error: unknown) => this.logger.error(error)),
        RETRY_DELAY_MS + 1_000,
      ).unref();
    }
  }

  /**
   * Jobs cut off mid-send (API restarted) stay PROCESSING forever otherwise: put them back in
   * the queue, or drop them once they have used every attempt. The message may then be sent
   * twice if the cut came after the mail server accepted it.
   */
  private async releaseStale() {
    const stale = {
      status: 'PROCESSING',
      availableAt: { lt: new Date(Date.now() - STALE_PROCESSING_MS) },
    };
    const dropped = await this.prisma.outbox.deleteMany({
      where: { ...stale, attempts: { gte: MAX_ATTEMPTS } },
    });
    if (dropped.count)
      this.logger.error(`${dropped.count} email(s) dropped: interrupted ${MAX_ATTEMPTS} times.`);
    await this.prisma.outbox.updateMany({
      where: stale,
      data: { status: 'PENDING', availableAt: new Date() },
    });
  }

  private async deliver(jobId: string, message: QueuedMessage) {
    if (environment.emailMode === 'smtp') {
      const { from } = environment.smtp;
      await this.smtp().sendMail({
        from: from || undefined,
        to: message.toEmail,
        subject: message.subject,
        text: message.bodyText,
        html: renderHtml(message),
      });
      return;
    }
    await mkdir(environment.mailRoot, { recursive: true });
    await writeFile(
      resolve(environment.mailRoot, `${jobId}.json`),
      JSON.stringify(message, null, 2),
      { mode: 0o600 },
    );
  }

  private smtp() {
    if (this.transporter) return this.transporter;
    const { host, port, secure, requireTls, user, password } = environment.smtp;
    if (!host) throw new Error('EMAIL_HOST is not configured.');
    this.transporter = createTransport({
      host,
      port,
      secure,
      requireTLS: !secure && requireTls,
      auth: user ? { user, pass: password } : undefined,
    });
    return this.transporter;
  }
}
