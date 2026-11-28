'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, type LucideIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { BrandWordmark } from './brand-wordmark';

export function WorkspaceNav({
  title,
  fullName,
  subtitle,
  items,
}: {
  title: string;
  fullName: string;
  subtitle: string;
  items: { href: string; label: string; icon: LucideIcon }[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }
  return (
    <aside className="workspace-sidebar">
      <div className="workspace-sidebar-brand">
        <Link href="/" aria-label="GIEO – Trang chủ">
          <BrandWordmark light descriptor={false} />
        </Link>
        <p>{title}</p>
      </div>
      <div className="workspace-sidebar-user">
        <span className="workspace-avatar" aria-hidden="true">
          {fullName
            .split(' ')
            .map((part) => part[0])
            .slice(-2)
            .join('')}
        </span>
        <div>
          <p>{fullName}</p>
          <span>{subtitle}</span>
        </div>
      </div>
      <nav className="workspace-navigation" aria-label={title}>
        {items.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={
              pathname === href ||
              (href.endsWith('/dashboard')
                ? false
                : href !== '/admin' && href !== '/portal' && pathname.startsWith(href))
                ? 'page'
                : undefined
            }
          >
            <Icon size={17} strokeWidth={1.6} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <div className="workspace-sidebar-bottom">
        <Link href="/">Website công khai</Link>
        <button onClick={logout}>
          <LogOut size={15} />
          Đăng xuất an toàn
        </button>
      </div>
    </aside>
  );
}
