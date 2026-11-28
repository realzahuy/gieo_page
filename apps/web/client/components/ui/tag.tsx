import type { ReactNode } from 'react';
import { cn } from '@gieo/ui';

type Tone = 'neutral' | 'green' | 'gold' | 'light' | 'outline';

const tones: Record<Tone, string> = {
  neutral: 'border-line bg-brand-50 text-ink-soft',
  green: 'border-transparent bg-brand-100 text-brand-800',
  gold: 'border-transparent bg-gold-soft text-gold-ink',
  light: 'border-transparent bg-white/90 text-brand-900',
  outline: 'border-white/20 text-frost',
};

/** Small label for categories, fields and statuses. */
export function Tag({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: Tone | undefined;
  className?: string | undefined;
}) {
  return (
    <span
      className={cn(
        'text-micro inline-flex items-center gap-[0.45rem] rounded-full border px-[0.7rem] py-[0.3rem] leading-[1.35] font-medium whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
