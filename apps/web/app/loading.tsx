'use client';
import { usePathname } from 'next/navigation';
import { PageSkeleton } from '@/client/components/feedback/page-skeleton';

/** Workspace areas (Admin, Portal, Auth) keep their own loading styling. */
const WORKSPACE = /^\/(admin|portal|login|register|forgot-password|verify-email)(\/|$)/;

export default function Loading() {
  const pathname = usePathname();
  if (!WORKSPACE.test(pathname ?? ''))
    return (
      <div className="site bg-canvas font-gieo text-body text-ink min-h-svh antialiased">
        <PageSkeleton />
      </div>
    );
  return (
    <main className="container-site section-space" aria-label="Đang tải nội dung" aria-busy="true">
      <div className="skeleton h-4 w-36" />
      <div className="skeleton mt-6 h-14 max-w-2xl" />
      <div className="skeleton mt-4 h-5 max-w-xl" />
      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div className="skeleton h-52" key={item} />
        ))}
      </div>
    </main>
  );
}
