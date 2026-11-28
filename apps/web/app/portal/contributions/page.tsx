import type { Metadata } from 'next';
import { Badge, EmptyState } from '@gieo/ui';
import { ContributionForm } from '@/components/portal/portal-forms';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { formatDate, statusLabel } from '@/lib/format';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Nhật ký đóng góp',
  robots: { index: false, follow: false },
};

export default async function ContributionsPage() {
  const data = await portalGet<any>('/portal/contributions');
  if (!data) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="HOẠT ĐỘNG / ĐÓNG GÓP"
        title="Nhật ký đóng góp"
        description="Khai báo hoạt động và theo dõi xác nhận. Chỉ giờ được duyệt mới cộng vào tổng giờ cộng đồng."
      />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          {data.items.length ? (
            <div className="space-y-3">
              {data.items.map((item: any) => (
                <article className="hairline border bg-white p-5" key={item.id}>
                  <div className="flex justify-between gap-4">
                    <div>
                      <Badge>{statusLabel(item.status)}</Badge>
                      <h2 className="mt-3 font-semibold">{item.title}</h2>
                    </div>
                    <span className="text-primary text-lg font-semibold">
                      {Number(item.hours)}h
                    </span>
                  </div>
                  <p className="text-muted mt-2 text-sm">{item.description}</p>
                  <p className="text-muted mt-3 text-xs">
                    {formatDate(item.occurredAt)}
                    {item.reviewNote ? ` · ${item.reviewNote}` : ''}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="Chưa có đóng góp được ghi nhận" />
          )}
        </section>
        <aside className="hairline h-fit border bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">Khai báo hoạt động</h2>
          <ContributionForm />
        </aside>
      </div>
    </>
  );
}
