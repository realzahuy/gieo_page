import { Fragment, type ReactNode } from 'react';
import type { HomeData, Section } from '@/client/types/content';
import { ClosingCta } from '../shared/closing-cta';
import type { JourneyStep } from '../shared/journey-timeline';
import { HomeEvents } from './events';
import { HomeHero } from './hero';
import { HomeImpact } from './impact';
import { HomeIntro } from './intro';
import { HomePartners } from './partners';
import { HomePeople } from './people';
import { HomePillars } from './pillars';
import { HomeProjects } from './projects';
import { HomeStories } from './stories';

type Context = { data: HomeData; index: number; journey: JourneyStep[]; registrationOpen: boolean };

/**
 * Homepage composition. Order, visibility and copy come from the CMS (`/public/home`);
 * each CMS section type maps to one purpose-built section component.
 */
const renderers: Record<string, (section: Section, context: Context) => ReactNode> = {
  hero: (section, { registrationOpen }) => (
    <HomeHero section={section} registrationOpen={registrationOpen} />
  ),
  intro: (section, { index }) => <HomeIntro section={section} index={index} />,
  pillars: (section, { index }) => <HomePillars section={section} index={index} />,
  stats: (section, { index, data, journey }) => (
    <HomeImpact section={section} index={index} stats={data.stats} journey={journey} />
  ),
  projects: (section, { index, data }) => (
    <HomeProjects section={section} index={index} items={data.projects} />
  ),
  events: (section, { index, data }) => (
    <HomeEvents section={section} index={index} items={data.events} />
  ),
  members: (section, { index, data }) => (
    <HomePeople section={section} index={index} items={data.members} />
  ),
  posts: (section, { index, data }) => (
    <HomeStories section={section} index={index} items={data.posts} />
  ),
  partners: (section, { index, data }) => (
    <HomePartners section={section} index={index} items={data.partners} />
  ),
  cta: (section, { registrationOpen }) => (
    <ClosingCta
      section={section}
      registrationOpen={registrationOpen}
      fallbackActions={[
        { label: 'Khám phá dự án', href: '/projects' },
        { label: 'Kết nối với GIEO', href: '/contact' },
      ]}
    />
  ),
};

export function HomePage({
  data,
  journey,
  registrationOpen,
}: {
  data: HomeData;
  journey: JourneyStep[];
  registrationOpen: boolean;
}) {
  // Editorial section numbers "(01)…" skip the hero and closing CTA.
  const numbered = data.page.sections.filter(
    (section) => renderers[section.type] && section.type !== 'hero' && section.type !== 'cta',
  );
  return (
    <main id="main-content">
      {data.page.sections.map((section) => {
        const render = renderers[section.type];
        if (!render) return null;
        const index = numbered.indexOf(section) + 1;
        return (
          <Fragment key={section.id}>
            {render(section, { data, index, journey, registrationOpen })}
          </Fragment>
        );
      })}
    </main>
  );
}
