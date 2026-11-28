import { Fragment, type ReactNode } from 'react';
import type { CmsPage, Section } from '@/client/types/content';
import { PageIntro } from '@/client/components/layout/page-intro';
import { sentenceCase } from '@/client/lib/text';
import { ClosingCta } from '../shared/closing-cta';
import {
  GoalsSection,
  LegalSection,
  OrganizationSection,
  PillarListSection,
  StorySection,
  TimelineSection,
  ValuesSection,
  VisionSection,
} from './cms-sections';

type Render = (section: Section, index: number) => ReactNode;

const renderers: Record<string, Render> = {
  story: (section, index) => <StorySection section={section} index={index} />,
  vision: (section, index) => <VisionSection section={section} index={index} />,
  values: (section, index) => <ValuesSection section={section} index={index} />,
  pillars: (section, index) => <PillarListSection section={section} index={index} />,
  timeline: (section, index) => <TimelineSection section={section} index={index} />,
  organization: (section, index) => <OrganizationSection section={section} index={index} />,
  goals: (section, index) => <GoalsSection section={section} index={index} />,
  legal: (section, index) => <LegalSection section={section} index={index} />,
};

/**
 * Generic renderer for CMS-composed pages (About, legal documents). The opening band comes
 * from the `page-hero` section when present, otherwise from the page title/description.
 */
export function CmsPageView({
  page,
  registrationOpen,
}: {
  page: CmsPage;
  registrationOpen: boolean;
}) {
  const hero = page.sections.find((section) => section.type === 'page-hero');
  const isLegal = page.sections.every((section) => section.type === 'legal');
  const numbered = page.sections.filter((section) => renderers[section.type]);

  return (
    <main id="main-content">
      <PageIntro
        eyebrow={hero?.eyebrow ?? (isLegal ? 'Văn bản chính thức' : null)}
        title={hero?.title ?? page.title}
        lead={hero?.content.body ?? page.description}
        breadcrumb={[{ label: hero?.eyebrow ? sentenceCase(hero.eyebrow) : page.title }]}
      />
      {page.sections.map((section) => {
        if (section.type === 'page-hero') return null;
        if (section.type === 'cta')
          return (
            <ClosingCta key={section.id} section={section} registrationOpen={registrationOpen} />
          );
        const render = renderers[section.type];
        if (!render) return null;
        return (
          <Fragment key={section.id}>{render(section, numbered.indexOf(section) + 1)}</Fragment>
        );
      })}
    </main>
  );
}
