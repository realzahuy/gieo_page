'use client';

import { Fragment, type ReactNode } from 'react';
import { AccountAdmin } from './account-admin';
import { AccountsAdmin } from './accounts-admin';
import { adminMetadata, type AdminModule } from './admin-metadata';
import { CheckinPanel } from './checkin-panel';
import { DashboardAdmin } from './dashboard-admin';
import { EventAttendance } from './event-attendance';
import { ReportsAdmin } from './misc-admin';
import { PagesAdmin } from './pages-admin';
import { ResourceAdmin } from './resource-admin';
import { SettingsAdmin } from './settings-admin';
import { PageHeader, Tabs } from './ui';

/** Modules that draw their own header (they switch between list and editor views). */
const selfHeaded = new Set<AdminModule>(['pages', 'settings']);

const moduleViews = {
  dashboard: <DashboardAdmin />,
  pages: <PagesAdmin />,
  news: <ResourceAdmin resource="posts" title="Bài viết" categoryResource="news-categories" />,
  events: (
    <Tabs
      tabs={[
        [
          'Sự kiện',
          <ResourceAdmin
            key="events"
            resource="events"
            title="Sự kiện"
            categoryResource="event-categories"
          />,
        ],
        ['Người đăng ký', <EventAttendance key="registered" mode="registered" />],
        ['Người tham gia', <EventAttendance key="attended" mode="attended" />],
      ]}
    />
  ),
  attendance: <CheckinPanel />,
  projects: (
    <ResourceAdmin resource="projects" title="Dự án" categoryResource="project-categories" />
  ),
  partners: <ResourceAdmin resource="partners" title="Đối tác" />,
  network: <ResourceAdmin resource="member-groups" title="Nhóm" />,
  contact: <ResourceAdmin resource="contacts" title="Liên hệ" />,
  email: <ResourceAdmin resource="email-templates" title="Mẫu email" />,
  reports: <ReportsAdmin />,
  access: <AccountsAdmin />,
  settings: <SettingsAdmin />,
  account: <AccountAdmin />,
} satisfies Record<AdminModule, ReactNode>;

export function AdminRouter({ module }: { module: AdminModule }) {
  const { title, description } = adminMetadata[module];
  return (
    <Fragment key={module}>
      {selfHeaded.has(module) ? null : <PageHeader title={title} description={description} />}
      {moduleViews[module]}
    </Fragment>
  );
}
