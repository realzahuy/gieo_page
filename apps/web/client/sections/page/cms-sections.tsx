import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@gieo/ui';
import type { PageProps } from '@/client/types/content';
import { RichText } from '@/client/components/content/rich-text';
import { Kicker, Section as Band, SectionHeader } from '@/client/components/layout/section';
import { Picture } from '@/client/components/media/picture';
import { TextReveal } from '@/client/components/motion/text-reveal';
import { JourneyTimeline } from '../shared/journey-timeline';

type About = PageProps<'about'>;
/** `id` is the section's props key; it is also the anchor (`/about#timeline`). */
type Props<K extends keyof About> = { id: string; section: About[K] };
const titleId = (id: string) => `${id}-title`;
const gap = 'gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)]';

/** Founding story: sticky heading beside long-form paragraphs, closing on a wide photograph. */
export function StorySection({ id, section }: Props<'story'>) {
  return (
    <Band id={id} labelledBy={titleId(id)}>
      <div
        className={cn(
          'shell grid gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-[clamp(3rem,6vw,7rem)]',
          gap,
        )}
      >
        <div className="lg:sticky lg:top-[calc(var(--header-offset)+1rem)] lg:self-start">
          <SectionHeader
            eyebrow={section.eyebrow}
            title={section.title}
            titleId={titleId(id)}
            align="stack"
          />
        </div>
        <div className="pt-2" data-reveal>
          <RichText content={section.paragraphs.join('\n\n')} />
        </div>
      </div>
      {section.image ? (
        <div className="shell mt-[clamp(2.5rem,2rem+3vw,4.5rem)]">
          <Picture
            src={section.image}
            reveal
            sizes="(min-width: 90rem) 88rem, 100vw"
            className="rounded-panel aspect-4/3 md:aspect-21/9"
          />
        </div>
      ) : null}
    </Band>
  );
}

/**
 * Vision & mission as two equal, top-aligned cards (light and deep green). The label is set
 * as a display heading, the statement sits under a rule.
 */
export function VisionSection({ id, section }: Props<'vision'>) {
  const items = [
    { label: 'Tầm nhìn', text: section.vision, dark: false },
    { label: 'Sứ mệnh', text: section.mission, dark: true },
  ];
  return (
    <Band id={id} labelledBy={titleId(id)}>
      <div className="shell">
        <SectionHeader eyebrow={section.eyebrow} title={section.title} titleId={titleId(id)} />
        <div className={cn('grid items-stretch gap-y-4 md:grid-cols-2', gap)}>
          {items.map(({ label, text, dark }, i) => (
            <article
              key={label}
              className={cn(
                'rounded-panel relative isolate flex flex-col overflow-hidden p-[clamp(1.75rem,1rem+3vw,3.5rem)]',
                dark
                  ? 'tone-dark bg-brand-900 text-frost'
                  : 'border-line bg-brand-50 text-ink border',
              )}
              data-reveal
              style={{ '--i': i } as CSSProperties}
            >
              {dark ? (
                <div
                  aria-hidden="true"
                  className="bg-brand-600/40 absolute -top-40 -right-32 -z-10 size-[26rem] rounded-full blur-3xl"
                />
              ) : null}
              <span
                className={cn(
                  'text-label tracking-[0.14em] tabular-nums',
                  dark ? 'text-gold' : 'text-brand-600',
                )}
              >
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3
                className={cn(
                  'mt-3 text-[clamp(2rem,1.5rem+2vw,3.25rem)] leading-none font-bold tracking-[-0.03em]',
                  dark ? 'text-frost' : 'text-brand-900',
                )}
              >
                {label}
              </h3>
              <span
                aria-hidden="true"
                className={cn(
                  'my-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] block h-px w-full',
                  dark ? 'bg-white/15' : 'bg-line-strong',
                )}
              />
              <p
                className={cn(
                  'max-w-[38ch] text-[clamp(1.125rem,1rem+0.55vw,1.5rem)] leading-[1.55]',
                  dark ? 'text-frost/90' : 'text-ink-soft',
                )}
              >
                {text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </Band>
  );
}

/** Core values as separate numbered cards; on hover the border turns green. */
export function ValuesSection({ id, section }: Props<'values'>) {
  const { items } = section;
  return (
    <Band id={id} labelledBy={titleId(id)}>
      <div className="shell">
        <SectionHeader eyebrow={section.eyebrow} title={section.title} titleId={titleId(id)} />
        <ol className="grid gap-[clamp(1rem,0.6rem+1.4vw,1.5rem)] sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <li
              key={item.title}
              className="grid"
              data-reveal
              style={{ '--i': i % 3 } as CSSProperties}
            >
              <div className="group/value border-line rounded-card ease-gentle hover:border-brand-600 relative grid min-h-56 content-start gap-3 overflow-hidden border bg-white p-[clamp(1.5rem,1rem+2vw,2.5rem)] transition-[border-color] duration-500">
                <span className="text-brand-600 ease-gentle bg-brand-50 group-hover/value:bg-brand-600 grid size-11 place-items-center rounded-full font-semibold tabular-nums transition-[background-color,color] duration-500 group-hover/value:text-white">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="text-h3 group-hover/value:text-brand-600 mt-auto transition-colors duration-500">
                  {item.title}
                </h3>
                <p className="text-ink-muted">{item.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Band>
  );
}

/** Activity fields as an editorial index list; each row previews its photograph on hover. */
export function PillarListSection({
  id,
  section,
  items,
}: Props<'pillars'> & { items: PageProps<'home'>['pillars']['items'] }) {
  return (
    <Band id={id} labelledBy={titleId(id)}>
      <div className="shell">
        <SectionHeader eyebrow={section.eyebrow} title={section.title} titleId={titleId(id)} />
        <ol className="border-line border-t">
          {items.map((item, i) => {
            return (
              <li key={item.title} data-reveal style={{ '--i': i } as CSSProperties}>
                <Link
                  href={item.href ?? '/projects'}
                  className="group/row border-line relative grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b py-[clamp(1.25rem,1rem+1.2vw,2rem)] lg:grid-cols-[4rem_minmax(0,5fr)_minmax(0,4fr)_8rem_auto]"
                >
                  <span className="text-ink-muted font-semibold tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="ease-gentle group-hover/row:text-brand-600 group-focus-visible/row:text-brand-600 text-[clamp(1.5rem,1.1rem+1.8vw,2.5rem)] leading-[1.15] font-semibold tracking-[-0.02em] transition-[translate,color] duration-700 group-hover/row:translate-x-3 group-focus-visible/row:translate-x-3">
                    {item.title}
                  </span>
                  <span className="text-ink-muted col-start-2 col-end-[-1] lg:col-start-3 lg:col-end-4 lg:row-start-1">
                    {item.description}
                  </span>
                  {item.image ? (
                    <span
                      className="ease-gentle relative hidden aspect-4/3 w-32 overflow-hidden rounded-lg transition-[clip-path] duration-700 [clip-path:inset(0_100%_0_0_round_0.5rem)] group-hover/row:[clip-path:inset(0_0_0_0_round_0.5rem)] group-focus-visible/row:[clip-path:inset(0_0_0_0_round_0.5rem)] lg:col-start-4 lg:row-start-1 lg:block"
                      aria-hidden="true"
                    >
                      <Picture src={item.image} fill sizes="10rem" />
                    </span>
                  ) : null}
                  <ArrowUpRight
                    className="text-brand-600 ease-gentle col-start-3 row-start-1 transition-transform duration-500 group-hover/row:translate-x-1 group-hover/row:-translate-y-1 lg:col-start-5"
                    size={26}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </Band>
  );
}

/** Roadmap rendered with the shared scrollytelling timeline. */
export function TimelineSection({ id, section }: Props<'timeline'>) {
  return (
    <Band id={id} labelledBy={titleId(id)}>
      <div className="shell">
        <SectionHeader eyebrow={section.eyebrow} title={section.title} titleId={titleId(id)} />
        <JourneyTimeline steps={section.items} label={section.title} />
      </div>
    </Band>
  );
}

/** Organisation structure as a tiered cascade from advisory board to volunteers. */
export function OrganizationSection({ id, section }: Props<'organization'>) {
  const groups = section.items;
  return (
    <Band id={id} labelledBy={titleId(id)}>
      <div
        className={cn(
          'shell grid gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start',
          gap,
        )}
      >
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          titleId={titleId(id)}
          align="stack"
          lead={section.description}
        />
        <ol className="grid gap-2">
          {groups.map((group, i) => (
            /* Each tier widens as the structure reaches the wider community. */
            <li
              key={group}
              className="rounded-tile text-frost grid min-h-16 w-full grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3 bg-[color-mix(in_srgb,var(--color-brand-900)_calc(100%-var(--depth)*100%),var(--color-brand-600))] px-5 py-3 font-medium md:w-[calc(62%+var(--depth)*38%)] md:rounded-full"
              data-reveal
              style={{ '--i': i, '--depth': i / Math.max(groups.length - 1, 1) } as CSSProperties}
            >
              <span className="tabular-nums opacity-80">{String(i + 1).padStart(2, '0')}</span>
              <span>{group}</span>
            </li>
          ))}
        </ol>
      </div>
    </Band>
  );
}

/**
 * Goals: sticky heading beside a ruled list of large statements, each led by a short bar
 * that extends on hover. Editors write the goals as one description separated by `;`,
 * so each clause becomes its own line.
 */
export function GoalsSection({ id, section }: Props<'goals'>) {
  const goals = section.description
    .split(';')
    .map((goal) => goal.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((goal) => goal.charAt(0).toLocaleUpperCase('vi') + goal.slice(1));
  return (
    <Band id={id} labelledBy={titleId(id)}>
      <div
        className={cn(
          'shell grid gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-[clamp(3rem,6vw,7rem)]',
          gap,
        )}
      >
        <div className="grid content-start justify-items-start gap-4 lg:sticky lg:top-[calc(var(--header-offset)+1rem)] lg:self-start">
          {section.eyebrow ? <Kicker>{section.eyebrow}</Kicker> : null}
          <TextReveal id={titleId(id)} text={section.title} className="text-h2" />
        </div>
        <ul className="border-line border-b">
          {goals.map((goal, i) => (
            <li
              key={goal}
              className="group/goal border-line grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] border-t py-[clamp(1.5rem,1.1rem+1.6vw,2.5rem)]"
              data-reveal
              style={{ '--i': i } as CSSProperties}
            >
              <span
                aria-hidden="true"
                className="from-brand-600 to-brand-400 ease-gentle block h-[3px] w-12 origin-left -translate-y-[0.35em] scale-x-50 rounded-full bg-linear-to-r transition-transform duration-500 group-hover/goal:scale-x-100"
              />
              <p className="text-ink ease-gentle group-hover/goal:text-brand-800 text-[clamp(1.25rem,1.05rem+0.9vw,1.875rem)] leading-[1.35] font-medium tracking-[-0.015em] transition-[translate,color] duration-500 group-hover/goal:translate-x-1">
                {goal}.
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Band>
  );
}
