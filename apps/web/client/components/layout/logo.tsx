'use client';

import Link from 'next/link';
import { cn } from '@gieo/ui';
import { useSiteLogos } from './site-logos';

/** The logo configured for the current surface, or the site name when no logo is set. */
export function Logo({
  name,
  tone = 'light',
  priority = false,
  linkToHome = true,
  className,
}: {
  name?: string | undefined;
  tone?: 'light' | 'dark' | undefined;
  priority?: boolean | undefined;
  linkToHome?: boolean | undefined;
  className?: string | undefined;
}) {
  const logos = useSiteLogos();
  const siteName = name ?? logos.name;
  const dark = tone === 'dark' ? logos.dark : null;
  const src = dark ?? logos.light;
  const plate = tone === 'dark' && Boolean(src) && !dark;
  const wrapperClassName = cn(
    'inline-flex min-h-11 shrink-0 items-center rounded-lg',
    linkToHome && 'group/logo',
    plate && 'rounded-tile bg-white px-4 py-3',
    className,
  );
  const artworkClassName =
    'ease-gentle h-auto w-[clamp(5.75rem,5rem+2vw,7.25rem)] transition-transform duration-500 group-hover/logo:scale-[1.03]';
  const artwork = src ? (
    // eslint-disable-next-line @next/next/no-img-element -- uploaded logo of unknown size
    <img
      src={src}
      alt={linkToHome ? '' : siteName}
      fetchPriority={priority ? 'high' : undefined}
      className={cn(artworkClassName, 'max-h-14 object-contain')}
    />
  ) : (
    <span className="text-lg font-bold">{siteName}</span>
  );

  return linkToHome ? (
    <Link href="/" aria-label={`${siteName} – Trang chủ`} className={wrapperClassName}>
      {artwork}
    </Link>
  ) : (
    <span className={wrapperClassName}>{artwork}</span>
  );
}
