type AdminMetadata = { title: string; eyebrow: string; description: string };

export const adminMetadata = {
  dashboard: {
    title: 'Tổng quan hệ thống',
    eyebrow: 'CMS / DASHBOARD',
    description: 'Chỉ số thực tế trong phạm vi quản trị của bạn.',
  },
  pages: {
    title: 'Quản trị trang',
    eyebrow: 'NỘI DUNG / TRANG',
    description: 'Biên tập trang, section, navigation và trạng thái xuất bản có revision.',
  },
  members: {
    title: 'Quản trị thành viên',
    eyebrow: 'CỘNG ĐỒNG / THÀNH VIÊN',
    description: 'Xét duyệt hồ sơ, cấp mã và quản lý trạng thái thành viên theo scope.',
  },
  projects: {
    title: 'Quản trị dự án',
    eyebrow: 'HOẠT ĐỘNG / DỰ ÁN',
    description: 'Thông tin, vai trò GIEO, tiến độ và trạng thái công bố dự án.',
  },
  events: {
    title: 'Quản trị sự kiện',
    eyebrow: 'HOẠT ĐỘNG / SỰ KIỆN',
    description: 'Lịch, hạn mức, đăng ký và check-in/out có kiểm soát scope.',
  },
  news: {
    title: 'Quản trị tin tức',
    eyebrow: 'NỘI DUNG / TIN TỨC',
    description: 'Biên tập, duyệt và xuất bản bài viết với lịch sử phiên bản.',
  },
  network: {
    title: 'Mạng lưới cộng đồng',
    eyebrow: 'CỘNG ĐỒNG / MẠNG LƯỚI',
    description: 'Nhóm, chapter và cơ cấu mạng lưới tách biệt quyền hệ thống.',
  },
  partners: {
    title: 'Quản trị đối tác',
    eyebrow: 'QUAN HỆ / ĐỐI TÁC',
    description: 'Chỉ công khai đơn vị đã xác nhận phối hợp và quyền sử dụng nhận diện.',
  },
  contributions: {
    title: 'Xác nhận đóng góp',
    eyebrow: 'HOẠT ĐỘNG / ĐÓNG GÓP',
    description: 'Duyệt kết quả, minh chứng và giờ cộng đồng.',
  },
  certificates: {
    title: 'Chứng nhận',
    eyebrow: 'VẬN HÀNH / CHỨNG NHẬN',
    description: 'Mẫu, cấp, thu hồi và kiểm tra hiệu lực chứng nhận.',
  },
  library: {
    title: 'Thư viện và media',
    eyebrow: 'TÀI NGUYÊN / THƯ VIỆN',
    description: 'Tài liệu nội bộ, quyền truy cập và thông tin quyền sử dụng media.',
  },
  contact: {
    title: 'Tiếp nhận liên hệ',
    eyebrow: 'VẬN HÀNH / LIÊN HỆ',
    description: 'Phân công, phản hồi và đóng yêu cầu liên hệ.',
  },
  email: {
    title: 'Email hệ thống',
    eyebrow: 'VẬN HÀNH / EMAIL',
    description: 'Mẫu email và lịch sử gửi không ghi token bí mật.',
  },
  reports: {
    title: 'Báo cáo',
    eyebrow: 'VẬN HÀNH / BÁO CÁO',
    description: 'Thống kê từ PostgreSQL và export có phân quyền.',
  },
  seo: {
    title: 'SEO và điều hướng',
    eyebrow: 'NỘI DUNG / SEO',
    description: 'Redirect nội bộ, navigation và metadata theo từng nội dung.',
  },
  access: {
    title: 'Vai trò và phạm vi',
    eyebrow: 'HỆ THỐNG / PHÂN QUYỀN',
    description: 'RBAC + ABAC; thay đổi assignment sẽ thu hồi phiên cũ.',
  },
  audit: {
    title: 'Nhật ký quản trị',
    eyebrow: 'HỆ THỐNG / AUDIT',
    description: 'Theo dõi hành động quan trọng, không ghi mật khẩu hoặc token.',
  },
  settings: {
    title: 'Cài đặt hệ thống',
    eyebrow: 'HỆ THỐNG / CÀI ĐẶT',
    description: 'Cấu hình có validation và điều kiện an toàn trước khi áp dụng.',
  },
} satisfies Record<string, AdminMetadata>;

export type AdminModule = keyof typeof adminMetadata;

export function isAdminModule(module: string): module is AdminModule {
  return Object.hasOwn(adminMetadata, module);
}
