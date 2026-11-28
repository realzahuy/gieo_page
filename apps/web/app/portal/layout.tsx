import { Info } from 'lucide-react';
import { PortalNav } from '@/components/portal/portal-nav';
import { WorkspaceHeader } from '@/components/workspace-header';
import { statusLabel } from '@/lib/format';
import { currentSession } from '@/lib/server-auth';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await currentSession();
  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">
        Chuyển đến nội dung
      </a>
      <PortalNav fullName={session.user.fullName} email={session.user.email} />
      <div className="workspace-main">
        <WorkspaceHeader fullName={session.user.fullName} />
        {session.user.memberStatus && session.user.memberStatus !== 'ACTIVE' ? (
          <div className="workspace-notice">
            <Info size={18} />
            <p>
              Trạng thái hồ sơ: <strong>{statusLabel(session.user.memberStatus)}</strong>. Một số
              chức năng sẽ mở sau khi hồ sơ được phê duyệt.
            </p>
          </div>
        ) : null}
        <main id="main-content" className="workspace-content">
          {children}
        </main>
      </div>
    </div>
  );
}
