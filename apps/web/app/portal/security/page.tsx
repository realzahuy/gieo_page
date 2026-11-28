import type { Metadata } from 'next';
import { PortalHeading } from '@/components/portal/portal-ui';
import { SecurityPanel } from '@/components/portal/security-panel';
import { currentSession } from '@/lib/server-auth';

export const metadata: Metadata = {
  title: 'Bảo mật và dữ liệu',
  robots: { index: false, follow: false },
};

export default async function SecurityPage() {
  await currentSession();
  return (
    <>
      <PortalHeading
        eyebrow="TÀI KHOẢN / BẢO MẬT"
        title="Bảo mật và quyền dữ liệu"
        description="Quản lý mật khẩu, phiên đăng nhập và yêu cầu dữ liệu cá nhân."
      />
      <SecurityPanel />
    </>
  );
}
