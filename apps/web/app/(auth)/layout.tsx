import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/client/components/layout/logo';

/**
 * Sign-in, registration and account recovery: one centred card on the site canvas, no
 * photography. `.site` gives the Client base styles.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site bg-canvas font-gieo text-body text-ink flex min-h-svh flex-col antialiased">
      <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Logo />
        <Link
          href="/"
          className="text-small text-ink-soft hover:text-ink hover:bg-surface inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 font-semibold transition-colors duration-300"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Về website
        </Link>
      </header>
      <main id="main-content" className="grid flex-1 place-items-center px-5 pb-16 sm:px-8">
        <div className="rounded-tile border-line bg-surface w-full max-w-[26rem] border p-6 sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
