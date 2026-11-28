import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@gieo/ui';

/**
 * Small uppercase kicker with a leading rule. Turns gold on dark surfaces; `white` is for
 * mid-green surfaces where gold would lack contrast.
 */
export function Eyebrow({
  children,
  className,
  reveal,
  animate,
  style,
  white = false,
}: {
  children: ReactNode;
  className?: string | undefined;
  reveal?: string | undefined;
  animate?: string | undefined;
  style?: CSSProperties | undefined;
  white?: boolean | undefined;
}) {
  return (
    <p
      className={cn(
        'text-label inline-flex items-center gap-3 uppercase before:h-px before:w-7 before:bg-current',
        white ? 'text-white' : 'text-brand-600 on-dark:text-gold',
        className,
      )}
      data-reveal={reveal}
      data-animate={animate}
      style={style}
    >
      {children}
    </p>
  );
}
