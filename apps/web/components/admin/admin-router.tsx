'use client';

import { Fragment, useState, type ReactNode } from 'react';
import { AdminHeading } from './admin-ui';
import { adminMetadata, type AdminModule } from './admin-metadata';
import { DashboardAdmin } from './dashboard-admin';
import { ResourceAdmin } from './resource-admin';
import { MembersAdmin } from './members-admin';
import { ContributionsAdmin } from './contributions-admin';
import { CertificatesAdmin } from './certificates-admin';
import { AccessAdmin } from './access-admin';
import { AuditAdmin, EmailAdmin, ReportsAdmin } from './misc-admin';
import { CheckinPanel } from './checkin-panel';
import { MediaUpload } from './media-upload';

const moduleViews = {
  dashboard: <DashboardAdmin />,
  pages: <ResourceAdmin resource="pages" createLabel="Thêm trang" />,
  members: <MembersAdmin />,
  projects: <ResourceAdmin resource="projects" createLabel="Thêm dự án" />,
  events: (
    <div className="space-y-8">
      <ResourceAdmin resource="events" createLabel="Thêm sự kiện" />
      <CheckinPanel />
    </div>
  ),
  news: (
    <Tabs
      tabs={[
        ['Bài viết', <ResourceAdmin key="posts" resource="posts" createLabel="Thêm bài viết" />],
        ['Chuyên mục', <ResourceAdmin key="categories" resource="categories" />],
      ]}
    />
  ),
  network: (
    <Tabs
      tabs={[
        ['Nhóm thành viên', <ResourceAdmin key="groups" resource="member-groups" />],
        ['Chapters', <ResourceAdmin key="chapters" resource="chapters" />],
      ]}
    />
  ),
  partners: <ResourceAdmin resource="partners" createLabel="Thêm đối tác" />,
  contributions: <ContributionsAdmin />,
  certificates: (
    <Tabs
      tabs={[
        ['Chứng nhận đã cấp', <CertificatesAdmin key="certificates" />],
        ['Mẫu chứng nhận', <ResourceAdmin key="templates" resource="certificate-templates" />],
      ]}
    />
  ),
  library: (
    <div className="space-y-8">
      <MediaUpload />
      <Tabs
        tabs={[
          ['Tài liệu nội bộ', <ResourceAdmin key="library" resource="library" />],
          ['Media', <ResourceAdmin key="media" resource="media" />],
        ]}
      />
    </div>
  ),
  contact: <ResourceAdmin resource="contacts" />,
  email: (
    <Tabs
      tabs={[
        ['Lịch sử gửi', <EmailAdmin key="logs" />],
        ['Mẫu email', <ResourceAdmin key="templates" resource="email-templates" />],
      ]}
    />
  ),
  reports: <ReportsAdmin />,
  seo: (
    <Tabs
      tabs={[
        ['Chuyển hướng', <ResourceAdmin key="redirects" resource="seo-redirects" />],
        ['Navigation', <ResourceAdmin key="navigation" resource="navigation" />],
      ]}
    />
  ),
  access: <AccessAdmin />,
  audit: <AuditAdmin />,
  settings: <ResourceAdmin resource="settings" />,
} satisfies Record<AdminModule, ReactNode>;

export function AdminRouter({ module }: { module: AdminModule }) {
  return (
    <Fragment key={module}>
      <AdminHeading {...adminMetadata[module]} />
      {moduleViews[module]}
    </Fragment>
  );
}

function Tabs({ tabs }: { tabs: [label: string, content: ReactNode][] }) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div className="hairline mb-6 flex flex-wrap gap-2 border-b">
        {tabs.map(([label], index) => (
          <button
            key={label}
            onClick={() => setActive(index)}
            className={`border-b-2 px-4 py-3 text-sm font-medium ${active === index ? 'text-primary border-[var(--gieo-primary)]' : 'text-muted border-transparent'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tabs[active]?.[1]}
    </div>
  );
}
