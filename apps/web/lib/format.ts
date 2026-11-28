export function formatDate(value: string | Date | null | undefined, withTime = false) {
  if (!value) return 'Chưa xác nhận';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date(value));
}

export const statusLabels: Record<string, string> = {
  DRAFT: 'Nháp',
  REVIEW: 'Chờ duyệt',
  PUBLISHED: 'Đã xuất bản',
  ARCHIVED: 'Lưu trữ',
  PENDING: 'Chờ xác nhận',
  PENDING_REVIEW: 'Chờ duyệt',
  PENDING_EMAIL: 'Chờ xác thực email',
  NEEDS_INFO: 'Cần bổ sung',
  ACTIVE: 'Đang hoạt động',
  SUSPENDED: 'Đình chỉ',
  REJECTED: 'Từ chối',
  APPROVED: 'Đã xác nhận',
  CONFIRMED: 'Đã xác nhận',
  WAITLIST: 'Danh sách chờ',
  CANCELLED: 'Đã hủy',
  ATTENDED: 'Đã tham dự',
  ABSENT: 'Vắng mặt',
  PLANNED: 'Dự kiến',
  COMPLETED: 'Hoàn thành',
  PAUSED: 'Tạm dừng',
};

export function statusLabel(value: string | null | undefined) {
  return value
    ? (statusLabels[value] ?? value.replaceAll('_', ' ').toLowerCase())
    : 'Chưa cập nhật';
}
