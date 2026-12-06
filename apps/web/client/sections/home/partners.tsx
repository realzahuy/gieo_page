import Image from 'next/image';
import { shouldUseOriginalImage } from '@/lib/media-url';
import type { CSSProperties } from 'react';
import type { PageProps, Partner } from '@/client/types/content';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';

/** Confirmed partners only — logos shown on equal plates, never invented. */
export function HomePartners({
  id,
  section,
  items,
}: {
  id: string;
  section: PageProps<'home'>['partners'];
  items: Partner[];
}) {
  return (
    <Band spacing="tight" id={id} labelledBy={`${id}-title`}>
      <div className="shell">
        <SectionHeader eyebrow={section.eyebrow} title={section.title} titleId={`${id}-title`} />
        {items.length ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3">
            {items.map((partner, i) => (
              <li
                key={partner.id}
                className="rounded-tile border-line grid min-h-32 place-items-center border bg-white p-5"
                data-reveal
                style={{ '--i': i % 6 } as CSSProperties}
              >
                {partner.logoUrl ? (
                  <Image
                    src={partner.logoUrl}
                    alt={partner.name}
                    width={200}
                    height={80}
                    className="h-auto max-h-20 w-full max-w-44 object-contain"
                    unoptimized={shouldUseOriginalImage(partner.logoUrl)}
                  />
                ) : (
                  <span className="text-center font-semibold">{partner.name}</span>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Band>
  );
}
