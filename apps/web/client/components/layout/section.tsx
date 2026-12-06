import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@gieo/ui';
import { sentenceCase } from '@/client/lib/text';
import { TextReveal } from '../motion/text-reveal';
import { ArrowLink } from '../ui/button';

/**
 * Page bands share one background (the site canvas), so scrolling never flickers between
 * colours: sections are separated by space, not by fills. `panel` is a soft accent for the
 * odd band that needs one; `dark` is reserved for at most one immersive band per page.
 */
export type Tone = 'base' | 'panel' | 'dark';

const tones: Record<Tone, string> = {
  base: '',
  panel: 'bg-brand-100/60',
  dark: 'tone-dark bg-brand-800 text-frost',
};

const spacings = {
  default: 'py-[clamp(1.75rem,1.25rem+2vw,3rem)]',
  tight: 'py-[clamp(1.5rem,1.1rem+1.5vw,2.25rem)]',
  none: '',
};

/** Vertical rhythm + surface tone for a page band. Dark tones switch text to light. */
export function Section({
  tone = 'base',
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

/**
 * Small sentence-case kicker above a section title. CMS eyebrows are often typed in
 * capitals ("CƠ CẤU TỔ CHỨC"); they are shown as "Cơ cấu tổ chức". The brand name keeps
 * its capitals after the first word ("THAM GIA GIEO" → "Tham gia GIEO").
 */
export function Kicker({
  children,
  className,
}: {
  children: string;
  className?: string | undefined;
}) {
  return (
    <p
      className={cn('text-small text-brand-700 on-dark:text-gold font-semibold', className)}
      data-reveal="fade"
    >
      {sentenceCase(children).replace(/(?<=\s)gieo(?=\s|$)/gu, 'GIEO')}
    </p>
  );
}

/** Section heading: kicker, title, lead and optional action. */
export function SectionHeader({
  eyebrow,
  title,
  lead,
  action,
  actionAlign = 'start',
  titleId,
  align = 'split',
  flush = false,
  className,
}: {
  eyebrow?: string | null | undefined;
  title: string;
  lead?: ReactNode | undefined;
  action?: { href: string; label: string } | null | undefined;
  actionAlign?: 'start' | 'end' | undefined;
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
        !flush && 'mb-[clamp(1.5rem,1.1rem+1.5vw,2.5rem)]',
        align === 'split' && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end',
        center && 'justify-items-center text-center',
        className,
      )}
    >
      <div className="grid gap-3">
        {eyebrow ? <Kicker>{eyebrow}</Kicker> : null}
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
            <ArrowLink
              href={action.href}
              className={cn(
                'on-dark:text-frost',
                actionAlign === 'end' && 'justify-self-end text-right',
              )}
            >
              {action.label}
            </ArrowLink>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
