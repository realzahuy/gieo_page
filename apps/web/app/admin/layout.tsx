import type { Metadata } from 'next';
import { AdminNav } from '@/components/admin/admin-nav';
import { WorkspaceHeader } from '@/components/workspace-header';
import { currentSession } from '@/lib/server-auth';

export const metadata: Metadata = {
  title: 'Quản trị GIEO',
  robots: { index: false, follow: false, nocache: true },
};
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await currentSession();
  const isAdmin = session.user.roles.some((role) => role.roleCode !== 'MEMBER');
  if (!isAdmin)
    return (
      <main className="container-site section-space">
        <h1 className="page-title">Không có quyền truy cập</h1>
        <p className="text-muted mt-4">Tài khoản thành viên không có vai trò quản trị.</p>
      </main>
    );
  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">
        Chuyển đến nội dung
      </a>
      <AdminNav fullName={session.user.fullName} permissions={session.user.permissions} />
      <div className="workspace-main">
        <WorkspaceHeader fullName={session.user.fullName} admin />
        <main id="main-content" className="workspace-content">
          {children}
        </main>
      </div>
    </div>
  );
}
