'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import type { SessionUser } from '@/lib/server-auth';
import { Button, Notice } from './admin/ui';
import { AuthHeading, AuthInput, PasswordInput } from './auth-heading';

export function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      const result = await api<{ user: SessionUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: values.get('email'), password: values.get('password') }),
      });
      const isAdmin = result.user.roles.some((role) => role.roleCode !== 'MEMBER');
      router.push(isAdmin ? '/admin' : '/');
      router.refresh();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không đăng nhập được.');
      setPending(false);
    }
  }

  return (
    <>
      <AuthHeading title="Đăng nhập" />
      <form className="grid gap-4" onSubmit={submit}>
        <AuthInput label="Email" name="email" type="email" autoComplete="email" required />
        <PasswordInput />
        <div className="-mt-1 flex justify-end">
          <Link
            href="/forgot-password"
            className="text-small text-brand-800 font-semibold underline-offset-4 hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>
        <Notice>{error}</Notice>
        <Button type="submit" loading={pending} className="min-h-12 text-base">
          Đăng nhập
        </Button>
      </form>
    </>
  );
}
