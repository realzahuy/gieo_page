'use client';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Contact,
  FileText,
  FolderKanban,
  HandHeart,
  LayoutDashboard,
  Library,
  Link2,
  Mail,
  Network,
  Newspaper,
  Settings,
  ShieldCheck,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { WorkspaceNav } from '../workspace-nav';
import type { AdminModule } from './admin-metadata';
const modules = [
  ['dashboard', 'Dashboard', LayoutDashboard, 'system.dashboard'],
  ['pages', 'Quản trị trang', FileText, 'page.read'],
  ['members', 'Thành viên', Users, 'member.read'],
  ['projects', 'Dự án', FolderKanban, 'project.read'],
  ['events', 'Sự kiện', UsersRound, 'event.read'],
  ['news', 'Tin tức', Newspaper, 'post.read'],
  ['network', 'Mạng lưới', Network, 'network.manage'],
  ['partners', 'Đối tác', Link2, 'partner.manage'],
  ['contributions', 'Đóng góp', HandHeart, 'contribution.read'],
  ['certificates', 'Chứng nhận', Award, 'certificate.read'],
  ['library', 'Thư viện', Library, 'media.read'],
  ['contact', 'Liên hệ', Contact, 'contact.read'],
  ['email', 'Email', Mail, 'email.read'],
  ['reports', 'Báo cáo', BarChart3, 'report.read'],
  ['seo', 'SEO', BookOpen, 'seo.manage'],
  ['access', 'Phân quyền', ShieldCheck, 'access.read'],
  ['audit', 'Nhật ký', Activity, 'audit.read'],
  ['settings', 'Cài đặt', Settings, 'settings.read'],
] as const satisfies readonly [AdminModule, string, LucideIcon, string][];

export function AdminNav({ fullName, permissions }: { fullName: string; permissions: string[] }) {
  const allowed = modules.filter(
    ([, , , permission]) =>
      permissions.includes(permission) ||
      (permission === 'media.read' && permissions.includes('library.manage')),
  );
  return (
    <WorkspaceNav
      title="Module quản trị"
      fullName={fullName}
      subtitle="Quản lý hệ thống GIEO"
      items={allowed.map(([slug, label, icon]) => ({
        href: slug === 'dashboard' ? '/admin' : '/admin/' + slug,
        label,
        icon,
      }))}
    />
  );
}
