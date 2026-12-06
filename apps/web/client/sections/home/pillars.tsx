import type { PageProps } from '@/client/types/content';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { PillarAccordion } from './pillar-accordion';

/** Five pillars as an expanding gallery on the deep green band. */
export function HomePillars({
  id,
  section,
}: {
  id: string;
  section: PageProps<'home'>['pillars'];
}) {
  return (
    <Band tone="dark" id={id} labelledBy={`${id}-title`} className="overflow-hidden">
      <div className="shell">
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          titleId={`${id}-title`}
          lead={section.description}
        />
        <PillarAccordion
          items={section.items.map((item) => ({
            title: item.title,
            description: item.description,
            href: item.href,
            src: item.image,
          }))}
        />
      </div>
    </Band>
  );
}
