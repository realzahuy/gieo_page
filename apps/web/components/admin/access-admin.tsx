'use client';

import { useState } from 'react';
import { Button, EmptyState } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { AdminError, AdminLoading, useAdminData } from './use-admin-data';

export function AccessAdmin() {
  const { data, loading, error, reload } = useAdminData<any>('/admin/access');
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState('');
  if (loading) return <AdminLoading />;

  async function assign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setFormError('');
    const values = new FormData(event.currentTarget);
    try {
      await api('/admin/access/assign', {
        method: 'POST',
        body: JSON.stringify({
          userId: values.get('userId'),
          roleCode: values.get('roleCode'),
          scopeType: values.get('scopeType'),
          scopeId: values.get('scopeId') || undefined,
          validUntil: values.get('validUntil') || undefined,
        }),
      });
      await reload();
    } catch (reason) {
      setFormError(reason instanceof ApiError ? reason.message : 'Không thể gán quyền.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AdminError message={error} />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="space-y-4">
          {data?.users.length ? (
            data.users.map((user: any) => (
              <article className="hairline border bg-white p-5" key={user.id}>
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h2 className="font-semibold">{user.fullName}</h2>
                    <p className="text-muted text-sm">
                      {user.email} · {user.member?.memberCode ?? 'Không có mã'}
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {user.roles.map((assignment: any) => (
                    <div
                      className="hairline flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-xs"
                      key={assignment.id}
                    >
                      <span>
                        {assignment.role.code} · {assignment.scopeType} ·{' '}
                        {assignment.scopeId || 'GLOBAL'}
                      </span>
                      <button
                        className="text-[var(--gieo-danger)]"
                        onClick={async () => {
                          if (
                            !window.confirm(
                              'Thu hồi assignment này? Phiên của người dùng sẽ bị đặt lại.',
                            )
                          )
                            return;
                          await api(`/admin/access/assignments/${assignment.id}`, {
                            method: 'DELETE',
                          });
                          await reload();
                        }}
                      >
                        Thu hồi
                      </button>
                    </div>
                  ))}
                </div>
              </article>
            ))
          ) : (
            <EmptyState title="Chưa có tài khoản" />
          )}
        </section>
        <form
          className="hairline grid h-fit content-start gap-4 border bg-white p-6"
          onSubmit={assign}
        >
          <h2 className="text-xl font-semibold">Gán vai trò có phạm vi</h2>
          <select className="form-select" name="userId" required>
            {data?.users.map((user: any) => (
              <option key={user.id} value={user.id}>
                {user.fullName} · {user.email}
              </option>
            ))}
          </select>
          <select className="form-select" name="roleCode" required>
            {data?.roles.map((role: any) => (
              <option key={role.id} value={role.code}>
                {role.name}
              </option>
            ))}
          </select>
          <select className="form-select" name="scopeType">
            <option value="GLOBAL">Toàn hệ thống</option>
            <option value="CHAPTER">Chapter</option>
            <option value="PROJECT">Dự án</option>
            <option value="EVENT">Sự kiện</option>
            <option value="SELF">Chính mình</option>
          </select>
          <label className="form-field">
            <span className="form-label">Scope ID (bỏ trống nếu GLOBAL/SELF)</span>
            <input className="form-input" name="scopeId" placeholder="UUID project/event/chapter" />
          </label>
          <label className="form-field">
            <span className="form-label">Hết hiệu lực (tùy chọn)</span>
            <input className="form-input" name="validUntil" type="date" />
          </label>
          {formError ? <p className="form-error">{formError}</p> : null}
          <Button loading={pending} type="submit">
            Gán quyền và đặt lại phiên
          </Button>
        </form>
      </div>
    </>
  );
}
