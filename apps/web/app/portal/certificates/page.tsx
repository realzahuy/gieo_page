import type { Metadata } from 'next';
import { Badge, EmptyState } from '@gieo/ui';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { apiOrigin } from '@/lib/api';
import { formatDate, statusLabel } from '@/lib/format';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = { title: 'Chứng nhận', robots: { index: false, follow: false } };
export default async function CertificatesPage() {
  const items = await portalGet<any[]>('/portal/certificates');
  if (!items) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="DẤU ẤN / CHỨNG NHẬN"
        title="Chứng nhận của tôi"
        description="Tải PDF và kiểm tra trạng thái cấp/thu hồi trực tiếp từ hệ thống."
      />
      {items.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article className="hairline border bg-white p-6" key={item.id}>
              <Badge>{statusLabel(item.status)}</Badge>
              <h2 className="mt-4 text-xl font-semibold">{item.title}</h2>
              <p className="text-muted mt-2 text-sm">{item.content}</p>
              <p className="text-muted mt-4 text-xs">
                {item.code} · {formatDate(item.issuedAt)}
              </p>
              <a
                className="button-link mt-5"
                href={`${apiOrigin}/portal/certificates/${item.id}/pdf`}
              >
                Tải PDF
              </a>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Chưa có chứng nhận"
          description="Chứng nhận chỉ xuất hiện sau khi được cấp theo điều kiện tham dự hoặc hoàn thành được duyệt."
        />
      )}
    </>
  );
}
