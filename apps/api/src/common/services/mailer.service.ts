import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { environment } from '../../config/environment';
import { SecurityService } from './security.service';

@Injectable()
export class MailerService {
  private readonly logger = new Logger(MailerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly security: SecurityService,
  ) {}

  async queue(
    templateCode: string,
    toEmail: string,
    variables: Record<string, string>,
    secureKeys: string[] = [],
  ) {
    const template = await this.prisma.emailTemplate.findUniqueOrThrow({
      where: { code: templateCode },
    });
    if (!template.isActive) throw new Error(`Email template ${templateCode} is inactive.`);
    const interpolate = (source: string, redact: boolean) =>
      source.replace(/\{\{(\w+)\}\}/gu, (_, key: string) => {
        if (!(key in variables)) throw new Error(`Missing email variable: ${key}`);
        return redact && secureKeys.includes(key) ? '[secure-link]' : variables[key]!;
      });
    const bodyText = interpolate(template.bodyText, false);
    const redactedBody = interpolate(template.bodyText, true);
    const subject = interpolate(template.subject, false);
    const log = await this.prisma.emailLog.create({
      data: { toEmail, subject, bodyText: redactedBody, status: 'QUEUED' },
    });
    const payload = this.security.encrypt(JSON.stringify({ toEmail, subject, bodyText }));
    await this.prisma.outbox.create({
      data: { type: 'email', payload: { emailLogId: log.id, payload } },
    });
    setImmediate(
      () => void this.processPending().catch((error: unknown) => this.logger.error(error)),
    );
    return log.id;
  }

  async processPending() {
    if (environment.emailMode !== 'database') return;
    const jobs = await this.prisma.outbox.findMany({
      where: { type: 'email', status: 'PENDING', availableAt: { lte: new Date() } },
      take: 20,
    });
    await mkdir(environment.mailRoot, { recursive: true });
    for (const job of jobs) {
      const claimed = await this.prisma.outbox.updateMany({
        where: { id: job.id, status: 'PENDING' },
        data: { status: 'PROCESSING', attempts: { increment: 1 } },
      });
      if (!claimed.count) continue;
      const input = job.payload as { emailLogId: string; payload: string };
      try {
        const message = JSON.parse(this.security.decrypt(input.payload)) as {
          toEmail: string;
          subject: string;
          bodyText: string;
        };
        await writeFile(
          resolve(environment.mailRoot, `${input.emailLogId}.json`),
          JSON.stringify(message, null, 2),
          { mode: 0o600 },
        );
        await this.prisma.$transaction([
          this.prisma.outbox.update({
            where: { id: job.id },
            data: { status: 'PROCESSED', processedAt: new Date() },
          }),
          this.prisma.emailLog.update({
            where: { id: input.emailLogId },
            data: { status: 'SENT', sentAt: new Date() },
          }),
        ]);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown delivery error';
        const failed = job.attempts + 1 >= 5;
        await this.prisma.$transaction([
          this.prisma.outbox.update({
            where: { id: job.id },
            data: {
              status: failed ? 'FAILED' : 'PENDING',
              lastError: message,
              availableAt: new Date(Date.now() + 30_000),
            },
          }),
          this.prisma.emailLog.update({
            where: { id: input.emailLogId },
            data: { status: failed ? 'FAILED' : 'RETRYING', error: message },
          }),
        ]);
      }
    }
  }
}
