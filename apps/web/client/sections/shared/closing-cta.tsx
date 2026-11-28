import type { CSSProperties } from 'react';
import type { Section } from '@/client/types/content';
import { DrumPattern } from '@/client/components/media/drum-pattern';
import { TextReveal } from '@/client/components/motion/text-reveal';
import { LinkButton } from '@/client/components/ui/button';
import { Eyebrow } from '@/client/components/ui/eyebrow';

type Action = { label: string; href: string };

/**
 * Closing invitation band used at the end of the homepage and CMS pages. Registration
 * links are hidden while membership registration is closed, so no CTA leads to a dead end.
 */
export function ClosingCta({
  section,
  registrationOpen,
  fallbackActions = [{ label: 'Kết nối với GIEO', href: '/contact' }],
}: {
  section: Section;
  registrationOpen: boolean;
  fallbackActions?: Action[] | undefined;
}) {
  const actions = ((section.content.actions ?? []) as Action[]).filter(
    (action) => registrationOpen || action.href !== '/register',
  );
  const merged = [
    ...actions,
    ...fallbackActions.filter((a) => !actions.some((b) => b.href === a.href)),
  ].slice(0, 2);

  return (
    <section
      className="tone-dark from-brand-600 to-brand-800 text-frost relative isolate overflow-hidden bg-linear-135 py-[clamp(2.5rem,2rem+2vw,3.5rem)]"
      aria-labelledby={`${section.key}-cta`}
    >
      <DrumPattern className="absolute top-1/2 right-[clamp(-22rem,-14vw,-8rem)] -z-10 w-[clamp(28rem,62vw,60rem)] -translate-y-1/2 text-white/15" />
      <div className="shell grid gap-6">
        {section.eyebrow ? (
          <Eyebrow reveal="fade" white>
            {section.eyebrow}
          </Eyebrow>
        ) : null}
        <TextReveal
          id={`${section.key}-cta`}
          text={section.title ?? ''}
          className="text-h1 max-w-[16ch]"
        />
        <div className="grid items-end gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-6 lg:grid-cols-[minmax(0,1fr)_auto]">
          {section.content.body ? (
            <p
              className="text-lead max-w-[52ch] text-white"
              data-reveal
              style={{ '--i': 2 } as CSSProperties}
            >
              {section.content.body}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-3" data-reveal style={{ '--i': 3 } as CSSProperties}>
            {merged.map((action, index) => (
              <LinkButton
                key={action.href}
                href={action.href}
                size="lg"
                variant={index === 0 ? 'gold' : 'outline-light'}
              >
                {action.label}
              </LinkButton>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
