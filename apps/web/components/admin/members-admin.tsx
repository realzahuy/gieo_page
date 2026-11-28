'use client';

import { useState } from 'react';
import { Badge, Button, EmptyState } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { formatDate, statusLabel } from '@/lib/format';
import { AdminError, AdminLoading, useAdminData } from './use-admin-data';

export function MembersAdmin() {
  const { data, loading, error, reload } = useAdminData<any>('/admin/members?limit=100');
  if (loading) return <AdminLoading />;
  return (
    <>
      <AdminError message={error} />
      {data?.items.length ? (
        <div className="space-y-4">
          {data.items.map((member: any) => (
            <MemberRow key={member.id} member={member} onSaved={reload} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Chưa có hồ sơ thành viên"
          description="Hồ sơ từ form đăng ký sẽ xuất hiện tại đây sau khi người dùng xác thực email."
        />
      )}
    </>
  );
}

function MemberRow({ member, onSaved }: { member: any; onSaved: () => Promise<void> }) {
  const [status, setStatus] = useState(member.status);
  const [note, setNote] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function review() {
    setPending(true);
    setError('');
    try {
      await api(`/admin/members/${member.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note: note || undefined }),
      });
      setNote('');
      await onSaved();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể cập nhật hồ sơ.');
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="hairline border bg-white p-5">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,.65fr)_minmax(0,1fr)_auto] xl:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">{member.user.fullName}</h2>
            <Badge>{statusLabel(member.status)}</Badge>
          </div>
          <p className="text-muted mt-1 text-sm">
            {member.user.email} · {member.memberCode ?? 'Chưa cấp mã'}
          </p>
          <p className="text-muted mt-2 text-xs">
            {member.province ?? 'Chưa có địa phương'} · {formatDate(member.createdAt)} ·{' '}
            {member.groups.map((entry: any) => entry.group.name).join(', ') || 'Chưa xếp nhóm'}
          </p>
        </div>
        <select
          className="form-select"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Trạng thái xét duyệt"
        >
          <option value="PENDING_REVIEW">Chờ duyệt</option>
          <option value="NEEDS_INFO">Cần bổ sung</option>
          <option value="ACTIVE">Phê duyệt</option>
          <option value="REJECTED">Từ chối</option>
          <option value="SUSPENDED">Đình chỉ</option>
        </select>
        <input
          className="form-input"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Ghi chú / lý do"
        />
        <Button loading={pending} onClick={() => void review()}>
          Lưu duyệt
        </Button>
      </div>
      {member.reviewNote ? (
        <p className="text-muted mt-3 text-sm">Ghi chú trước: {member.reviewNote}</p>
      ) : null}
      {error ? <p className="form-error mt-3">{error}</p> : null}
    </article>
  );
}
