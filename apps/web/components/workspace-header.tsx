'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '@/lib/api';

export function WorkspaceHeader({
  fullName,
  admin = false,
}: {
  fullName: string;
  admin?: boolean;
}) {
  const router = useRouter();
  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }
  return (
    <header className="workspace-topbar">
      <div>
        <p className="workspace-topbar-title">
          {admin ? 'Không gian quản trị' : 'Không gian thành viên'}
        </p>
        <p className="workspace-topbar-caption">Hành trình Di sản Văn hóa Cộng đồng</p>
      </div>
      <div className="workspace-topbar-actions">
        <Link
          href={admin ? '/admin/audit' : '/portal/notifications'}
          aria-label={admin ? 'Nhật ký hệ thống' : 'Thông báo'}
        >
          <Bell size={17} />
        </Link>
        <details className="workspace-user-menu">
          <summary aria-label={`Tài khoản ${fullName}`}>
            <span className="workspace-avatar">
              {fullName
                .split(' ')
                .map((part) => part[0])
                .slice(-2)
                .join('')}
            </span>
          </summary>
          <div>
            <strong>{fullName}</strong>
            <Link href={admin ? '/admin/access' : '/portal/profile'}>
              <UserRound size={15} />
              {admin ? 'Vai trò và quyền' : 'Hồ sơ cá nhân'}
            </Link>
            <Link href="/portal/security">
              <ShieldCheck size={15} />
              Bảo mật tài khoản
            </Link>
            <button onClick={logout}>
              <LogOut size={15} />
              Đăng xuất
            </button>
          </div>
        </details>
      </div>
    </header>
  );
}
