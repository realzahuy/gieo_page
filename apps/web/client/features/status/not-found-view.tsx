import { StatusView } from '@/client/components/feedback/status-view';

/** Shared 404 content for unmatched URLs and unpublished records. */
export function NotFoundView() {
  return <StatusView code="404" message="Không tìm thấy trang." />;
}
