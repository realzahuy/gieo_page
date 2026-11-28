'use client';

import { useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';

export function MediaUpload() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const data = new FormData(event.currentTarget);
    try {
      await api('/media/upload', { method: 'POST', body: data });
      setSuccess('Tệp đã tải lên ở chế độ PRIVATE. Bổ sung quyền sử dụng trước khi công khai.');
      event.currentTarget.reset();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể tải tệp.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="hairline mb-8 grid gap-4 border bg-white p-6" onSubmit={submit}>
      <h2 className="text-xl font-semibold">Tải media mới</h2>
      <input
        className="form-input"
        name="file"
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <input className="form-input" name="altText" placeholder="Alt text cho ảnh" />
        <input className="form-input" name="source" placeholder="Nguồn / tác giả" />
      </div>
      <textarea
        className="form-textarea"
        name="usageRights"
        placeholder="Quyền sử dụng / giấy phép"
      />
      {error ? <p className="form-error">{error}</p> : null}
      {success ? <p className="form-success">{success}</p> : null}
      <Button loading={pending} type="submit">
        Tải lên ở chế độ private
      </Button>
    </form>
  );
}
