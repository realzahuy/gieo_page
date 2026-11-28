import type { ReactNode } from 'react';
import { cn } from '@gieo/ui';
import { Section } from '@/client/components/layout/section';

/** Two-column detail body: long-form content beside a sticky information panel. */
export function DetailLayout({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <Section tone="white" spacing="tight">
      <div
        className={cn(
          'shell grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-12',
          Boolean(aside) &&
            'lg:grid-cols-[minmax(0,8fr)_minmax(18rem,4fr)] lg:items-start lg:gap-x-[clamp(2.5rem,5vw,6rem)]',
        )}
      >
        <div className="grid min-w-0 content-start gap-6">{children}</div>
        {aside ? (
          <aside className="grid gap-4 lg:sticky lg:top-[calc(var(--header-offset)+1rem)]">
            {aside}
          </aside>
        ) : null}
      </div>
    </Section>
  );
}

/** Card for the sticky aside (facts, registration, CTAs). */
export function InfoPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div
      className="rounded-card border-line bg-canvas grid gap-5 border p-[clamp(1.5rem,1rem+1.5vw,2.25rem)]"
      data-reveal
    >
      <h2 className="text-h4">{title}</h2>
      {children}
    </div>
  );
}

export function FactList({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid">
      {items.map(([label, value]) => (
        <div key={label} className="border-line grid gap-0.5 border-b py-3 first:pt-0">
          <dt className="text-micro text-ink-muted">{label}</dt>
          <dd className="font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DetailHeading({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="text-h3 mt-6 first:mt-0" data-reveal="fade">
      {children}
    </h2>
  );
}

export function PanelActions({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 *:w-full">{children}</div>;
}

/** Small print under detail content (privacy notes, data provenance). */
export function DetailNote({ children }: { children: ReactNode }) {
  return <p className="border-line text-small text-ink-muted border-t pt-4">{children}</p>;
}
