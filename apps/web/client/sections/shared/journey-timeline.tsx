'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@gieo/ui';

export type JourneyStep = { period: string; title: string; description: string };

/**
 * Vertical timeline: one straight axis links every milestone. On large screens the axis sits
 * in the centre and steps alternate sides; on small screens it runs down the left edge.
 * The step nearest the viewport centre becomes active and the axis fills up to it.
 * Without JavaScript it stays a readable list with the first step highlighted.
 */
export function JourneyTimeline({ steps, label }: { steps: JourneyStep[]; label: string }) {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, [steps.length]);

  if (!steps.length) return null;
  const progress = steps.length > 1 ? active / (steps.length - 1) : 1;

  return (
    <div className="relative" style={{ '--progress': progress } as CSSProperties}>
      {/* The axis: a faint full-length track with a filled segment up to the active step. */}
      <div
        className="on-dark:bg-white/15 bg-line absolute inset-y-3 left-[0.55rem] w-0.5 lg:left-1/2 lg:-translate-x-1/2"
        aria-hidden="true"
      >
        <div className="bg-brand-600 on-dark:bg-gold ease-gentle h-[calc(var(--progress)*100%)] w-full transition-[height] duration-900" />
      </div>

      <ol className="relative grid gap-[clamp(1.5rem,1rem+2vw,3rem)]" aria-label={label}>
        {steps.map((step, index) => {
          const isActive = index === active;
          const reached = index <= active;
          const right = index % 2 === 1;
          return (
            <li
              key={step.period}
              ref={(node) => {
                refs.current[index] = node;
              }}
              data-step={index}
              className="relative grid pl-[clamp(2.25rem,1.8rem+1.5vw,3rem)] lg:grid-cols-2 lg:pl-0"
            >
              <span
                className={cn(
                  'ease-gentle absolute top-1.5 left-0 size-[1.2rem] rounded-full border-2 transition-[border-color,background-color,scale] duration-500 lg:left-1/2 lg:-translate-x-1/2',
                  reached
                    ? 'border-brand-600 bg-brand-600 on-dark:border-gold on-dark:bg-gold'
                    : 'border-line-strong on-dark:border-white/40 on-dark:bg-brand-900 bg-white',
                  isActive && 'scale-125 shadow-[0_0_0_6px_rgb(0_127_104/0.18)]',
                )}
                aria-hidden="true"
              />
              <div
                className={cn(
                  'grid gap-2',
                  right
                    ? 'lg:col-start-2 lg:pl-[clamp(2.5rem,4vw,4.5rem)]'
                    : 'lg:pr-[clamp(2.5rem,4vw,4.5rem)] lg:text-right',
                )}
              >
                <p className="text-brand-800 on-dark:text-gold text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] leading-[1.1] font-bold tabular-nums">
                  {step.period}
                </p>
                <h3
                  className={cn(
                    'text-h3 transition-colors duration-500',
                    isActive && 'text-brand-600 on-dark:text-gold',
                  )}
                >
                  {step.title}
                </h3>
                <p
                  className={cn(
                    'text-lead text-ink-muted on-dark:text-frost/75 max-w-[44ch]',
                    !right && 'lg:ml-auto',
                  )}
                >
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
