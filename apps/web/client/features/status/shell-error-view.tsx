'use client';

import { StatusView } from '@/client/components/feedback/status-view';
import { Logo } from '@/client/components/layout/logo';
import { Button, LinkButton } from '@/client/components/ui/button';

/**
 * Fallback for public routes when the Client shell itself fails (e.g. the CMS layout could
 * not be loaded). It renders without header/footer, since those depend on the same data,
 * but keeps the Client look so visitors never see the workspace styling.
 */
export function ShellErrorView({ reset }: { reset: () => void }) {
  return (
    <div className="site bg-canvas font-gieo text-body text-ink relative flex min-h-svh flex-col antialiased">
      <div className="shell pt-6">
        <Logo />
      </div>
      <StatusView
        eyebrow="Kết nối tạm gián đoạn"
        title="Hành trình sẽ sớm tiếp tục."
        description="Nội dung tạm thời chưa tải được. Bạn có thể thử lại sau."
      >
        <Button onClick={reset}>Thử lại</Button>
        <LinkButton href="/" variant="secondary">
          Về trang chủ
        </LinkButton>
      </StatusView>
    </div>
  );
}
