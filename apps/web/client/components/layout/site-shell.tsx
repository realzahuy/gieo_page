import type { CSSProperties, ReactNode } from 'react';
import '@fontsource/be-vietnam-pro/800.css';
import { getLayout } from '@/client/services/public-api';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

const HEX = /^#[0-9a-f]{6}$/i;

/** Maps the CMS `theme` setting onto Client colour tokens; invalid or missing values keep the brand palette. */
function themeOverrides(theme: Record<string, unknown> | undefined): CSSProperties {
  const map: Record<string, string> = {
    primary: '--color-brand-600',
    primaryDark: '--color-brand-800',
    sprout: '--color-brand-400',
    surface: '--color-brand-50',
  };
  return Object.fromEntries(
    Object.entries(map).flatMap(([key, token]) => {
      const value = theme?.[key];
      return typeof value === 'string' && HEX.test(value) ? [[token, value]] : [];
    }),
  ) as CSSProperties;
}

/**
 * Root of the public Client experience: header and footer around the page. Everything
 * Client-specific is styled beneath `.site`, so Admin and Portal are unaffected.
 */
export async function SiteShell({ children }: { children: ReactNode }) {
  const layout = await getLayout();
  const siteName = layout.settings.site?.shortName ?? 'GIEO';
  const headerItems = layout.navigation.filter((item) => item.location === 'HEADER');

  return (
    <div
      className="site bg-canvas font-gieo text-body text-ink relative flex min-h-svh flex-col overflow-x-clip antialiased"
      id="top"
      style={themeOverrides(layout.settings.theme)}
    >
      <a
        href="#main-content"
        className="bg-ink fixed top-3 left-3 z-[100] -translate-y-[200%] rounded-lg px-4 py-3 font-semibold text-white transition-transform duration-200 focus-visible:translate-y-0"
      >
        Chuyển đến nội dung
      </a>
      <SiteHeader items={headerItems} siteName={siteName} />
      <div className="flex-1">{children}</div>
      <SiteFooter layout={layout} />
    </div>
  );
}
