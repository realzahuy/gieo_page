'use client';

import Image from 'next/image';
import { useCallback, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cn } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { useModalDialog } from '@/client/hooks/use-modal-dialog';
import { formatDate, statusLabel } from '@/lib/format';
import { Button } from '@/client/components/ui/button';
import { Checkbox, FormMessage, Honeypot, TextField } from '@/client/components/forms/fields';

type RegistrationEvent = { slug: string; title: string; venue: string; when: string };
type Result = { status: string; qrDataUrl: string; registeredAt: string };
type Registration = Result | { accepted: true };

/**
 * "Đăng ký tham dự" button that opens the registration form in a modal dialog.
 * Unscheduled events show a notice instead of the button.
 */
export function RegistrationDialog({
  event,
  scheduled,
  full,
}: {
  event: RegistrationEvent;
  scheduled: boolean;
  full: boolean;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const backdropPressed = useRef(false);
  const close = useCallback(() => {
    backdropPressed.current = false;
    setOpen(false);
  }, []);
  const dialog = useModalDialog(open, close, trigger);

  if (!scheduled)
    return (
      <FormMessage tone="success">
        Lịch sự kiện đang chờ xác nhận. Biểu mẫu đăng ký sẽ mở khi thời gian và địa điểm được công
        bố.
      </FormMessage>
    );

  if (full) return <FormMessage tone="error">Sự kiện đã đủ chỗ.</FormMessage>;

  return (
    <>
      <Button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="w-full"
      >
        Đăng ký tham dự
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="registration-title"
        onPointerDown={(event) => {
          backdropPressed.current = event.button === 0 && event.target === event.currentTarget;
        }}
        onPointerUp={(event) => {
          if (event.target !== event.currentTarget) backdropPressed.current = false;
        }}
        onPointerCancel={() => {
          backdropPressed.current = false;
        }}
        onClick={(event) => {
          const closeFromBackdrop = backdropPressed.current && event.target === event.currentTarget;
          backdropPressed.current = false;
          if (closeFromBackdrop) close();
        }}
        className="text-ink backdrop:bg-brand-900/60 m-auto max-h-[min(90svh,52rem)] w-[min(100%-2rem,36rem)] max-w-none overflow-visible bg-transparent p-0 opacity-0 transition-[opacity,overlay,display] transition-discrete duration-300 open:flex open:flex-col open:opacity-100 starting:open:opacity-0"
      >
        {open ? <RegistrationForm event={event} onClose={close} /> : null}
      </dialog>
    </>
  );
}

/** Guest/member event registration that returns a personal QR ticket. */
function RegistrationForm({ event, onClose }: { event: RegistrationEvent; onClose: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  async function submit(formEvent: React.FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = formEvent.currentTarget;
    const values = new FormData(form);
    setPending(true);
    setError('');
    try {
      const registration = await api<Registration>(`/public/events/${event.slug}/register`, {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.get('fullName'),
          email: values.get('email'),
          phone: values.get('phone') || undefined,
          organization: values.get('organization') || undefined,
          attendeeRole: values.get('attendeeRole') || undefined,
          consent: values.get('consent') === 'on',
          website: values.get('website') || undefined,
        }),
      });
      if (!('qrDataUrl' in registration)) return;
      form.reset();
      setResult({
        status: registration.status,
        qrDataUrl: registration.qrDataUrl,
        registeredAt: registration.registeredAt,
      });
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : 'Không thể gửi đăng ký. Vui lòng thử lại.',
      );
    } finally {
      setPending(false);
    }
  }

  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      aria-label="Đóng"
      className={cn(
        'ml-auto grid size-11 shrink-0 cursor-pointer place-items-center transition-opacity hover:opacity-75',
        result ? 'text-white' : 'text-ink',
      )}
    >
      <X size={24} aria-hidden="true" />
    </button>
  );

  return (
    <>
      {result ? <div className="flex shrink-0 justify-end pb-2">{closeButton}</div> : null}
      <div className="rounded-card flex min-h-0 flex-col overflow-hidden bg-white shadow-[0_24px_64px_rgb(0_32_27/0.3)]">
        {!result ? (
          <div className="flex shrink-0 items-start justify-between gap-4 px-[clamp(1.5rem,1rem+2vw,2.5rem)] pt-[clamp(1.5rem,1rem+2vw,2.5rem)] pb-5">
            <h2 id="registration-title" className="text-h3">
              Đăng ký tham dự
            </h2>
            {closeButton}
          </div>
        ) : null}
        <div
          className={cn(
            'scrollbar-brand min-h-0 flex-1 overflow-y-auto overscroll-contain px-[clamp(1.5rem,1rem+2vw,2.5rem)] pb-[clamp(1.5rem,1rem+2vw,2.5rem)]',
            result && 'pt-[clamp(1.5rem,1rem+2vw,2.5rem)]',
          )}
        >
          {result ? (
            <div
              className="grid gap-5 motion-safe:animate-[rise-in_900ms_var(--ease-gentle)]"
              role="status"
            >
              <div className="grid gap-1 text-left">
                <h2 id="registration-title" className="text-h4 [text-wrap:wrap] break-words">
                  {event.title}
                </h2>
                <p className="text-small text-ink-muted">Địa điểm: {event.venue}</p>
                <p className="text-small text-ink-muted">Thời gian: {event.when}</p>
              </div>
              <div className="rounded-card border-brand-600 bg-brand-50 grid justify-items-center gap-4 border border-dashed px-5 py-6 text-center">
                <div className="grid gap-1">
                  <p className="text-label text-brand-800 uppercase">
                    Vé tham dự · {statusLabel(result.status)}
                  </p>
                  <p className="text-small text-ink-muted">
                    <time dateTime={result.registeredAt}>
                      {formatDate(result.registeredAt, true)}
                    </time>
                  </p>
                </div>
                <Image
                  src={result.qrDataUrl}
                  alt="Mã QR đăng ký tham dự"
                  width={200}
                  height={200}
                  unoptimized
                  className="rounded-tile shadow-lift h-auto w-50 max-w-full bg-white p-3"
                />
                <p className="text-small text-ink-muted">
                  Lưu mã QR để check-in. Mã cũng đã được gửi về email của bạn.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4">
              <TextField
                label="Họ tên"
                name="fullName"
                required
                maxLength={160}
                autoComplete="name"
              />
              <TextField
                label="Email"
                name="email"
                type="email"
                required
                maxLength={160}
                autoComplete="email"
              />
              <TextField
                label="Điện thoại"
                name="phone"
                type="tel"
                maxLength={32}
                autoComplete="tel"
              />
              <TextField
                label="Đơn vị / tổ chức"
                name="organization"
                maxLength={160}
                autoComplete="organization"
              />
              <TextField
                label="Vai trò tham dự"
                name="attendeeRole"
                maxLength={160}
                hint="Ví dụ: sinh viên, nghệ nhân, khách mời."
              />
              <Honeypot />
              <Checkbox name="consent" required>
                Tôi đồng ý với điều khoản tham dự và việc xử lý thông tin để tổ chức sự kiện.
              </Checkbox>
              {error ? <FormMessage tone="error">{error}</FormMessage> : null}
              <Button type="submit" loading={pending} className="w-full">
                Gửi đăng ký
              </Button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
