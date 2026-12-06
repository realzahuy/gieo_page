'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, LogOut, Menu, Moon, Sun, X } from 'lucide-react';
import { cn } from '@gieo/ui';
import { Logo } from '@/client/components/layout/logo';
import { api } from '@/lib/api';
import { ADMIN_THEME_KEY as THEME_KEY } from '@/lib/admin-theme';
import { adminMetadata, canSee, inNav, type AdminModule } from './admin-metadata';
import { ConfirmDialog, IconButton, Toaster } from './ui';

const groups = ['Tổng quan', 'Nội dung', 'Cộng đồng', 'Hệ thống'] as const;

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(-2)
    .join('')
    .toUpperCase();

/**
 * Admin frame in the public site's visual language: canvas background, a left-aligned
 * sidebar (account and sign-out at its foot) and, top right, the website
 * link and theme switch.
 * The root carries `site` so the Client base styles apply and the legacy element
 * defaults in globals.css do not.
 */
export function AdminShell({
  fullName,
  permissions,
  children,
}: {
  fullName: string;
  permissions: string[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }

  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="site admin bg-canvas font-gieo text-body text-ink min-h-svh antialiased">
      <a
        href="#main-content"
        className="bg-brand-950 fixed top-3 left-3 z-[100] -translate-y-[200%] rounded-lg px-4 py-3 font-semibold text-white transition-transform duration-200 focus-visible:translate-y-0"
      >
        Chuyển đến nội dung
      </a>

      {/* Small screens: top bar. */}
      <header className="sticky top-0 z-30 px-3 pt-3 lg:hidden">
        <div className="border-line bg-surface flex items-center justify-between gap-2 rounded-full border py-1.5 pr-1.5 pl-5 shadow-[var(--shadow-hairline)]">
          <Logo linkToHome={false} />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="admin-menu"
              aria-label="Mở menu"
              className="bg-brand-950 hover:bg-brand-600 grid size-10 place-items-center rounded-full text-white transition-colors duration-300"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <button
          type="button"
          aria-hidden="true"
          tabIndex={-1}
          onClick={() => setMenuOpen(false)}
          className="bg-brand-950/30 fixed inset-0 z-40 animate-[admin-fade_300ms_ease-out] lg:hidden"
        />
      ) : null}

      <aside
        id="admin-menu"
        className={cn(
          'border-line bg-surface rounded-r-card ease-gentle fixed inset-y-0 left-0 z-50 flex w-[min(17rem,calc(100vw-1.5rem))] flex-col border border-l-0 shadow-[var(--shadow-hairline)] transition-[translate,visibility] duration-500 lg:visible lg:translate-x-0',
          // Closed on small screens: off-canvas and out of the tab order.
          menuOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <Logo linkToHome={false} />
          <IconButton label="Đóng menu" onClick={() => setMenuOpen(false)} className="lg:hidden">
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>
        <nav
          aria-label="Quản trị"
          className="scrollbar-brand min-h-0 flex-1 overflow-y-auto px-3 pb-4"
        >
          {groups.map((group) => {
            const modules = (Object.keys(adminMetadata) as AdminModule[]).filter(
              (module) =>
                adminMetadata[module].group === group &&
                inNav(module) &&
                canSee(module, permissions),
            );
            if (!modules.length) return null;
            return (
              <div key={group} className="mt-3 first:mt-1">
                {group === 'Tổng quan' ? null : (
                  <p className="text-micro text-ink-muted px-3 pb-1.5 font-semibold">{group}</p>
                )}
                <ul className="grid gap-0.5">
                  {modules.map((module) => {
                    const { title, icon: Icon } = adminMetadata[module];
                    const href = module === 'dashboard' ? '/admin' : `/admin/${module}`;
                    const active =
                      module === 'dashboard' ? pathname === '/admin' : pathname.startsWith(href);
                    return (
                      <li key={module}>
                        <Link
                          href={href}
                          aria-current={active ? 'page' : undefined}
                          className="text-small text-ink-soft hover:bg-brand-50 hover:text-ink aria-[current=page]:bg-brand-600 flex min-h-9 items-center gap-3 rounded-lg px-3 font-medium transition-colors duration-300 aria-[current=page]:text-white"
                        >
                          <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                          {title}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
        <AccountFooter fullName={fullName} onLogout={() => setConfirming(true)} />
      </aside>

      <div className="lg:pl-[calc(17rem+0.75rem)]">
        {/* Wide screens: actions top right. */}
        <div className="mx-auto hidden w-full max-w-[80rem] items-center justify-end gap-3 px-8 pt-5 lg:flex">
          <ThemeToggle />
          <Link
            href="/"
            target="_blank"
            className="text-small text-ink-soft hover:bg-surface hover:text-ink inline-flex min-h-10 items-center gap-2 rounded-full px-4 font-semibold transition-colors duration-300"
          >
            <ExternalLink size={16} aria-hidden="true" />
            Xem website
          </Link>
        </div>
        <main
          id="main-content"
          className="mx-auto w-full max-w-[80rem] px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-2"
        >
          {children}
        </main>
      </div>
      {confirming ? (
        <ConfirmDialog
          title="Đăng xuất?"
          confirmLabel="Đăng xuất"
          danger
          pending={pending}
          onConfirm={() => void logout()}
          onCancel={() => setConfirming(false)}
        />
      ) : null}
      <Toaster />
    </div>
  );
}

type Theme = 'light' | 'dark';

/** Light/dark sliding switch. The choice is remembered; the page cross-fades between themes. */
function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => {
    setTheme(document.documentElement.dataset.adminTheme === 'dark' ? 'dark' : 'light');
  }, []);

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.dataset.adminTheme = next;
      setTheme(next);
    };
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode: the theme still switches for this visit.
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && 'startViewTransition' in document) {
      document.startViewTransition(apply);
      return;
    }
    const root = document.querySelector('.admin');
    root?.classList.add('admin-theme-fade');
    apply();
    window.setTimeout(() => root?.classList.remove('admin-theme-fade'), 500);
  }

  const dark = theme === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Chế độ tối"
      title={dark ? 'Chế độ tối' : 'Chế độ sáng'}
      onClick={toggle}
      className="border-line bg-surface hover:border-line-strong relative inline-flex shrink-0 rounded-full border p-[3px] transition-colors duration-300"
    >
      {/* Knob and icon slots share one size and origin, so the icons sit dead centre. */}
      <span
        aria-hidden="true"
        className={cn(
          'bg-brand-600 ease-gentle absolute top-[3px] left-[3px] size-7 rounded-full shadow-[var(--shadow-hairline)] transition-transform duration-500',
          dark && 'translate-x-7',
        )}
      />
      <span className="relative grid size-7 place-items-center">
        <Sun
          size={15}
          aria-hidden="true"
          className={cn('transition-colors duration-500', dark ? 'text-ink-muted' : 'text-white')}
        />
      </span>
      <span className="relative grid size-7 place-items-center">
        <Moon
          size={15}
          aria-hidden="true"
          className={cn('transition-colors duration-500', dark ? 'text-white' : 'text-ink-muted')}
        />
      </span>
    </button>
  );
}

/** Account row at the bottom of the navigation; sign-out asks for confirmation. */
function AccountFooter({ fullName, onLogout }: { fullName: string; onLogout: () => void }) {
  return (
    <div className="border-line grid gap-1 border-t p-3">
      <Link
        href="/"
        target="_blank"
        className="text-small text-ink-soft hover:bg-brand-50 hover:text-ink flex min-h-9 items-center gap-3 rounded-lg px-3 font-medium transition-colors duration-300 lg:hidden"
      >
        <ExternalLink size={17} strokeWidth={1.8} aria-hidden="true" />
        Xem website
      </Link>
      <div className="flex min-w-0 items-center gap-1">
        <Link
          href="/admin/account"
          title="Tài khoản của tôi"
          className="hover:bg-brand-50 flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1 py-1 transition-colors duration-300"
        >
          <span
            aria-hidden="true"
            className="bg-brand-100 text-brand-800 text-micro grid size-9 shrink-0 place-items-center rounded-full font-bold"
          >
            {initials(fullName)}
          </span>
          <span className="text-small min-w-0 flex-1 truncate font-semibold">{fullName}</span>
        </Link>
        <IconButton
          label="Đăng xuất"
          onClick={onLogout}
          className="hover:bg-danger-soft hover:text-danger shrink-0"
        >
          <LogOut size={17} aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  );
}
