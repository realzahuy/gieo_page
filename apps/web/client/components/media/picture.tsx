import Image from 'next/image';
import { shouldUseOriginalImage } from '@/lib/media-url';
import type { CSSProperties } from 'react';
import { cn } from '@gieo/ui';

/** Responsive photograph from a URL stored in the CMS. */
export function Picture({
  src,
  alt,
  sizes = '(min-width: 64rem) 50vw, 100vw',
  ratio,
  priority = false,
  zoom = false,
  fill = false,
  reveal = false,
  className,
  imageClassName,
  style,
}: {
  src?: string | null | undefined;
  alt?: string | undefined;
  sizes?: string | undefined;
  ratio?: string | undefined;
  priority?: boolean | undefined;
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
      {src ? (
        <Image
          src={src}
          alt={alt ?? ''}
          fill
          sizes={sizes}
          priority={priority}
          className={cn(
            'ease-gentle object-cover transition-[scale,filter] duration-[1600ms]',
            zoom && 'group-hover/card:scale-[1.04] group-focus-visible/card:scale-[1.04]',
            imageClassName,
          )}
          unoptimized={shouldUseOriginalImage(src)}
        />
      ) : (
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,var(--color-brand-200),transparent_55%),linear-gradient(135deg,var(--color-brand-100),var(--color-brand-50))]"
          aria-hidden="true"
        />
      )}
    </figure>
  );
}
