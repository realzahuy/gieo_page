'use client';

import { EmptyState } from '@gieo/ui';
import { apiOrigin } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { AdminMetric } from './admin-ui';
import { AdminError, AdminLoading, useAdminData } from './use-admin-data';

export function AuditAdmin() {
  const { data, loading, error } = useAdminData<any[]>('/admin/audit');
  if (loading) return <AdminLoading />;
  return (
    <>
      <AdminError message={error} />
      {data?.length ? (
        <div className="hairline overflow-x-auto border bg-white">
          <table className="data-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người thực hiện</th>
                <th>Hành động</th>
                <th>Resource</th>
                <th>Scope</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id}>
                  <td>{formatDate(item.createdAt, true)}</td>
                  <td>{item.actor?.fullName ?? 'Hệ thống'}</td>
                  <td>
                    <code>{item.action}</code>
                  </td>
                  <td>
                    {item.resource}
                    <br />
                    <span className="text-muted text-xs">{item.resourceId}</span>
                  </td>
                  <td>{item.scope ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Chưa có nhật ký" />
      )}
    </>
  );
}

export function EmailAdmin() {
  const { data, loading, error } = useAdminData<any>('/admin/email');
  if (loading) return <AdminLoading />;
  return (
    <>
      <AdminError message={error} />
      <h2 className="mb-4 text-xl font-semibold">Lịch sử gửi gần đây</h2>
      {data?.logs.length ? (
        <div className="hairline overflow-x-auto border bg-white">
          <table className="data-table">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Người nhận</th>
                <th>Tiêu đề</th>
                <th>Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {data.logs.map((item: any) => (
                <tr key={item.id}>
                  <td>{formatDate(item.createdAt, true)}</td>
                  <td>{item.toEmail}</td>
                  <td>{item.subject}</td>
                  <td>
                    {item.status}
                    {item.error ? (
                      <span className="block text-xs text-[var(--gieo-danger)]">{item.error}</span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Chưa có email nào được xử lý" />
      )}
    </>
  );
}

export function ReportsAdmin() {
  const { data, loading, error } = useAdminData<any>('/admin/reports');
  if (loading) return <AdminLoading />;
  return (
    <>
      <AdminError message={error} />
      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminMetric value={data.approvedHours} label="Giờ đóng góp đã duyệt" />
            <AdminMetric
              value={data.memberStatuses.reduce((sum: number, item: any) => sum + item._count, 0)}
              label="Tổng hồ sơ"
            />
            <AdminMetric
              value={data.projectStatuses.reduce((sum: number, item: any) => sum + item._count, 0)}
              label="Tổng dự án"
            />
            <AdminMetric
              value={data.eventStatuses.reduce((sum: number, item: any) => sum + item._count, 0)}
              label="Tổng sự kiện"
            />
          </div>
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            <StatusTable title="Thành viên" rows={data.memberStatuses} field="status" />
            <StatusTable title="Dự án" rows={data.projectStatuses} field="status" />
            <StatusTable title="Sự kiện" rows={data.eventStatuses} field="publishStatus" />
          </div>
          <a
            className="ui-button ui-button-secondary mt-8"
            href={`${apiOrigin}/admin/reports/export/members`}
          >
            Xuất danh sách thành viên CSV
          </a>
        </>
      ) : null}
    </>
  );
}

function StatusTable({ title, rows, field }: { title: string; rows: any[]; field: string }) {
  return (
    <div className="hairline border bg-white p-5">
      <h2 className="font-semibold">{title}</h2>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {rows.map((row) => (
            <tr className="hairline border-t" key={row[field]}>
              <td className="py-2">{row[field]}</td>
              <td className="py-2 text-right font-semibold">{row._count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
