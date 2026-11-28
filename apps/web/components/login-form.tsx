'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import type { SessionUser } from '@/lib/server-auth';
import { AuthHeading } from './auth-heading';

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
        body: JSON.stringify({
          email: values.get('email'),
          password: values.get('password'),
        }),
      });
      const isAdmin = result.user.roles.some((role) => role.roleCode !== 'MEMBER');
      router.push(isAdmin ? '/admin' : '/portal');
      router.refresh();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể đăng nhập.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AuthHeading
        eyebrow="TÀI KHOẢN GIEO"
        title="Chào mừng trở lại"
        description="Đăng nhập để tiếp tục hành trình và quản lý hoạt động của bạn."
      />
      <form className="grid gap-4" onSubmit={submit}>
        <label className="form-field">
          <span className="form-label">Email</span>
          <input className="form-input" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="form-field">
          <span className="form-label">Mật khẩu</span>
          <input
            className="form-input"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <Button loading={pending} type="submit">
          Đăng nhập
        </Button>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-3 text-sm">
        <Link className="text-primary" href="/forgot-password">
          Quên mật khẩu?
        </Link>
        <Link className="text-primary" href="/register">
          Đăng ký thành viên
        </Link>
      </div>
    </>
  );
}
