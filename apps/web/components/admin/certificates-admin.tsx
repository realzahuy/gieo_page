'use client';

import { useState } from 'react';
import { Badge, Button, EmptyState } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { formatDate, statusLabel } from '@/lib/format';
import { AdminError, AdminLoading, useAdminData } from './use-admin-data';

export function CertificatesAdmin() {
  const certificates = useAdminData<any[]>('/admin/certificates');
  const members = useAdminData<any>('/admin/members?limit=100');
  const templates = useAdminData<any>('/admin/certificate-templates?limit=100');
  const [error, setError] = useState('');
  if (certificates.loading || members.loading || templates.loading) return <AdminLoading />;

  async function issue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      await api('/admin/certificates/issue', {
        method: 'POST',
        body: JSON.stringify({
          memberId: values.get('memberId'),
          templateId: values.get('templateId'),
          eventId: values.get('eventId') || undefined,
          title: values.get('title'),
          content: values.get('content'),
        }),
      });
      event.currentTarget.reset();
      await certificates.reload();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể cấp chứng nhận.');
    }
  }

  const activeMembers =
    members.data?.items.filter((member: any) => member.status === 'ACTIVE') ?? [];
  const activeTemplates = templates.data?.items.filter((template: any) => template.isActive) ?? [];
  return (
    <>
      <AdminError message={certificates.error || members.error || templates.error} />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="space-y-4">
          {certificates.data?.length ? (
            certificates.data.map((certificate) => (
              <CertificateRow
                key={certificate.id}
                certificate={certificate}
                onSaved={certificates.reload}
              />
            ))
          ) : (
            <EmptyState title="Chưa có chứng nhận" />
          )}
        </section>
        <form
          className="hairline grid h-fit content-start gap-4 border bg-white p-6"
          onSubmit={issue}
        >
          <h2 className="text-xl font-semibold">Cấp chứng nhận</h2>
          {!activeTemplates.length ? (
            <p className="form-error">
              Cần kích hoạt một mẫu có người ký được xác nhận trước khi cấp.
            </p>
          ) : null}
          <select className="form-select" name="memberId" required>
            {activeMembers.map((member: any) => (
              <option value={member.id} key={member.id}>
                {member.user.fullName} · {member.memberCode}
              </option>
            ))}
          </select>
          <select className="form-select" name="templateId" required>
            {activeTemplates.map((template: any) => (
              <option value={template.id} key={template.id}>
                {template.name}
              </option>
            ))}
          </select>
          <input
            className="form-input"
            name="eventId"
            placeholder="Event ID (nếu chứng nhận theo sự kiện)"
          />
          <input
            className="form-input"
            name="title"
            placeholder="Tên chương trình / chứng nhận"
            required
          />
          <textarea
            className="form-textarea"
            name="content"
            placeholder="Nội dung xác nhận"
            required
            minLength={10}
          />
          {error ? <p className="form-error">{error}</p> : null}
          <Button type="submit" disabled={!activeMembers.length || !activeTemplates.length}>
            Cấp chứng nhận
          </Button>
        </form>
      </div>
    </>
  );
}

function CertificateRow({
  certificate,
  onSaved,
}: {
  certificate: any;
  onSaved: () => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  return (
    <article className="hairline border bg-white p-5">
      <Badge>{statusLabel(certificate.status)}</Badge>
      <h2 className="mt-3 font-semibold">{certificate.title}</h2>
      <p className="text-muted mt-1 text-sm">
        {certificate.member.user.fullName} · {certificate.code} · {formatDate(certificate.issuedAt)}
      </p>
      <p className="mt-3 text-sm">{certificate.content}</p>
      {certificate.status === 'ACTIVE' ? (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            className="form-input"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Lý do thu hồi"
          />
          <Button
            variant="danger"
            disabled={reason.length < 4}
            onClick={async () => {
              try {
                await api(`/admin/certificates/${certificate.id}/revoke`, {
                  method: 'PATCH',
                  body: JSON.stringify({ reason }),
                });
                await onSaved();
              } catch (reason) {
                setError(reason instanceof ApiError ? reason.message : 'Không thể thu hồi.');
              }
            }}
          >
            Thu hồi
          </Button>
        </div>
      ) : (
        <p className="text-muted mt-3 text-sm">Lý do thu hồi: {certificate.revokeReason}</p>
      )}
      {error ? <p className="form-error mt-3">{error}</p> : null}
    </article>
  );
}
