import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@gieo/ui';
import type { Section } from '@/client/types/content';
import { fieldFromHref } from '@/client/content/fields';
import { RichText } from '@/client/components/content/rich-text';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { DrumPattern } from '@/client/components/media/drum-pattern';
import { Picture } from '@/client/components/media/picture';
import { TextReveal } from '@/client/components/motion/text-reveal';
import { Eyebrow } from '@/client/components/ui/eyebrow';
import { JourneyTimeline } from '../shared/journey-timeline';

type Props = { section: Section; index: number };
const titleId = (section: Section) => `${section.key}-title`;
const gap = 'gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)]';

/** Founding story: sticky heading beside long-form paragraphs, closing on a wide photograph. */
export function StorySection({ section, index }: Props) {
  return (
    <Band tone="paper" id={section.key} labelledBy={titleId(section)}>
      <div
        className={cn(
          'shell grid gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-[clamp(3rem,6vw,7rem)]',
          gap,
        )}
      >
        <div className="lg:sticky lg:top-[calc(var(--header-offset)+1rem)] lg:self-start">
          <SectionHeader
            index={index}
            eyebrow={section.eyebrow}
            title={section.title ?? ''}
            titleId={titleId(section)}
            align="stack"
          />
        </div>
        <div className="pt-2" data-reveal>
          <RichText content={(section.content.paragraphs ?? []).join('\n\n')} />
        </div>
      </div>
      <div className="shell mt-[clamp(2.5rem,2rem+3vw,4.5rem)]">
        <Picture
          src={section.mediaUrl}
          fallback="bat-trang"
          reveal
          sizes="(min-width: 90rem) 88rem, 100vw"
          className="rounded-panel aspect-4/3 md:aspect-21/9"
        />
      </div>
    </Band>
  );
}

/** Vision & mission as two contrasting editorial panels. */
export function VisionSection({ section, index }: Props) {
  const panels = [
    { label: 'Tầm nhìn', text: section.content.vision, dark: false },
    { label: 'Sứ mệnh', text: section.content.mission, dark: true },
  ];
  return (
    <Band tone="white" id={section.key} labelledBy={titleId(section)}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={titleId(section)}
        />
        <div className={cn('grid gap-y-4 min-[56rem]:grid-cols-2', gap)}>
          {panels.map((panel, i) => (
            <article
              key={panel.label}
              className={cn(
                'rounded-panel relative isolate grid min-h-80 content-start gap-5 overflow-hidden p-[clamp(1.75rem,1rem+3vw,3.5rem)]',
                panel.dark ? 'tone-dark bg-brand-800 text-frost min-[56rem]:mt-16' : 'bg-brand-50',
              )}
              data-reveal
              style={{ '--i': i } as CSSProperties}
            >
              <DrumPattern
                className={cn(
                  'absolute -right-24 -bottom-24 -z-10 w-72',
                  panel.dark ? 'text-gold/20' : 'text-brand-600/10',
                )}
              />
              <h3 className="text-label text-brand-800 on-dark:text-gold uppercase">
                {panel.label}
              </h3>
              <p className="text-[clamp(1.25rem,1.05rem+0.9vw,1.875rem)] leading-[1.4] font-medium tracking-[-0.01em]">
                {panel.text}
              </p>
            </article>
          ))}
        </div>
      </div>
    </Band>
  );
}

/** Core values as a numbered grid; a deep green fill rises slowly on hover. */
export function ValuesSection({ section, index }: Props) {
  const items: Array<{ title: string; description: string }> = section.content.items ?? [];
  return (
    <Band tone="paper" id={section.key} labelledBy={titleId(section)}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={titleId(section)}
        />
        <ol className="border-line grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] border-t border-l bg-white">
          {items.map((item, i) => (
            <li
              key={item.title}
              className="group/value border-line ease-gentle hover:text-frost relative grid min-h-56 content-start gap-3 border-r border-b bg-[linear-gradient(var(--color-brand-800),var(--color-brand-800))] bg-size-[100%_0%] bg-bottom bg-no-repeat p-[clamp(1.5rem,1rem+2vw,2.5rem)] transition-[background-size,color] duration-700 hover:bg-size-[100%_100%]"
              data-reveal
              style={{ '--i': i % 3 } as CSSProperties}
            >
              <span className="text-brand-600 group-hover/value:text-gold font-semibold tabular-nums transition-colors duration-700">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="text-h3 mt-auto">{item.title}</h3>
              <p className="text-ink-muted group-hover/value:text-frost/75 transition-colors duration-700">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </Band>
  );
}

/** Activity fields as an editorial index list; each row previews its photograph on hover. */
export function PillarListSection({ section, index }: Props) {
  const items: Array<{ title: string; description: string; href?: string }> =
    section.content.items ?? [];
  return (
    <Band tone="white" id={section.key} labelledBy={titleId(section)}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={titleId(section)}
        />
        <ol className="border-line border-t">
          {items.map((item, i) => {
            const field = fieldFromHref(item.href);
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
                  {field ? (
                    <span
                      className="ease-gentle relative hidden aspect-4/3 w-32 overflow-hidden rounded-lg transition-[clip-path] duration-700 [clip-path:inset(0_100%_0_0_round_0.5rem)] group-hover/row:[clip-path:inset(0_0_0_0_round_0.5rem)] group-focus-visible/row:[clip-path:inset(0_0_0_0_round_0.5rem)] lg:col-start-4 lg:row-start-1 lg:block"
                      aria-hidden="true"
                    >
                      <Picture fallback={field.image} caption="none" fill sizes="10rem" />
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

/** Roadmap rendered with the shared scrollytelling timeline on a deep band. */
export function TimelineSection({ section, index }: Props) {
  return (
    <Band tone="deep" id={section.key} labelledBy={titleId(section)}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={titleId(section)}
        />
        <JourneyTimeline steps={section.content.items ?? []} label={section.title ?? 'Lộ trình'} />
      </div>
    </Band>
  );
}

/** Organisation structure as a tiered cascade from advisory board to volunteers. */
export function OrganizationSection({ section, index }: Props) {
  const groups: string[] = section.content.groups ?? [];
  return (
    <Band tone="paper" id={section.key} labelledBy={titleId(section)}>
      <div
        className={cn(
          'shell grid gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start',
          gap,
        )}
      >
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={titleId(section)}
          align="stack"
          lead={section.content.note}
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

/** Goals statement as a large typographic pull quote. */
export function GoalsSection({ section }: Props) {
  return (
    <Band tone="white" id={section.key} labelledBy={titleId(section)}>
      <div className="shell grid max-w-5xl justify-items-start gap-5">
        <Eyebrow reveal="fade">{section.eyebrow}</Eyebrow>
        <TextReveal id={titleId(section)} text={section.title ?? ''} className="text-h3" />
        <p
          className="text-[clamp(1.375rem,1.1rem+1.4vw,2.25rem)] leading-[1.35] font-medium tracking-[-0.015em]"
          data-reveal
        >
          {section.content.body}
        </p>
      </div>
    </Band>
  );
}

/** Legal document body. Pending documents show the review note instead of placeholder text. */
export function LegalSection({ section }: Props) {
  const body: string = section.content.body ?? '';
  return (
    <Band tone="white" id={section.key}>
      <div className="shell-narrow py-2">
        {body ? (
          <RichText content={body} dropCap={false} />
        ) : (
          <p className="border-gold bg-brand-50 text-ink-soft rounded-lg border-l-3 px-8 py-6">
            {section.content.reviewNote ?? 'Nội dung đang được phê duyệt.'}
          </p>
        )}
      </div>
    </Band>
  );
}
