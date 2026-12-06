import type { ReactNode } from 'react';
import { cn } from '@gieo/ui';

/**
 * Honest "nothing here yet" state: one short muted line, no frame, with an optional
 * action. GIEO never fills gaps with invented content.
 */
export function EmptyState({
  title,
  action,
  className,
}: {
  title: string;
  action?: ReactNode | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2', className)} data-reveal>
      <p className="text-ink-muted">{title}</p>
      {action}
    </div>
  );
}
