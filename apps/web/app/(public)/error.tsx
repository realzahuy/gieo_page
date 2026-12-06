'use client';

import { StatusView } from '@/client/components/feedback/status-view';

export default function PublicError() {
  return <StatusView code="500" message="Đã có lỗi xảy ra. Vui lòng thử lại sau." />;
}
