import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge } from '@gieo/ui';
import { MetricCard, PortalHeading } from '@/components/portal/portal-ui';
import { formatDate, statusLabel } from '@/lib/format';
import { privateApi } from '@/lib/server-auth';

export const metadata: Metadata = {
  title: 'Cổng thành viên',
  robots: { index: false, follow: false },
};

export default async function PortalDashboard() {
  const data = await privateApi<any>('/portal/overview');
  const member = data.member;
  return (
    <>
      <PortalHeading
        eyebrow="CỔNG THÀNH VIÊN"
        title={`Xin chào, ${member.user.fullName}`}
        description="Không gian của bạn để theo dõi hoạt động, kết nối cộng đồng và ghi nhận từng đóng góp."
      />
      <div className="hairline grid gap-4 border-y bg-white p-6 md:grid-cols-3">
        <div>
          <p className="text-muted text-xs">Mã thành viên</p>
          <p className="mt-1 font-semibold">{member.memberCode ?? 'Chưa cấp mã'}</p>
        </div>
        <div>
          <p className="text-muted text-xs">Trạng thái</p>
          <div className="mt-1">
            <Badge>{statusLabel(member.status)}</Badge>
          </div>
        </div>
        <div>
          <p className="text-muted text-xs">Ngày tham gia</p>
          <p className="mt-1 font-semibold">{formatDate(member.joinedAt)}</p>
        </div>
      </div>
      <div className="workspace-metric-grid mt-6">
        <MetricCard value={data.stats.projects} label="Dự án tham gia" />
        <MetricCard value={data.stats.events} label="Lượt đăng ký sự kiện" />
        <MetricCard
          value={Number(data.stats.approvedHours).toLocaleString('vi-VN')}
          label="Giờ đóng góp đã duyệt"
        />
        <MetricCard value={data.stats.certificates} label="Chứng nhận hiệu lực" />
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="hairline border bg-white p-6">
          <h2 className="text-xl font-semibold">Thông báo gần đây</h2>
          {data.notifications.length ? (
            <ul className="mt-4 divide-y divide-[var(--gieo-border)]">
              {data.notifications.map((item: any) => (
                <li key={item.id} className="py-4">
                  <p className="font-medium">{item.title}</p>
                  <p className="text-muted mt-1 text-sm">{item.body}</p>
                  <p className="text-muted mt-2 text-xs">{formatDate(item.createdAt, true)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mt-4 text-sm">Chưa có thông báo nào.</p>
          )}
        </section>
        <aside className="hairline border bg-white p-6">
          <h2 className="text-xl font-semibold">Hoàn thiện hồ sơ</h2>
          <p className="text-muted mt-3 text-sm leading-7">
            Bạn kiểm soát thông tin nào được công khai. Email, điện thoại và dữ liệu riêng tư không
            xuất hiện trên danh mục.
          </p>
          <Link className="button-link mt-5" href="/portal/profile">
            Cập nhật hồ sơ
          </Link>
        </aside>
      </div>
    </>
  );
}
