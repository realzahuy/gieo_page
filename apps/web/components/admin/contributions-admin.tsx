'use client';

import { useState } from 'react';
import { Badge, Button, EmptyState } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { formatDate, statusLabel } from '@/lib/format';
import { AdminError, AdminLoading, useAdminData } from './use-admin-data';

export function ContributionsAdmin() {
  const { data, loading, error, reload } = useAdminData<any[]>('/admin/contributions');
  if (loading) return <AdminLoading />;
  return (
    <>
      <AdminError message={error} />
      {data?.length ? (
        <div className="space-y-4">
          {data.map((item) => (
            <ContributionRow key={item.id} item={item} onSaved={reload} />
          ))}
        </div>
      ) : (
        <EmptyState title="Chưa có đóng góp trong phạm vi" />
      )}
    </>
  );
}

function ContributionRow({ item, onSaved }: { item: any; onSaved: () => Promise<void> }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  async function review(status: 'APPROVED' | 'REJECTED') {
    setError('');
    try {
      await api(`/admin/contributions/${item.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note: note || undefined }),
      });
      await onSaved();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể duyệt.');
    }
  }
  return (
    <article className="hairline border bg-white p-5">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <Badge>{statusLabel(item.status)}</Badge>
          <h2 className="mt-2 font-semibold">{item.title}</h2>
        </div>
        <strong className="text-primary">{Number(item.hours)} giờ</strong>
      </div>
      <p className="text-muted mt-2 text-sm">
        {item.member.user.fullName} ·{' '}
        {item.project?.name ?? item.event?.title ?? 'Ngoài dự án/sự kiện'} ·{' '}
        {formatDate(item.occurredAt)}
      </p>
      <p className="mt-3 text-sm">{item.description}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          className="form-input"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Ghi chú xác nhận"
        />
        <Button onClick={() => void review('APPROVED')}>Xác nhận</Button>
        <Button variant="secondary" onClick={() => void review('REJECTED')}>
          Từ chối
        </Button>
      </div>
      {error ? <p className="form-error mt-3">{error}</p> : null}
    </article>
  );
}
