'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@gieo/ui';
import { Loading, Notice } from './ui';
import { useAdminData } from './use-admin-data';

type Dashboard = {
  projects: number;
  events: number;
  contactsNew: number;
};

const cards: Array<{ key: keyof Dashboard; label: string; href: string; todo?: boolean }> = [
  { key: 'contactsNew', label: 'Liên hệ mới', href: '/admin/contact', todo: true },
  { key: 'projects', label: 'Dự án', href: '/admin/projects' },
  { key: 'events', label: 'Sự kiện', href: '/admin/events' },
];

/** Counters that link straight to the queue they describe. */
export function DashboardAdmin() {
  const { data, loading, error } = useAdminData<Dashboard>('/admin/dashboard');
  if (loading) return <Loading rows={3} />;
  return (
    <>
      <Notice>{error}</Notice>
      {data ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ key, label, href, todo }) => {
            const value = Number(data[key] ?? 0);
            const attention = todo && value > 0;
            return (
              <li key={key}>
                <Link
                  href={href}
                  className={cn(
                    'group/card rounded-tile ease-gentle relative grid min-h-36 content-between gap-6 border p-5 transition-[border-color,box-shadow,translate] duration-500 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]',
                    attention
                      ? 'border-brand-600 bg-surface'
                      : 'border-line hover:border-brand-200 bg-surface',
                  )}
                >
                  <span className="text-small text-ink-soft flex items-start justify-between gap-3 font-medium">
                    {label}
                    <ArrowUpRight
                      size={18}
                      className="text-ink-muted group-hover/card:text-brand-600 ease-gentle transition-[color,translate] duration-500 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                  <span
                    className={cn(
                      'text-[2.5rem] leading-none font-bold tracking-[-0.03em] tabular-nums',
                      attention ? 'text-brand-600' : value ? 'text-ink' : 'text-ink/25',
                    )}
                  >
                    {value.toLocaleString('vi-VN')}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
}
