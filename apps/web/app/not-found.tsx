import { SiteShell } from '@/client/components/layout/site-shell';
import { NotFoundView } from '@/client/features/status/not-found-view';

/** Unmatched URLs render outside the (public) group, so the Client shell is applied here. */
export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundView />
    </SiteShell>
  );
}
