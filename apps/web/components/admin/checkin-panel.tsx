'use client';

import { useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { useAdminData } from './use-admin-data';

export function CheckinPanel() {
  const { data } = useAdminData<any>('/admin/events?limit=100');
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setError('');
    setResult('');
    try {
      const response = await api<any>(`/admin/events/${values.get('eventId')}/checkin`, {
        method: 'POST',
        body: JSON.stringify({
          token: values.get('token'),
          type: values.get('type'),
          manual: values.get('manual') === 'on',
          reason: values.get('reason') || undefined,
        }),
      });
      setResult(`${response.type} thành công cho ${response.fullName}.`);
      event.currentTarget.reset();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể check-in.');
    }
  }

  return (
    <form className="hairline grid gap-4 border bg-white p-6" onSubmit={submit}>
      <h2 className="text-xl font-semibold">Check-in/out bằng QR</h2>
      <p className="text-muted text-sm">
        Chỉ sự kiện trong scope của bạn mới được xử lý. Dán token từ QR hoặc dùng thiết bị quét hỗ
        trợ nhập text.
      </p>
      <select className="form-select" name="eventId" required>
        {data?.items.map((event: any) => (
          <option key={event.id} value={event.id}>
            {event.title}
          </option>
        ))}
      </select>
      <input
        className="form-input font-mono"
        name="token"
        placeholder="Token từ QR"
        required
        minLength={32}
      />
      <div className="grid grid-cols-2 gap-3">
        <select className="form-select" name="type">
          <option value="IN">Check-in</option>
          <option value="OUT">Check-out</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="manual" />
          Xử lý thủ công
        </label>
      </div>
      <input className="form-input" name="reason" placeholder="Lý do xử lý thủ công" />
      {error ? <p className="form-error">{error}</p> : null}
      {result ? <p className="form-success">{result}</p> : null}
      <Button type="submit">Xác nhận quét</Button>
    </form>
  );
}
