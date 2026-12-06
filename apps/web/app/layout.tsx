import type { Metadata } from 'next';
import { getPublicLayout } from '@/lib/layout';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/600.css';
import '@fontsource/oswald/700.css';
import './globals.css';
import { adminThemeScript } from '@/lib/admin-theme';
import { SiteLogosProvider } from '@/client/components/layout/site-logos';

export async function generateMetadata(): Promise<Metadata> {
  const layout = await getPublicLayout();
  return {
    title: { default: layout.site.name, template: '%s | GIEO' },
    description: layout.site.slogan,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Every Logo (website, sign-in, admin) shows the logos set under Admin › Cài đặt.
  const { site } = await getPublicLayout();
  return (
    <html lang="vi" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: adminThemeScript }} />
      </head>
      <body>
        <SiteLogosProvider
          logos={{ name: site.shortName, light: site.logoLight, dark: site.logoDark }}
        >
          {children}
        </SiteLogosProvider>
      </body>
    </html>
  );
}
