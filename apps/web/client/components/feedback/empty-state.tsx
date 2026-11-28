import type { ReactNode } from 'react';
import { cn } from '@gieo/ui';
import type { HeritageImageKey } from '@/lib/heritage';
import { DrumPattern } from '../media/drum-pattern';
import { Picture } from '../media/picture';

/**
 * Honest "not yet published" state. GIEO never fills gaps with invented content, so
 * empty collections get an intentional editorial composition instead of a blank grid.
 */
export function EmptyState({
  kicker = 'Đang cập nhật',
  title,
  description,
  action,
  image,
  tone = 'light',
  size = 'large',
  reverse = false,
  className,
}: {
  kicker?: string | undefined;
  title: string;
  description?: string | null | undefined;
  action?: ReactNode | undefined;
  image?: HeritageImageKey | undefined;
  tone?: 'light' | 'dark' | undefined;
  size?: 'large' | 'compact' | undefined;
  /** Places the photograph on the right to vary rhythm between consecutive sections. */
  reverse?: boolean | undefined;
  className?: string | undefined;
}) {
  const dark = tone === 'dark';
  return (
    <div
      className={cn(
        'rounded-card relative isolate grid overflow-hidden border',
        dark ? 'text-frost border-white/15 bg-white/5' : 'border-line bg-white',
        image &&
          (reverse
            ? 'md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]'
            : 'md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'),
        className,
      )}
      data-reveal
    >
      {image ? (
        <Picture
          fallback={image}
          className={cn('min-h-64', reverse && 'md:order-2')}
          sizes="(min-width: 64rem) 40vw, 100vw"
          reveal
        />
      ) : null}
      <div
        className={cn(
          'relative grid content-center justify-items-start gap-4 overflow-hidden',
          size === 'compact'
            ? 'p-[clamp(1.5rem,1rem+2vw,2.5rem)]'
            : 'p-[clamp(1.75rem,1rem+3vw,3.5rem)]',
        )}
      >
        <DrumPattern
          className={cn(
            'absolute -right-28 -bottom-28 -z-10 w-72',
            dark ? 'text-gold/10' : 'text-brand-600/10',
          )}
        />
        <p className={cn('text-label uppercase', dark ? 'text-gold' : 'text-brand-600')}>
          {kicker}
        </p>
        <h3 className={cn('max-w-[24ch]', size === 'compact' ? 'text-h4' : 'text-h3')}>{title}</h3>
        {description ? (
          <p className={cn('max-w-[54ch]', dark ? 'text-frost/75' : 'text-ink-muted')}>
            {description}
          </p>
        ) : null}
        {action ? <div className="mt-2 flex flex-wrap gap-3">{action}</div> : null}
      </div>
    </div>
  );
}
