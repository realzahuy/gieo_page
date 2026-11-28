'use client';

import { StatusView } from '@/client/components/feedback/status-view';
import { Button, LinkButton } from '@/client/components/ui/button';

export default function PublicError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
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
  );
}
