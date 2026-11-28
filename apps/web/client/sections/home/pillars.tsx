import type { Section } from '@/client/types/content';
import { fieldFromHref, fields } from '@/client/content/fields';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { PillarAccordion } from './pillar-accordion';

type Pillar = { title: string; description: string; href?: string };

/** Five pillars as an expanding gallery on the deep green band. */
export function HomePillars({ section, index }: { section: Section; index: number }) {
  const items: Pillar[] = section.content.items ?? [];
  return (
    <Band
      tone="deep"
      id={section.key}
      labelledBy={`${section.key}-title`}
      className="overflow-hidden"
    >
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={`${section.key}-title`}
          lead="Mỗi trụ cột là một lối vào hành trình: chọn lĩnh vực để khám phá các dự án đang được gieo."
        />
        <PillarAccordion
          items={items.map((item, i) => ({
            title: item.title,
            description: item.description,
            href: item.href,
            image: (fieldFromHref(item.href) ?? fields[i % fields.length]!).image,
          }))}
        />
      </div>
    </Band>
  );
}
