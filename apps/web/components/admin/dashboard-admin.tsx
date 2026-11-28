'use client';

import { AdminMetric } from './admin-ui';
import { AdminError, AdminLoading, useAdminData } from './use-admin-data';

export function DashboardAdmin() {
  const { data, loading, error } = useAdminData<any>('/admin/dashboard');
  if (loading) return <AdminLoading />;
  return (
    <>
      <AdminError message={error} />
      {data ? (
        <div className="workspace-metric-grid workspace-metric-grid-admin">
          <AdminMetric value={data.membersPending} label="Hồ sơ chờ duyệt" />
          <AdminMetric value={data.projects} label="Dự án trong hệ thống" />
          <AdminMetric value={data.events} label="Sự kiện trong hệ thống" />
          <AdminMetric value={data.postsPending} label="Bài viết chờ duyệt" />
          <AdminMetric value={data.contactsNew} label="Liên hệ mới" />
          <AdminMetric value={data.contributionsPending} label="Đóng góp chờ xác nhận" />
        </div>
      ) : null}
    </>
  );
}
