'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { AuthHeading } from './auth-heading';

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
          ? 'Mật khẩu đã được đặt lại. Các phiên đăng nhập trước đã được thu hồi.'
          : (result.message ?? 'Yêu cầu đã được tiếp nhận.'),
      );
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể xử lý yêu cầu.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AuthHeading
        eyebrow="BẢO MẬT TÀI KHOẢN"
        title={resetting ? 'Đặt mật khẩu mới' : 'Khôi phục mật khẩu'}
        description={
          resetting
            ? 'Liên kết chỉ dùng một lần. Sau khi đổi mật khẩu, bạn cần đăng nhập lại.'
            : 'Nhập email để nhận hướng dẫn nếu tài khoản tồn tại. Hệ thống không tiết lộ trạng thái email.'
        }
      />
      <form className="grid gap-4" onSubmit={submit}>
        {resetting ? (
          <label className="form-field">
            <span className="form-label">Mật khẩu mới</span>
            <input
              className="form-input"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
            />
            <span className="form-hint">Tối thiểu 12 ký tự, có cả chữ và số.</span>
          </label>
        ) : (
          <label className="form-field">
            <span className="form-label">Email</span>
            <input className="form-input" name="email" type="email" autoComplete="email" required />
          </label>
        )}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="form-success" role="status">
            {message}
          </p>
        ) : null}
        <Button loading={pending} type="submit">
          {resetting ? 'Đặt lại mật khẩu' : 'Gửi hướng dẫn'}
        </Button>
      </form>
      <Link className="button-link mt-6" href="/login">
        Quay lại đăng nhập
      </Link>
    </>
  );
}
