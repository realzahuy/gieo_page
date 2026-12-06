import type { CSSProperties } from 'react';
import type { PageProps } from '@/client/types/content';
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

/**
 * Opening band. Registration buttons are dropped while registration is closed and the
 * remaining slot falls back to the project catalogue, so no button leads to a dead end.
 */
export function HomeHero({ section }: { section: PageProps<'home'>['hero'] }) {
  const title = section.title;
  const lines = headlineLines(title);
  const actions = section.actions;
  if (actions.length < 2 && !actions.some((action) => action.href === '/projects'))
    actions.push({ label: 'Khám phá dự án', href: '/projects' });

  return (
    <section
      className="tone-dark bg-brand-900 text-frost relative isolate overflow-hidden pt-[calc(var(--header-offset)+clamp(1.5rem,0.75rem+3vw,4rem))] pb-[clamp(2rem,1.25rem+3vw,4rem)]"
      aria-labelledby="hero-title"
    >
      {/* Photography: slow settle on load, gentle parallax while scrolling away. */}
      {section.image ? (
        <div className="scroll-parallax absolute inset-0 -z-20" aria-hidden="true">
          <Picture
            src={section.image}
            alt=""
            priority
            sizes="100vw"
            fill
            className="bg-brand-900"
            imageClassName="motion-safe:animate-[settle_2.4s_var(--ease-gentle)_both]"
          />
        </div>
      ) : null}
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(0_51_43/0.7)_0%,rgb(0_51_43/0.15)_30%,rgb(0_51_43/0.45)_55%,rgb(0_32_27/0.96)_100%),linear-gradient(90deg,rgb(0_51_43/0.7)_0%,transparent_70%)]"
        aria-hidden="true"
      />
      <div className="shell relative grid gap-[clamp(1.25rem,0.8rem+1.6vw,2.25rem)]">
        <h1
          id="hero-title"
          className="grid text-[clamp(2.5rem,1rem+5.2vw,6rem)] leading-[1.12] font-extrabold tracking-[-0.035em]"
          aria-label={title}
        >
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
          {section.description ? (
            <p
              className="text-lead text-frost/80 max-w-[54ch]"
              data-animate
              style={{ '--i': 5 } as CSSProperties}
            >
              {section.description}
            </p>
          ) : null}
          <div
            className="flex flex-wrap gap-3 lg:justify-end"
            data-animate
            style={{ '--i': 6 } as CSSProperties}
          >
            {actions.slice(0, 2).map((action, index) => (
              <LinkButton
                key={action.href}
                href={action.href}
                variant={index === 0 ? 'gold' : 'outline-light'}
                size="lg"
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
