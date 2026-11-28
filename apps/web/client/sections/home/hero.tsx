import type { CSSProperties } from 'react';
import type { Section } from '@/client/types/content';
import { DrumPattern } from '@/client/components/media/drum-pattern';
import { Picture } from '@/client/components/media/picture';
import { LinkButton } from '@/client/components/ui/button';
import { sentenceCase } from '@/client/lib/text';

/** "GIEO GIÁ TRỊ – NỐI DI SẢN" → ["Gieo giá trị", "Nối di sản"]: one line per phrase. */
function headlineLines(title: string) {
  return title
    .split(/\s*[–—-]\s*/)
    .filter(Boolean)
    .map(sentenceCase);
}

export function HomeHero({
  section,
  registrationOpen,
}: {
  section: Section;
  registrationOpen: boolean;
}) {
  const content = section.content as {
    body?: string | undefined;
    primaryLabel?: string | undefined;
    primaryHref?: string | undefined;
    secondaryLabel?: string | undefined;
    secondaryHref?: string | undefined;
  };
  const title = section.title ?? 'GIEO';
  const lines = headlineLines(title);
  const canJoin = registrationOpen && content.primaryHref && content.primaryLabel;
  const primary = canJoin
    ? { href: content.primaryHref!, label: content.primaryLabel! }
    : {
        href: content.secondaryHref ?? '/about',
        label: content.secondaryLabel ?? 'Khám phá hành trình',
      };
  const secondary = canJoin
    ? {
        href: content.secondaryHref ?? '/about',
        label: content.secondaryLabel ?? 'Khám phá hành trình',
      }
    : { href: '/projects', label: 'Khám phá dự án' };

  return (
    <section
      className="tone-dark bg-brand-900 text-frost relative isolate flex min-h-[clamp(38rem,100svh,64rem)] items-end overflow-hidden pt-[calc(var(--header-offset)+2rem)] pb-[clamp(1.5rem,1rem+2vw,2.5rem)]"
      aria-labelledby="hero-title"
    >
      {/* Photography: slow settle on load, gentle parallax while scrolling away. */}
      <div className="scroll-parallax absolute inset-0 -z-20" aria-hidden="true">
        <Picture
          src={section.mediaUrl}
          fallback="hoi-an"
          alt=""
          caption="none"
          priority
          sizes="100vw"
          fill
          className="bg-brand-900"
          imageClassName="motion-safe:animate-[settle_2.4s_var(--ease-gentle)_both]"
        />
      </div>
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(0_51_43/0.7)_0%,rgb(0_51_43/0.15)_30%,rgb(0_51_43/0.45)_55%,rgb(0_32_27/0.96)_100%),linear-gradient(90deg,rgb(0_51_43/0.7)_0%,transparent_70%)]"
        aria-hidden="true"
      />
      <DrumPattern className="text-gold/25 pointer-events-none absolute right-[clamp(-18rem,-10vw,-6rem)] bottom-[clamp(-18rem,-14vw,-8rem)] -z-10 w-[clamp(26rem,52vw,52rem)]" />

      <div className="shell relative grid gap-[clamp(1.5rem,1rem+2vw,2.75rem)]">
        <p
          className="text-label text-frost flex flex-wrap items-center gap-3 uppercase"
          data-animate="fade"
        >
          <span className="border-gold/60 text-gold rounded-full border px-3 py-1">
            GIEO · 2027
          </span>
          {section.eyebrow}
        </p>

        <h1 id="hero-title" className="text-display grid" aria-label={title}>
          {lines.map((line, index) => (
            <span
              key={line}
              className="-my-[0.2em] block overflow-hidden py-[0.2em]"
              aria-hidden="true"
            >
              <span
                className="inline-block motion-safe:animate-[line-rise_1.2s_var(--ease-gentle)_both]"
                style={{ animationDelay: `${180 + index * 120}ms` }}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        <div className="grid items-end gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-5 lg:grid-cols-2">
          {content.body ? (
            <p
              className="text-lead text-frost/80 max-w-[54ch]"
              data-animate
              style={{ '--i': 5 } as CSSProperties}
            >
              {content.body}
            </p>
          ) : null}
          <div
            className="flex flex-wrap gap-3 lg:justify-end"
            data-animate
            style={{ '--i': 6 } as CSSProperties}
          >
            <LinkButton href={primary.href} variant="gold" size="lg">
              {primary.label}
            </LinkButton>
            <LinkButton href={secondary.href} variant="outline-light" size="lg">
              {secondary.label}
            </LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}
