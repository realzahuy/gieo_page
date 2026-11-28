'use client';
import {
  Award,
  Bell,
  BookOpen,
  Clock3,
  FileBadge,
  FolderKanban,
  LayoutDashboard,
  Lightbulb,
  Network,
  ShieldCheck,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { WorkspaceNav } from '../workspace-nav';
const items = [
  ['/portal', 'Tổng quan', LayoutDashboard],
  ['/portal/profile', 'Hồ sơ cá nhân', UserRound],
  ['/portal/member-card', 'Thẻ thành viên', FileBadge],
  ['/portal/projects', 'Dự án của tôi', FolderKanban],
  ['/portal/events', 'Sự kiện của tôi', UsersRound],
  ['/portal/contributions', 'Nhật ký đóng góp', BookOpen],
  ['/portal/community-hours', 'Giờ cộng đồng', Clock3],
  ['/portal/certificates', 'Chứng nhận', Award],
  ['/portal/library', 'Thư viện nội bộ', BookOpen],
  ['/portal/notifications', 'Thông báo', Bell],
  ['/portal/network', 'Mạng lưới', Network],
  ['/portal/ideas', 'Đề xuất sáng kiến', Lightbulb],
  ['/portal/security', 'Bảo mật & dữ liệu', ShieldCheck],
] as const;

export function PortalNav({ fullName, email }: { fullName: string; email: string }) {
  return (
    <WorkspaceNav
      title="Cổng thành viên"
      fullName={fullName}
      subtitle={email}
      items={items.map(([href, label, icon]) => ({ href, label, icon }))}
    />
  );
}
