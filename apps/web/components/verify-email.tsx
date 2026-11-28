'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { AuthHeading } from './auth-heading';

export function VerifyEmail({ token }: { token?: string | undefined }) {
  const [state, setState] = useState<'pending' | 'success' | 'error'>('pending');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setState('error');
      setMessage('Liên kết thiếu mã xác thực.');
      return;
    }
    void api('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then(() => setState('success'))
      .catch((error) => {
        setState('error');
        setMessage(error instanceof ApiError ? error.message : 'Không thể xác thực email.');
      });
  }, [token]);

  return (
    <>
      <AuthHeading
        eyebrow="XÁC THỰC EMAIL"
        title={
          state === 'success'
            ? 'Email đã được xác thực'
            : state === 'error'
              ? 'Không thể xác thực'
              : 'Đang xác thực email'
        }
        description={
          state === 'success'
            ? 'Hồ sơ của bạn đã chuyển sang trạng thái chờ GIEO xét duyệt.'
            : state === 'error'
              ? message
              : 'Vui lòng chờ trong giây lát.'
        }
      />
      {state === 'pending' ? (
        <Button loading>Đang xử lý</Button>
      ) : (
        <Link className="button-link" href={state === 'success' ? '/login' : '/register'}>
          {state === 'success' ? 'Đăng nhập vào cổng thành viên' : 'Quay lại đăng ký'}
        </Link>
      )}
    </>
  );
}
