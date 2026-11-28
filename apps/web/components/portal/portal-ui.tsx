import { EmptyState } from '@gieo/ui';
export {
  WorkspaceHeading as PortalHeading,
  WorkspaceMetric as MetricCard,
} from '../workspace-heading';

export function MemberGate() {
  return (
    <EmptyState
      title="Chức năng dành cho thành viên đã duyệt"
      description="Bạn có thể xem tổng quan, cập nhật hồ sơ và quản lý bảo mật trong thời gian chờ phê duyệt. Các hoạt động sẽ mở khi hồ sơ của bạn đủ điều kiện."
    />
  );
}
