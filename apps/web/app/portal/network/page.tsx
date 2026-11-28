import type { Metadata } from 'next';
import { EmptyState } from '@gieo/ui';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Mạng lưới của tôi',
  robots: { index: false, follow: false },
};
export default async function NetworkPage() {
  const items = await portalGet<any[]>('/portal/network');
  if (!items) return <MemberGate />;
  return (
    <>
      <PortalHeading
        eyebrow="CỘNG ĐỒNG / MẠNG LƯỚI"
        title="Nhóm và chapter của bạn"
        description="Vai trò mạng lưới là thông tin tổ chức, không tự động cấp quyền quản trị."
      />
      {items.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <article className="hairline border bg-white p-6" key={item.id}>
              <p className="text-primary text-sm">{item.group.chapter?.name ?? 'Mạng lưới GIEO'}</p>
              <h2 className="mt-2 text-xl font-semibold">{item.group.name}</h2>
              <p className="text-muted mt-2 text-sm">{item.title ?? 'Thành viên'}</p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Chưa được xếp nhóm"
          description="Điều phối viên sẽ cập nhật nhóm/chapter sau khi hồ sơ được duyệt."
        />
      )}
    </>
  );
}
