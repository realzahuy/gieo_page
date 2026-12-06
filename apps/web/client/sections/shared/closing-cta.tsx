import type { CSSProperties } from 'react';
import type { PageLink, PageProps } from '@/client/types/content';
import { Kicker } from '@/client/components/layout/section';
import { TextReveal } from '@/client/components/motion/text-reveal';
import { LinkButton } from '@/client/components/ui/button';

/**
 * Closing invitation used at the end of CMS pages (`cta` props): a rounded green panel on
 * the page background, set apart from the darker footer below it.
 */
export function ClosingCta({
  id,
  section,
  fallbackActions = [{ label: 'Kết nối với GIEO', href: '/contact' }],
}: {
  id: string;
  section: PageProps<'about'>['cta'];
  fallbackActions?: PageLink[] | undefined;
}) {
  const { actions } = section;
  const merged = [
    ...actions,
    ...fallbackActions.filter((a) => !actions.some((b) => b.href === a.href)),
  ].slice(0, 2);

  return (
    <section className="pt-2 pb-[clamp(2rem,1.5rem+2vw,3.5rem)]" aria-labelledby={`${id}-cta`}>
      <div
        className="shell rounded-card tone-dark text-frost relative isolate grid items-center gap-x-[clamp(1.5rem,1rem+2vw,3rem)] gap-y-6 overflow-hidden bg-[#09584a] px-[clamp(1.5rem,1rem+2.5vw,3.5rem)] py-[clamp(1.75rem,1.25rem+2vw,3rem)] lg:grid-cols-[minmax(0,1fr)_auto]"
        data-reveal
      >
        <div
          aria-hidden="true"
          className="bg-brand-400/30 absolute -top-32 -right-24 -z-10 size-[24rem] rounded-full blur-3xl"
        />
        <div className="grid gap-2">
          {/* Gold lacks contrast on this green, so the soft tint is used here. */}
          {section.eyebrow ? (
            <Kicker className="on-dark:text-gold-soft">{section.eyebrow}</Kicker>
          ) : null}
          <TextReveal id={`${id}-cta`} text={section.title} className="text-h3 max-w-[24ch]" />
          {section.description ? (
            <p
              className="text-frost/80 max-w-[56ch]"
              data-reveal
              style={{ '--i': 2 } as CSSProperties}
            >
              {section.description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-3" data-reveal style={{ '--i': 3 } as CSSProperties}>
          {merged.map((action, index) => (
            <LinkButton
              key={action.href}
              href={action.href}
              variant={index === 0 ? 'gold' : 'outline-light'}
            >
              {action.label}
            </LinkButton>
          ))}
        </div>
      </div>
    </section>
  );
}
