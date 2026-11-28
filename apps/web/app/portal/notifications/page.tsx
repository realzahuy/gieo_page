import type { Metadata } from 'next';
import { NotificationList } from '@/components/portal/notification-list';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = { title: 'Thông báo', robots: { index: false, follow: false } };
export default async function NotificationsPage() {
  const items = await portalGet<any[]>('/portal/notifications');
  if (!items) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="TÀI KHOẢN / THÔNG BÁO"
        title="Thông báo của bạn"
        description="Cập nhật hồ sơ, hoạt động và kết quả xác nhận."
      />
      <NotificationList items={items} />
    </>
  );
}
