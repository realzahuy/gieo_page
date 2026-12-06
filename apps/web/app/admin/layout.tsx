import type { Metadata } from 'next';
import Link from 'next/link';
import '@fontsource/be-vietnam-pro/800.css';
import { AdminShell } from '@/components/admin/admin-shell';
import { currentSession } from '@/lib/server-auth';
import './admin.css';

export const metadata: Metadata = {
  title: 'Quản trị GIEO',
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await currentSession();
  const isAdmin = session.user.roles.some((role) => role.roleCode !== 'MEMBER');
  if (!isAdmin)
    return (
      <main className="bg-canvas font-gieo text-ink grid min-h-svh place-items-center p-6 text-center">
        <div className="grid justify-items-center gap-3">
          <h1 className="text-2xl font-bold">Không có quyền</h1>
          <p className="text-ink-muted">Tài khoản này không có vai trò quản trị.</p>
          <Link
            href="/"
            className="text-brand-800 font-semibold underline-offset-4 hover:underline"
          >
            Về trang chủ
          </Link>
        </div>
      </main>
    );
  return (
    <AdminShell fullName={session.user.fullName} permissions={session.user.permissions}>
      {children}
    </AdminShell>
  );
}
