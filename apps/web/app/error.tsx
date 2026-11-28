'use client';
import { usePathname } from 'next/navigation';
import { Button } from '@gieo/ui';
import { StatusPanel } from '@/components/status-panel';
import { ShellErrorView } from '@/client/features/status/shell-error-view';

/** Workspace areas (Admin, Portal, Auth) keep their own error styling. */
const WORKSPACE = /^\/(admin|portal|login|register|forgot-password|verify-email)(\/|$)/;

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();
  if (!WORKSPACE.test(pathname ?? '')) return <ShellErrorView reset={reset} />;
  return (
    <main id="main-content" className="container-site section-space">
      <StatusPanel
        eyebrow="KẾT NỐI TẠM GIÁN ĐOẠN"
        title="Hành trình sẽ sớm tiếp tục."
        description="Nội dung tạm thời chưa tải được. Bạn có thể thử lại sau."
      >
        <Button onClick={reset}>Thử lại</Button>
      </StatusPanel>
    </main>
  );
}
