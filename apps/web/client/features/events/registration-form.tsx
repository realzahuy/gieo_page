'use client';

import Image from 'next/image';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { statusLabel } from '@/lib/format';
import { Button } from '@/client/components/ui/button';
import { Checkbox, FormMessage, Honeypot, TextField } from '@/client/components/forms/fields';

type Registration = { id: string; status: string; registrationToken: string };
type Result = { status: string; qr: string };

/** Guest/member event registration that returns a personal QR ticket. */
export function RegistrationForm({ slug, scheduled }: { slug: string; scheduled: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true);
    setError('');
    try {
      const registration = await api<Registration>(`/public/events/${slug}/register`, {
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
      const qr = await api<{ dataUrl: string }>(
        `/public/registrations/${registration.id}/qr?token=${encodeURIComponent(registration.registrationToken)}`,
      );
      form.reset();
      setResult({ status: registration.status, qr: qr.dataUrl });
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : 'Không thể gửi đăng ký. Vui lòng thử lại.',
      );
    } finally {
      setPending(false);
    }
  }

  if (result)
    return (
      <div
        className="rounded-card border-brand-600 bg-brand-50 grid justify-items-center gap-4 border border-dashed px-5 py-8 text-center motion-safe:animate-[rise-in_900ms_var(--ease-gentle)]"
        role="status"
      >
        <p className="text-label text-brand-800 uppercase">
          Vé tham dự · {statusLabel(result.status)}
        </p>
        <h3 className="text-h4">Đăng ký đã được ghi nhận</h3>
        <Image
          src={result.qr}
          alt="Mã QR đăng ký tham dự"
          width={200}
          height={200}
          unoptimized
          className="rounded-tile shadow-lift h-auto w-50 bg-white p-3"
        />
        <p className="text-small text-ink-muted">
          Lưu mã QR này để xuất trình khi tham dự. Mã không chứa thông tin liên hệ của bạn; email
          xác nhận sẽ được gửi riêng.
        </p>
      </div>
    );

  if (!scheduled)
    return (
      <FormMessage tone="success">
        Lịch sự kiện đang chờ xác nhận. Biểu mẫu đăng ký sẽ mở khi thời gian và địa điểm được công
        bố.
      </FormMessage>
    );

  return (
    <form onSubmit={submit} className="grid gap-4">
      <TextField label="Họ tên" name="fullName" required maxLength={160} autoComplete="name" />
      <TextField
        label="Email"
        name="email"
        type="email"
        required
        maxLength={160}
        autoComplete="email"
      />
      <TextField label="Điện thoại" name="phone" type="tel" maxLength={32} autoComplete="tel" />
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
  );
}
