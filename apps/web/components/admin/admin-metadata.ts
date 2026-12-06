import {
  BarChart3,
  Contact,
  FileText,
  FolderKanban,
  Handshake,
  LayoutDashboard,
  Mail,
  Network,
  Newspaper,
  ScanLine,
  Settings,
  ShieldCheck,
  CalendarDays,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

type AdminModuleMeta = {
  title: string;
  description: string;
  group: 'Tổng quan' | 'Nội dung' | 'Cộng đồng' | 'Hệ thống';
  icon: LucideIcon;
  /** Permission that shows the module in the navigation; empty: every admin. */
  permission: string;
  /** False: reached another way (the account, from the sidebar's foot), not listed. */
  inNav?: boolean;
};

/** Admin modules in navigation order. Descriptions stay one short line. */
export const adminMetadata = {
  dashboard: {
    title: 'Tổng quan',
    description: 'Việc cần xử lý hôm nay.',
    group: 'Tổng quan',
    icon: LayoutDashboard,
    permission: 'system.dashboard',
  },
  pages: {
    title: 'Trang',
    description: 'Nội dung các trang website.',
    group: 'Nội dung',
    icon: FileText,
    permission: 'page.read',
  },
  news: {
    title: 'Tin tức',
    description: 'Bài viết và chuyên mục.',
    group: 'Nội dung',
    icon: Newspaper,
    permission: 'post.read',
  },
  events: {
    title: 'Sự kiện',
    description: 'Lịch và người tham gia.',
    group: 'Nội dung',
    icon: CalendarDays,
    permission: 'event.read',
  },
  projects: {
    title: 'Dự án',
    description: 'Thông tin và trạng thái dự án.',
    group: 'Nội dung',
    icon: FolderKanban,
    permission: 'project.read',
  },
  partners: {
    title: 'Đối tác',
    description: 'Đơn vị đồng hành.',
    group: 'Nội dung',
    icon: Handshake,
    permission: 'partner.manage',
  },
  attendance: {
    title: 'Điểm danh',
    description: 'Check-in và check-out bằng mã QR.',
    group: 'Nội dung',
    icon: ScanLine,
    permission: 'event.checkin',
  },
  network: {
    title: 'Mạng lưới',
    description: 'Quản lý nhóm thành viên.',
    group: 'Cộng đồng',
    icon: Network,
    permission: 'network.manage',
  },
  contact: {
    title: 'Liên hệ',
    description: 'Yêu cầu gửi từ website.',
    group: 'Cộng đồng',
    icon: Contact,
    permission: 'contact.read',
  },
  email: {
    title: 'Biểu mẫu',
    description: 'Mẫu email gửi tự động.',
    group: 'Hệ thống',
    icon: Mail,
    permission: 'email.read',
  },
  reports: {
    title: 'Báo cáo',
    description: 'Số liệu tổng hợp.',
    group: 'Hệ thống',
    icon: BarChart3,
    permission: 'report.read',
  },
  access: {
    title: 'Tài khoản',
    description: 'Tạo tài khoản, cấp vai trò và khóa tài khoản.',
    group: 'Hệ thống',
    icon: ShieldCheck,
    permission: 'access.read',
  },
  settings: {
    title: 'Cài đặt',
    description: 'Thông tin chung của website.',
    group: 'Hệ thống',
    icon: Settings,
    permission: 'settings.read',
  },
  account: {
    title: 'Tài khoản của tôi',
    description: 'Thông tin đăng nhập của bạn.',
    group: 'Hệ thống',
    icon: UserRound,
    permission: '',
    inNav: false,
  },
} satisfies Record<string, AdminModuleMeta>;

export type AdminModule = keyof typeof adminMetadata;

export function isAdminModule(module: string): module is AdminModule {
  return Object.hasOwn(adminMetadata, module);
}

export function canSee(module: AdminModule, permissions: string[]) {
  const { permission } = adminMetadata[module];
  return !permission || permissions.includes(permission);
}

/** Listed in the sidebar's navigation. */
export function inNav(module: AdminModule) {
  return (adminMetadata[module] as AdminModuleMeta).inNav !== false;
}
