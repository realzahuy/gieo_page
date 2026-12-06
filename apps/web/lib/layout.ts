import { serverApi } from './api';

/** A link in the header (a page of the site) or in a footer column. */
export type NavigationItem = { label: string; href: string };
export type FooterColumn = { title: string; links: NavigationItem[] };

/** The website's settings (Admin › Cài đặt). */
export type SiteSettings = {
  name: string;
  shortName: string;
  slogan: string;
  description: string;
  logoLight: string | null;
  logoDark: string | null;
  contact: Partial<
    Record<
      'address' | 'hotline' | 'email' | 'website' | 'fanpage' | 'tiktok' | 'youtube',
      string | null
    >
  >;
  footer: { columns: FooterColumn[] };
  theme: Record<string, unknown>;
};

export type PublicLayout = {
  site: SiteSettings;
  /** The website's pages, in header order. */
  header: NavigationItem[];
  publishedPaths: string[];
};

export function getPublicLayout() {
  return serverApi<PublicLayout>('/public/layout');
}
