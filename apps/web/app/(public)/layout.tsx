import type { Metadata } from 'next';
import { SiteShell } from '@/client/components/layout/site-shell';
import { siteOrigin } from '@/client/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
