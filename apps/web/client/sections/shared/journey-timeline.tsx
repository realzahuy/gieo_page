'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@gieo/ui';
import { DrumPattern } from '@/client/components/media/drum-pattern';

export type JourneyStep = { year: string; title: string; description: string };

/**
 * Sticky scrollytelling timeline. The step nearest the viewport centre becomes active;
 * the sticky stage shows its year while a progress rail fills. Without JavaScript (or with
 * reduced motion) it degrades to a readable vertical list.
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

  const current = steps[active] ?? steps[0];
  if (!current) return null;
  const progress = steps.length > 1 ? active / (steps.length - 1) : 1;

  return (
    <div
      className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-[clamp(3rem,6vw,7rem)]"
      style={{ '--progress': progress } as CSSProperties}
    >
      <div className="relative hidden lg:block" aria-hidden="true">
        <div className="bg-brand-800 text-frost sticky top-[calc(50svh-min(19rem,40svh))] grid aspect-square max-h-[80svh] place-content-center place-items-center gap-2 overflow-hidden rounded-full text-center">
          <DrumPattern className="text-gold/30 ease-gentle absolute inset-[4%] w-[92%] rotate-[calc(var(--progress)*90deg)] transition-[rotate] duration-[1400ms]" />
          <span
            key={current.year}
            className="text-gold relative text-[clamp(3.5rem,2rem+4vw,6rem)] leading-none font-bold tracking-[-0.03em] tabular-nums motion-safe:animate-[rise-in_600ms_var(--ease-gentle)]"
          >
            {current.year}
          </span>
          <span className="text-h3 relative">{current.title}</span>
          <span className="text-label text-frost/75 relative">
            {String(active + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
          </span>
        </div>
      </div>

      <ol
        className="on-dark:before:bg-[linear-gradient(var(--color-gold),var(--color-gold))_no-repeat_top/100%_calc(var(--progress)*100%),rgb(255_255_255/0.15)] relative grid pl-[clamp(2rem,1.5rem+2vw,3rem)] before:absolute before:inset-y-2.5 before:left-[0.45rem] before:w-0.5 before:bg-[linear-gradient(var(--color-brand-600),var(--color-brand-600))_no-repeat_top/100%_calc(var(--progress)*100%),var(--color-line)] before:transition-[background-size] before:duration-900"
        aria-label={label}
      >
        {steps.map((step, index) => {
          const isActive = index === active;
          const reached = index <= active;
          return (
            <li
              key={step.year}
              ref={(node) => {
                refs.current[index] = node;
              }}
              data-step={index}
              className="relative grid gap-2 py-6 lg:min-h-[clamp(12rem,28svh,18rem)] lg:content-center"
            >
              <span
                className={cn(
                  'ease-gentle absolute top-[1.85rem] -left-[clamp(2rem,1.5rem+2vw,3rem)] size-[1.1rem] rounded-full border-2 transition-[border-color,background-color,scale] duration-500 lg:top-1/2 lg:-mt-[0.55rem]',
                  reached
                    ? 'border-brand-600 bg-brand-600 on-dark:border-gold on-dark:bg-gold'
                    : 'border-line-strong bg-white',
                  isActive && 'scale-115 shadow-[0_0_0_6px_rgb(0_127_104/0.16)]',
                )}
                aria-hidden="true"
              />
              <p className="text-brand-800 on-dark:text-gold text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] leading-[1.1] font-bold tabular-nums">
                {step.year}
              </p>
              <h3
                className={cn(
                  'text-h3 transition-colors duration-500',
                  isActive && 'text-brand-600 on-dark:text-gold',
                )}
              >
                {step.title}
              </h3>
              <p className="text-lead text-ink-muted on-dark:text-frost/75 max-w-[44ch]">
                {step.description}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
