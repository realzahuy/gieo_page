'use client';

import { StatusView } from '@/client/components/feedback/status-view';

export default function ErrorPage() {
  return <StatusView code="500" message="Đã có lỗi xảy ra. Vui lòng thử lại sau." />;
}
