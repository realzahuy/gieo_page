/**
 * Vietnamese labels for the Admin. Page props use generic field names (see
 * packages/database/src/pages.ts), so one dictionary covers every page.
 */

/** Props keys → field / section label. */
export const propLabels: Record<string, string> = {
  // Sections
  seo: 'SEO',
  hero: 'Banner đầu trang',
  intro: 'Giới thiệu',
  pillars: 'Trụ cột',
  stats: 'Con số',
  projects: 'Dự án',
  events: 'Sự kiện',
  members: 'Thành viên',
  news: 'Tin tức',
  partners: 'Đối tác',
  story: 'Câu chuyện',
  vision: 'Tầm nhìn',
  values: 'Giá trị cốt lõi',
  timeline: 'Lộ trình',
  organization: 'Cơ cấu tổ chức',
  goals: 'Mục tiêu',
  cta: 'Lời mời cuối trang',
  listing: 'Danh sách',
  form: 'Form liên hệ',
  // Fields
  featuredPostId: 'Bài viết nổi bật',
  eyebrow: 'Dòng nhỏ',
  title: 'Tiêu đề',
  description: 'Mô tả',
  image: 'Ảnh',
  link: 'Liên kết',
  actions: 'Nút',
  items: 'Mục',
  paragraphs: 'Đoạn văn',
  limit: 'Số lượng',
  emptyMessage: 'Khi chưa có dữ liệu',
  hidden: 'Ẩn',
  label: 'Chữ',
  href: 'Đường dẫn',
  period: 'Mốc',
  mission: 'Sứ mệnh',
  successMessage: 'Sau khi gửi',
  content: 'Nội dung',
};

/** Singular name for one entry of a list field. */
export const itemLabels: Record<string, string> = {
  actions: 'Nút',
  items: 'Mục',
  paragraphs: 'Đoạn',
};

/** Fields rendered as multi-line text. */
export const longTextKeys = new Set([
  'description',
  'paragraphs',
  'content',
  'emptyMessage',
  'successMessage',
  'vision',
  'mission',
]);

/** Enum values → label. */
export const optionLabels: Record<string, string> = {
  DRAFT: 'Nháp',
  REVIEW: 'Chờ duyệt',
  PUBLISHED: 'Đã đăng',
  ARCHIVED: 'Lưu trữ',
  PLANNED: 'Dự kiến',
  ACTIVE: 'Hoạt động',
  COMPLETED: 'Hoàn thành',
  PAUSED: 'Tạm dừng',
  NEW: 'Mới',
  RESPONDED: 'Đã phản hồi',
  PENDING: 'Chờ',
  REJECTED: 'Từ chối',
  APPROVED: 'Đã duyệt',
  PUBLIC: 'Công khai',
  PRIVATE: 'Riêng tư',
  POST: 'Tin tức',
  EVENT: 'Sự kiện',
  SENT: 'Đã gửi',
  FAILED: 'Lỗi',
  QUEUED: 'Đang chờ',
  GLOBAL: 'Toàn hệ thống',
  PROJECT: 'Dự án',
  SELF: 'Cá nhân',
  CONFIRMED: 'Đã đăng ký',
  ATTENDED: 'Đã check-in',
};

export const optionLabel = (value: unknown) =>
  typeof value === 'string' ? (optionLabels[value] ?? value) : '';

/** Badge tone per enum value. */
export function optionTone(value: unknown): 'green' | 'amber' | 'red' | 'grey' {
  if (typeof value !== 'string') return 'grey';
  if (
    [
      'PUBLISHED',
      'ACTIVE',
      'APPROVED',
      'COMPLETED',
      'RESPONDED',
      'SENT',
      'PUBLIC',
      'ATTENDED',
    ].includes(value)
  )
    return 'green';
  if (['REVIEW', 'PENDING', 'NEW', 'QUEUED', 'CONFIRMED'].includes(value)) return 'amber';
  if (['REJECTED', 'FAILED'].includes(value)) return 'red';
  return 'grey';
}
