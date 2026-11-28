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

export async function generateMetadata(): Promise<Metadata> {
  const layout = await getPublicLayout();
  return {
    title: { default: layout.settings.site?.name ?? 'GIEO', template: '%s | GIEO' },
    description: layout.settings.site?.slogan,
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
