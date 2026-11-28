import type { Metadata } from 'next';
import { Badge, EmptyState } from '@gieo/ui';
import { IdeaForm } from '@/components/portal/portal-forms';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { formatDate, statusLabel } from '@/lib/format';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Đề xuất sáng kiến',
  robots: { index: false, follow: false },
};
export default async function IdeasPage() {
  const items = await portalGet<any[]>('/portal/ideas');
  if (!items) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="CỘNG ĐỒNG / SÁNG KIẾN"
        title="Đề xuất sáng kiến"
        description="Gửi ý tưởng và theo dõi phản hồi từ đội ngũ GIEO."
      />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section>
          {items.length ? (
            <div className="space-y-3">
              {items.map((item) => (
                <article className="hairline border bg-white p-5" key={item.id}>
                  <Badge>{statusLabel(item.status)}</Badge>
                  <h2 className="mt-3 font-semibold">{item.title}</h2>
                  <p className="text-muted mt-2 text-sm">{item.description}</p>
                  {item.response ? (
                    <p className="hairline mt-3 border-t pt-3 text-sm">Phản hồi: {item.response}</p>
                  ) : null}
                  <p className="text-muted mt-3 text-xs">{formatDate(item.createdAt)}</p>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState title="Chưa có sáng kiến nào" />
          )}
        </section>
        <aside className="hairline h-fit border bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">Sáng kiến mới</h2>
          <IdeaForm />
        </aside>
      </div>
    </>
  );
}
