import type { ReactNode } from 'react';
import { cn } from '@gieo/ui';

const minimums = {
  sm: 'grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))]',
  md: 'grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))]',
  lg: 'grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))]',
};

/** Fluid auto-fill grid for related content. `min` is the smallest comfortable card width. */
export function CardGrid({
  children,
  min = 'md',
}: {
  children: ReactNode;
  min?: keyof typeof minimums;
}) {
  return (
    <div className={cn('grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10', minimums[min])}>
      {children}
    </div>
  );
}
