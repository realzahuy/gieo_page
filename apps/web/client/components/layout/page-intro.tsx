import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@gieo/ui';
import { DrumPattern } from '../media/drum-pattern';
import { TextReveal } from '../motion/text-reveal';
import { Eyebrow } from '../ui/eyebrow';
import { Breadcrumb, type Crumb } from './breadcrumb';

/**
 * Opening band for every inner page: a typographic hero on deep green, without photography
 * (the homepage keeps the only photographic hero). Cover images of detail pages are shown
 * inside the page body instead.
 */
export function PageIntro({
  eyebrow,
  title,
  lead,
  breadcrumb,
  meta,
  aside,
}: {
  eyebrow?: string | null | undefined;
  title: string;
  lead?: string | null | undefined;
  breadcrumb: Crumb[];
  /** Facts, tags or controls displayed under the lead. */
  meta?: ReactNode | undefined;
  /** Optional side column (e.g. member identity card). */
  aside?: ReactNode | undefined;
}) {
  return (
    <section className="tone-dark text-frost relative isolate overflow-hidden bg-[radial-gradient(circle_at_85%_15%,rgb(112_183_126/0.22),transparent_45%),linear-gradient(160deg,var(--color-brand-800),var(--color-brand-900))] pt-[calc(var(--header-offset)+clamp(1rem,0.75rem+1.5vw,2rem))] pb-[clamp(2rem,1.5rem+2vw,3rem)]">
      <DrumPattern className="text-gold/15 pointer-events-none absolute top-1/2 -right-64 -z-10 w-[clamp(26rem,55vw,48rem)] -translate-y-1/2" />

      <div className="shell relative grid gap-[clamp(1rem,0.75rem+1.5vw,2rem)]">
        <Breadcrumb items={breadcrumb} />
        <div
          className={cn(
            'grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10',
            Boolean(aside) && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end',
          )}
        >
          <div className="grid content-end justify-items-start gap-5">
            {eyebrow ? <Eyebrow animate="fade">{eyebrow}</Eyebrow> : null}
            <TextReveal as="h1" trigger="load" text={title} className="text-h1 max-w-[22ch]" />
            {lead ? (
              <p
                className="text-lead text-frost/80 max-w-[52ch]"
                data-animate
                style={{ '--i': 4 } as CSSProperties}
              >
                {lead}
              </p>
            ) : null}
            {meta ? (
              <div
                className="flex w-full flex-wrap gap-3"
                data-animate
                style={{ '--i': 5 } as CSSProperties}
              >
                {meta}
              </div>
            ) : null}
          </div>
          {aside ? <div className="relative">{aside}</div> : null}
        </div>
      </div>
    </section>
  );
}
