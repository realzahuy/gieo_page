import type { CSSProperties } from 'react';
import type { Section } from '@/client/types/content';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { DrumPattern } from '@/client/components/media/drum-pattern';
import { Picture } from '@/client/components/media/picture';
import { LinkButton } from '@/client/components/ui/button';

/** "GIEO là gì" — editorial split with a layered photo collage. */
export function HomeIntro({ section, index }: { section: Section; index: number }) {
  const paragraphs: string[] = section.content.paragraphs ?? [];
  const [lead, ...rest] = paragraphs;
  return (
    <Band tone="paper" id={section.key} labelledBy={`${section.key}-title`}>
      <div className="shell grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-8 lg:grid-cols-12 lg:gap-y-[clamp(1.5rem,2.5vw,2.5rem)]">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={`${section.key}-title`}
          align="stack"
          flush
          className="lg:col-span-9"
        />

        <div className="relative pr-[18%] pb-[14%] lg:col-span-5 lg:col-start-1" aria-hidden="true">
          <Picture
            src={section.mediaUrl}
            fallback="dong-son"
            reveal
            sizes="(min-width: 64rem) 34vw, 80vw"
            className="aspect-4/5 rounded-[2rem_2rem_2rem_0.5rem]"
          />
          <div className="view-float rounded-card border-canvas absolute right-0 bottom-0 w-[46%] overflow-hidden border-8">
            <Picture
              fallback="bat-trang"
              reveal
              caption="none"
              sizes="(min-width: 64rem) 18vw, 45vw"
              ratio="1"
            />
          </div>
          <div className="bg-brand-800 text-frost absolute top-[8%] right-[4%] grid aspect-square w-[clamp(7.5rem,6rem+4vw,9.5rem)] place-items-center rounded-full text-center">
            <DrumPattern className="text-gold/30 absolute inset-[6%] w-[88%]" />
            <span className="relative grid max-w-[70%] text-[0.6875rem] leading-snug">
              <strong className="text-gold text-[1.75rem] leading-tight font-bold">2027</strong>
              Di sản · Con người · Tương lai
            </span>
          </div>
        </div>

        <div className="grid justify-items-start gap-5 lg:col-span-6 lg:col-start-7 lg:self-center">
          {lead ? (
            <p
              className="text-[clamp(1.375rem,1.1rem+1.1vw,2rem)] leading-[1.4] font-medium tracking-[-0.01em]"
              data-reveal
            >
              {lead}
            </p>
          ) : null}
          {rest.map((paragraph, i) => (
            <p
              key={paragraph}
              className="text-lead text-ink-soft max-w-[52ch]"
              data-reveal
              style={{ '--i': i + 1 } as CSSProperties}
            >
              {paragraph}
            </p>
          ))}
          {section.ctaHref && section.ctaLabel ? (
            <div data-reveal style={{ '--i': rest.length + 1 } as CSSProperties}>
              <LinkButton href={section.ctaHref} variant="secondary">
                {section.ctaLabel}
              </LinkButton>
            </div>
          ) : null}
        </div>
      </div>
    </Band>
  );
}
