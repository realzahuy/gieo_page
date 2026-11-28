import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@gieo/ui';
import { TextReveal } from '../motion/text-reveal';
import { ArrowLink } from '../ui/button';

export type Tone = 'paper' | 'white' | 'deep' | 'night';

const tones: Record<Tone, string> = {
  paper: 'bg-canvas',
  white: 'bg-white',
  deep: 'tone-dark bg-brand-800 text-frost',
  night: 'tone-dark bg-brand-900 text-frost',
};

const spacings = {
  default: 'py-[clamp(2rem,1.5rem+2vw,3rem)]',
  tight: 'py-[clamp(1.5rem,1rem+1.5vw,2rem)]',
  none: '',
};

/** Vertical rhythm + surface tone for a page band. Dark tones switch text to light. */
export function Section({
  tone = 'paper',
  id,
  spacing = 'default',
  className,
  children,
  labelledBy,
}: {
  tone?: Tone | undefined;
  id?: string | undefined;
  spacing?: keyof typeof spacings | undefined;
  className?: string | undefined;
  children: ReactNode;
  labelledBy?: string | undefined;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn('relative', tones[tone], spacings[spacing], className)}
    >
      {children}
    </section>
  );
}

/** Section heading with index number, eyebrow, animated title, lead and optional action. */
export function SectionHeader({
  index,
  eyebrow,
  title,
  lead,
  action,
  titleId,
  align = 'split',
  flush = false,
  className,
}: {
  index?: number | undefined;
  eyebrow?: string | null | undefined;
  title: string;
  lead?: ReactNode | undefined;
  action?: { href: string; label: string } | null | undefined;
  titleId?: string | undefined;
  align?: 'split' | 'stack' | 'center' | undefined;
  /** Drops the bottom margin when the parent grid controls spacing. */
  flush?: boolean | undefined;
  className?: string | undefined;
}) {
  const center = align === 'center';
  return (
    <header
      className={cn(
        'grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-5',
        !flush && 'mb-[clamp(1.25rem,1rem+1.5vw,2rem)]',
        align === 'split' && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end',
        center && 'justify-items-center text-center',
        className,
      )}
    >
      <div className="grid gap-4">
        {eyebrow || index ? (
          <div
            className={cn('flex flex-wrap items-center gap-3', center && 'justify-center')}
            data-reveal="fade"
          >
            {index ? (
              <span className="text-small text-ink-muted on-dark:text-frost/70 font-medium tabular-nums">
                ({String(index).padStart(2, '0')})
              </span>
            ) : null}
            {eyebrow ? (
              <span className="text-label text-brand-600 on-dark:text-gold inline-flex items-center gap-3 uppercase before:h-px before:w-7 before:bg-current">
                {eyebrow}
              </span>
            ) : null}
          </div>
        ) : null}
        <TextReveal
          text={title}
          id={titleId}
          className={cn('text-h2 max-w-[18ch]', center && 'mx-auto')}
        />
      </div>
      {lead || action ? (
        <div
          className={cn(
            'grid content-end justify-items-start gap-4',
            align === 'split' && 'lg:pb-1.5',
            center && 'justify-items-center',
          )}
          data-reveal
          style={{ '--i': 2 } as CSSProperties}
        >
          {lead ? (
            <div className="text-lead text-ink-soft on-dark:text-frost/80 max-w-[46ch]">{lead}</div>
          ) : null}
          {action ? (
            <ArrowLink href={action.href} className="on-dark:text-frost">
              {action.label}
            </ArrowLink>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
