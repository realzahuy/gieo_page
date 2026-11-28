import type { CSSProperties, ReactNode } from 'react';
import { DrumPattern } from '../media/drum-pattern';
import { Eyebrow } from '../ui/eyebrow';

/** Full-height state for 404, errors and other interruptions of the journey. */
export function StatusView({
  code,
  eyebrow,
  title,
  description,
  children,
}: {
  code?: string | undefined;
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode | undefined;
}) {
  return (
    <main
      id="main-content"
      className="flex min-h-[86svh] items-center pt-[calc(var(--header-offset)+2rem)] pb-[clamp(2.5rem,2rem+3vw,4.5rem)]"
    >
      <div className="shell grid items-center gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div
          className="relative grid w-[min(100%,26rem)] place-items-center justify-self-center"
          aria-hidden="true"
        >
          <DrumPattern className="text-brand-600 col-start-1 row-start-1 opacity-85" />
          {code ? (
            <span className="bg-canvas text-brand-900 col-start-1 row-start-1 rounded-full px-4 py-1.5 text-[clamp(2rem,1.5rem+2vw,3rem)] font-bold">
              {code}
            </span>
          ) : null}
        </div>
        <div className="grid justify-items-start gap-5">
          <Eyebrow animate="fade">{eyebrow}</Eyebrow>
          <h1 className="text-h1 max-w-[16ch]" data-animate style={{ '--i': 1 } as CSSProperties}>
            {title}
          </h1>
          <p
            className="text-lead text-ink-soft max-w-[48ch]"
            data-animate
            style={{ '--i': 2 } as CSSProperties}
          >
            {description}
          </p>
          {children ? (
            <div
              className="flex flex-wrap items-center gap-4"
              data-animate
              style={{ '--i': 3 } as CSSProperties}
            >
              {children}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
