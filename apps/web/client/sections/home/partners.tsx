import Image from 'next/image';
import type { CSSProperties } from 'react';
import type { Partner, Section } from '@/client/types/content';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';

/** Confirmed partners only — logos shown on equal plates, never invented. */
export function HomePartners({
  section,
  index,
  items,
}: {
  section: Section;
  index: number;
  items: Partner[];
}) {
  return (
    <Band tone="white" spacing="tight" id={section.key} labelledBy={`${section.key}-title`}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={`${section.key}-title`}
          lead={items.length ? undefined : section.content.emptyMessage}
        />
        {items.length ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-3">
            {items.map((partner, i) => {
              const logo = partner.logoUrl ? (
                <Image
                  src={partner.logoUrl}
                  alt={partner.name}
                  width={200}
                  height={80}
                  className="h-auto max-h-14 w-full max-w-36 object-contain opacity-80 grayscale transition-[filter,opacity] duration-500 group-hover/partner:opacity-100 group-hover/partner:grayscale-0"
                  unoptimized={!partner.logoUrl.startsWith('/')}
                />
              ) : (
                <span className="text-center font-semibold">{partner.name}</span>
              );
              return (
                <li
                  key={partner.id}
                  className="group/partner rounded-tile border-line bg-canvas hover:border-brand-600 grid min-h-28 place-items-center border p-6 transition-colors duration-500 hover:bg-white"
                  data-reveal
                  style={{ '--i': i % 6 } as CSSProperties}
                >
                  {partner.websiteUrl ? (
                    <a
                      href={partner.websiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={partner.logoUrl ? undefined : partner.name}
                      className="grid place-items-center"
                    >
                      {logo}
                    </a>
                  ) : (
                    logo
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </Band>
  );
}
