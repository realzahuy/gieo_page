import type { Metadata } from 'next';
import { EmptyState } from '@gieo/ui';
import { MemberGate, MetricCard, PortalHeading } from '@/components/portal/portal-ui';
import { formatDate } from '@/lib/format';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Giờ cộng đồng',
  robots: { index: false, follow: false },
};
export default async function CommunityHours() {
  const data = await portalGet<any>('/portal/contributions');
  if (!data) return <MemberGate />;
  const approved = data.items.filter((item: any) => item.status === 'APPROVED');
  return (
    <>
      <PortalHeading
        eyebrow="DẤU ẤN / GIỜ CỘNG ĐỒNG"
        title="Thời gian đã được xác nhận"
        description="Chỉ các hoạt động có trạng thái APPROVED được tính vào tổng giờ."
      />
      <div className="max-w-sm">
        <MetricCard
          value={Number(data.approvedHours).toLocaleString('vi-VN')}
          label="Tổng giờ cộng đồng"
        />
      </div>
      <section className="mt-8">
        {approved.length ? (
          <div className="hairline border-t">
            {approved.map((item: any) => (
              <div
                className="hairline grid gap-2 border-b bg-white p-5 sm:grid-cols-[minmax(0,1fr)_auto]"
                key={item.id}
              >
                <div>
                  <h2 className="font-semibold">{item.title}</h2>
                  <p className="text-muted text-sm">
                    {item.type} · {formatDate(item.confirmedAt)}
                  </p>
                </div>
                <strong className="text-primary">+{Number(item.hours)} giờ</strong>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Chưa có giờ được xác nhận"
            description="Các hoạt động đang chờ duyệt chưa được cộng vào tổng giờ."
          />
        )}
      </section>
    </>
  );
}
