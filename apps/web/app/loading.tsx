'use client';
import { usePathname } from 'next/navigation';
import { PageSkeleton } from '@/client/components/feedback/page-skeleton';

/** Workspace areas (Admin, Portal, Auth) get a quiet spinner instead of the page skeleton. */
const WORKSPACE = /^\/(admin|portal|login|forgot-password)(\/|$)/;

export default function Loading() {
  const pathname = usePathname();
  return (
    <div className="site bg-canvas font-gieo text-body text-ink min-h-svh antialiased">
      {WORKSPACE.test(pathname ?? '') ? (
        <main
          className="grid min-h-svh place-items-center"
          aria-label="Đang tải nội dung"
          aria-busy="true"
        >
          <span className="border-line border-t-brand-600 size-8 animate-spin rounded-full border-[3px]" />
        </main>
      ) : (
        <PageSkeleton />
      )}
    </div>
  );
}
