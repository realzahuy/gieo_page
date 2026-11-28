import type { Metadata } from 'next';
import { ProfileForm } from '@/components/portal/profile-form';
import { PortalHeading } from '@/components/portal/portal-ui';
import { formatDate } from '@/lib/format';
import { privateApi } from '@/lib/server-auth';

export const metadata: Metadata = {
  title: 'Hồ sơ cá nhân',
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const member = await privateApi<any>('/portal/profile');
  return (
    <>
      <PortalHeading
        eyebrow="TÀI KHOẢN / HỒ SƠ"
        title="Thông tin của bạn"
        description="Bạn có thể cập nhật thông tin và thay đổi quyền công khai bất kỳ lúc nào."
      />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="hairline border bg-white p-6">
          <ProfileForm member={member} />
        </section>
        <aside className="space-y-6">
          <div className="hairline border bg-white p-6">
            <h2 className="font-semibold">Nhóm của bạn</h2>
            {member.groups.length ? (
              <ul className="mt-4 space-y-3 text-sm">
                {member.groups.map((entry: any) => (
                  <li key={entry.id}>
                    <p className="font-medium">{entry.group.name}</p>
                    <p className="text-muted text-xs">{entry.title ?? entry.group.chapter?.name}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted mt-3 text-sm">Chưa được xếp nhóm.</p>
            )}
          </div>
          <div className="hairline border bg-white p-6">
            <h2 className="font-semibold">Lịch sử đồng ý</h2>
            <ul className="text-muted mt-4 space-y-3 text-xs">
              {member.consents.map((consent: any) => (
                <li key={consent.id}>
                  {consent.type} · {consent.policyVersion}
                  <br />
                  {formatDate(consent.grantedAt, true)}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
