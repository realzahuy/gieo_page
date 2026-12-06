import type { CSSProperties } from 'react';
import { cn } from '@gieo/ui';
import type { PageProps } from '@/client/types/content';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { Picture } from '@/client/components/media/picture';
import { ArrowLink } from '@/client/components/ui/button';

/** "GIEO là gì" with an optional CMS photograph. */
export function HomeIntro({ id, section }: { id: string; section: PageProps<'home'>['intro'] }) {
  const [lead, ...rest] = section.paragraphs;
  return (
    <Band id={id} labelledBy={`${id}-title`}>
      <div className="shell grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-8 lg:grid-cols-12 lg:gap-y-[clamp(1.5rem,2.5vw,2.5rem)]">
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          titleId={`${id}-title`}
          align="stack"
          flush
          className="lg:col-span-9"
        />

        {section.image ? (
          <div className="lg:col-span-5 lg:col-start-1" aria-hidden="true">
            <Picture
              src={section.image}
              reveal
              sizes="(min-width: 64rem) 34vw, 100vw"
              className="aspect-4/5 rounded-[2rem_2rem_2rem_0.5rem]"
            />
          </div>
        ) : null}

        <div
          className={cn(
            'grid justify-items-start gap-5 lg:self-center',
            section.image ? 'lg:col-span-6 lg:col-start-7' : 'lg:col-span-9',
          )}
        >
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
          {section.link ? (
            <div data-reveal style={{ '--i': rest.length + 1 } as CSSProperties}>
              <ArrowLink
                href={section.link.href}
                className="[&:focus-visible>span]:decoration-current"
              >
                {section.link.label}
              </ArrowLink>
            </div>
          ) : null}
        </div>
      </div>
    </Band>
  );
}
