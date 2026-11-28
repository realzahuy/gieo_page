'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';

export function useAdminData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api<T>(path));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể tải dữ liệu.');
    } finally {
      setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { data, loading, error, reload };
}

export function AdminError({ message }: { message: string }) {
  return message ? (
    <p className="form-error mb-5" role="alert">
      {message}
    </p>
  ) : null;
}

export function AdminLoading() {
  return (
    <div className="grid gap-3" aria-label="Đang tải">
      <div className="skeleton h-12" />
      <div className="skeleton h-12" />
      <div className="skeleton h-12" />
    </div>
  );
}
