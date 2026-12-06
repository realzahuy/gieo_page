'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { Button, Notice } from './admin/ui';
import { AuthHeading, AuthInput, PasswordInput } from './auth-heading';
import { PASSWORD_HINT, PASSWORD_MIN } from '@/lib/password';

export function PasswordForm({ token }: { token?: string | undefined }) {
  const resetting = Boolean(token);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      const result = await api<{ message?: string }>(
        resetting ? '/auth/reset-password' : '/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify(
            resetting
              ? { token, password: values.get('password') }
              : { email: values.get('email') },
          ),
        },
      );
      setMessage(
        resetting
          ? 'Đã đổi mật khẩu. Hãy đăng nhập lại.'
          : (result.message ?? 'Nếu email tồn tại, bạn sẽ nhận được hướng dẫn.'),
      );
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không xử lý được.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AuthHeading
        title={resetting ? 'Đặt mật khẩu mới' : 'Quên mật khẩu'}
        description={resetting ? 'Liên kết chỉ dùng được một lần.' : undefined}
      />
      {message ? (
        <Notice tone="success">{message}</Notice>
      ) : (
        <form className="grid gap-4" onSubmit={submit}>
          {resetting ? (
            <PasswordInput
              label="Mật khẩu mới"
              autoComplete="new-password"
              minLength={PASSWORD_MIN}
              hint={PASSWORD_HINT}
            />
          ) : (
            <AuthInput label="Email" name="email" type="email" autoComplete="email" required />
          )}
          <Notice>{error}</Notice>
          <Button type="submit" loading={pending} className="min-h-12 text-base">
            {resetting ? 'Đổi mật khẩu' : 'Gửi'}
          </Button>
        </form>
      )}
      <Link
        href="/login"
        className="text-small text-ink-soft hover:text-brand-800 mt-8 inline-flex items-center gap-1.5 font-semibold transition-colors duration-300"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Quay lại đăng nhập
      </Link>
    </>
  );
}
