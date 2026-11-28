import Image from 'next/image';
import type { CSSProperties } from 'react';
import { cn } from '@gieo/ui';
import { heritageImages, type HeritageImageKey } from '@/lib/heritage';

/**
 * Responsive photograph. CMS/API media (`src`) wins; otherwise a licensed heritage photo
 * is used and labelled as illustrative so it is never mistaken for GIEO documentation.
 */
export function Picture({
  src,
  fallback,
  alt,
  sizes = '(min-width: 64rem) 50vw, 100vw',
  ratio,
  priority = false,
  caption = 'credit',
  zoom = false,
  fill = false,
  reveal = false,
  className,
  imageClassName,
  style,
}: {
  src?: string | null | undefined;
  fallback?: HeritageImageKey | undefined;
  alt?: string | undefined;
  sizes?: string | undefined;
  ratio?: string | undefined;
  priority?: boolean | undefined;
  caption?: 'credit' | 'none' | undefined;
  /** Scale the photo slowly while the closest `group/card` ancestor is hovered or focused. */
  zoom?: boolean | undefined;
  /** Absolutely cover the nearest positioned ancestor (backgrounds, panels). */
  fill?: boolean | undefined;
  /** `true` unveils on scroll; `'load'` unveils immediately (above the fold). */
  reveal?: boolean | 'load' | undefined;
  className?: string | undefined;
  imageClassName?: string | undefined;
  style?: CSSProperties | undefined;
}) {
  const asset = fallback ? heritageImages[fallback] : undefined;
  const source = src || asset?.src;
  const isIllustrative = !src && Boolean(asset);

  return (
    <figure
      className={cn(
        'bg-brand-100 isolate m-0 overflow-hidden',
        fill ? 'absolute inset-0' : 'relative',
        className,
      )}
      style={{ ...(ratio ? { aspectRatio: ratio } : {}), ...style }}
      data-reveal={reveal === true ? 'mask' : undefined}
      data-animate={reveal === 'load' ? 'mask' : undefined}
    >
      {source ? (
        <Image
          src={source}
          alt={alt ?? asset?.alt ?? ''}
          fill
          sizes={sizes}
          priority={priority}
          className={cn(
            'ease-gentle object-cover transition-[scale,filter] duration-[1600ms]',
            zoom && 'group-hover/card:scale-[1.04] group-focus-visible/card:scale-[1.04]',
            imageClassName,
          )}
          unoptimized={Boolean(src && !src.startsWith('/'))}
        />
      ) : (
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,var(--color-brand-200),transparent_55%),linear-gradient(135deg,var(--color-brand-100),var(--color-brand-50))]"
          aria-hidden="true"
        />
      )}
      {caption === 'credit' && isIllustrative && asset ? (
        <figcaption className="bg-brand-900/70 text-frost absolute right-3 bottom-3 z-1 rounded-full px-2.5 py-1 text-xs leading-tight backdrop-blur-sm">
          {asset.title} · Ảnh minh họa
        </figcaption>
      ) : null}
    </figure>
  );
}
