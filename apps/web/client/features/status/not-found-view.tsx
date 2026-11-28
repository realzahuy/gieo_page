import { StatusView } from '@/client/components/feedback/status-view';
import { ArrowLink, LinkButton } from '@/client/components/ui/button';

/** Shared 404 content for unmatched URLs and unpublished records. */
export function NotFoundView() {
  return (
    <StatusView
      code="404"
      eyebrow="Không tìm thấy trang"
      title="Một lối rẽ khác trong hành trình."
      description="Trang bạn tìm có thể đã được chuyển, lưu trữ hoặc chưa được công bố."
    >
      <LinkButton href="/">Về trang chủ</LinkButton>
      <ArrowLink href="/projects">Khám phá dự án</ArrowLink>
      <ArrowLink href="/search">Tìm kiếm</ArrowLink>
    </StatusView>
  );
}
