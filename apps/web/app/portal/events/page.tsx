import type { Metadata } from 'next';
import { EventList } from '@/components/portal/event-list';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Sự kiện của tôi',
  robots: { index: false, follow: false },
};
export default async function PortalEvents() {
  const registrations = await portalGet<any[]>('/portal/events');
  if (!registrations) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="HOẠT ĐỘNG / SỰ KIỆN"
        title="Sự kiện của tôi"
        description="Quản lý đăng ký, QR tham dự và lịch sử check-in/out."
      />
      <EventList registrations={registrations} />
    </>
  );
}
