'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@gieo/ui';
import { Picture } from '@/client/components/media/picture';

export type PillarPanel = {
  title: string;
  description: string;
  href?: string | undefined;
  src?: string | undefined;
};

/** Pointer must rest this long on a panel before it opens, so sweeping across is calm. */
const HOVER_INTENT_MS = 180;

/**
 * Expanding gallery for the five pillars. On wide screens one panel is open at a time
 * (the first by default, also without JavaScript); panels open on hover after a short
 * intent delay or on keyboard focus, with slow, eased transitions. On small screens the
 * panels stack as full cards.
 */
export function PillarAccordion({ items }: { items: PillarPanel[] }) {
  const [active, setActive] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function open(index: number, delay = HOVER_INTENT_MS) {
    window.clearTimeout(timer.current);
    if (delay === 0) setActive(index);
    else timer.current = window.setTimeout(() => setActive(index), delay);
  }

  return (
    <ul
      className="grid gap-4 sm:max-lg:grid-cols-2 lg:flex lg:h-[clamp(30rem,68vh,40rem)] lg:gap-3"
      onPointerLeave={() => open(0, 400)}
    >
      {items.map((item, i) => {
        const isOpen = active === i;
        const body = (
          <>
            <Picture
              src={item.src}
              fill
              sizes="(min-width: 64rem) 45vw, 100vw"
              className="-z-20"
              imageClassName="transition-[scale] duration-[2000ms] ease-gentle group-hover/panel:scale-[1.04]"
            />
            {/* Closed panels are dimmed by an overlay (opacity is cheap to animate; filters on
                large photos are not). */}
            <span
              className={cn(
                'bg-brand-950/45 absolute inset-0 -z-10 hidden transition-opacity duration-700 lg:block',
                isOpen ? 'opacity-0' : 'opacity-100',
              )}
              aria-hidden="true"
            />
            <span
              className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(0_51_43/0.2)_0%,rgb(0_51_43/0.55)_45%,rgb(0_32_27/0.95)_100%)]"
              aria-hidden="true"
            />
            <span
              className={cn(
                'text-gold absolute top-5 left-5 text-xl font-semibold tabular-nums lg:top-8 lg:left-8',
              )}
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <span
              className={cn(
                'text-frost absolute bottom-8 left-1/2 hidden -translate-x-1/2 rotate-180 text-[1.375rem] font-semibold whitespace-nowrap transition-opacity [writing-mode:vertical-rl] lg:block',
                isOpen ? 'opacity-0 duration-200' : 'opacity-100 delay-300 duration-500',
              )}
              aria-hidden="true"
            >
              {item.title}
            </span>
            <span
              className={cn(
                'ease-gentle grid gap-3 transition-[opacity,translate] lg:w-[min(34rem,38vw)]',
                isOpen
                  ? 'opacity-100 duration-500 lg:translate-y-0 lg:delay-[300ms]'
                  : 'duration-200 lg:translate-y-4 lg:opacity-0',
              )}
            >
              <h3 className="text-h3">{item.title}</h3>
              <span className="text-frost/80 max-w-[38ch]">{item.description}</span>
              {item.href ? (
                <span className="text-small text-gold mt-2 inline-flex items-center gap-2 font-semibold">
                  Xem dự án
                  <ArrowUpRight size={18} aria-hidden="true" />
                </span>
              ) : null}
            </span>
          </>
        );
        const panel =
          'group/panel relative isolate flex min-h-96 flex-col justify-end overflow-hidden rounded-card p-6 text-frost lg:h-full lg:min-h-0 lg:p-8';
        return (
          <li
            key={item.title}
            className={cn(
              'min-w-0 transition-[flex-grow] duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] sm:max-lg:last:odd:col-span-full lg:flex-[1_1_0]',
              isOpen && 'lg:grow-[4.2]',
            )}
            data-reveal
            style={{ '--i': i } as CSSProperties}
            onPointerEnter={() => open(i)}
            onFocus={() => open(i, 0)}
          >
            {item.href ? (
              <Link href={item.href} className={panel}>
                {body}
              </Link>
            ) : (
              <div className={panel}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
