import type { Metadata } from 'next';
import { EmptyState } from '@gieo/ui';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { apiOrigin } from '@/lib/api';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Thư viện nội bộ',
  robots: { index: false, follow: false },
};
export default async function LibraryPage() {
  const items = await portalGet<any[]>('/portal/library');
  if (!items) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="TÀI NGUYÊN / THƯ VIỆN"
        title="Tài liệu nội bộ"
        description="Danh sách được lọc theo quyền của tài khoản và trạng thái phát hành."
      />
      {items.length ? (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              className="hairline flex flex-wrap items-center justify-between gap-4 border bg-white p-5"
              key={item.id}
            >
              <div>
                <h2 className="font-semibold">{item.title}</h2>
                <p className="text-muted mt-1 text-sm">{item.description}</p>
                <p className="text-muted mt-2 text-xs">
                  {item.media.originalName} · {Math.ceil(item.media.size / 1024)} KB
                </p>
              </div>
              <a
                className="ui-button ui-button-secondary"
                href={`${apiOrigin}/media/files/${item.media.id}`}
              >
                Tải tài liệu
              </a>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Chưa có tài liệu khả dụng"
          description="Tài liệu sẽ xuất hiện khi được phát hành đúng quyền truy cập của bạn."
        />
      )}
    </>
  );
}
