import { Fragment, type ReactNode } from 'react';
import type { CmsPage, PageProps } from '@/client/types/content';
import { PageIntro } from '@/client/components/layout/page-intro';
import { sentenceCase } from '@/client/lib/text';
import { ClosingCta } from '../shared/closing-cta';
import {
  GoalsSection,
  OrganizationSection,
  PillarListSection,
  StorySection,
  TimelineSection,
  ValuesSection,
  VisionSection,
} from './cms-sections';

type AboutKey = Exclude<keyof PageProps<'about'>, 'seo' | 'hero' | 'cta'>;

/** Order of the About sections between the intro band and the closing invitation. */
const aboutOrder: AboutKey[] = [
  'story',
  'vision',
  'values',
  'pillars',
  'timeline',
  'organization',
  'goals',
];

/**
 * About page. Copy comes from the `about` page props; the pillar list is shared with the
 * homepage (`home.pillars.items`).
 */
export function AboutView({
  page,
  pillars,
}: {
  page: CmsPage<'about'>;
  pillars: PageProps<'home'>['pillars']['items'];
}) {
  const { props } = page;
  const visible = aboutOrder.filter((key) => !props[key].hidden);

  const render = (key: AboutKey): ReactNode => {
    switch (key) {
      case 'story':
        return <StorySection id={key} section={props.story} />;
      case 'vision':
        return <VisionSection id={key} section={props.vision} />;
      case 'values':
        return <ValuesSection id={key} section={props.values} />;
      case 'pillars':
        return <PillarListSection id={key} section={props.pillars} items={pillars} />;
      case 'timeline':
        return <TimelineSection id={key} section={props.timeline} />;
      case 'organization':
        return <OrganizationSection id={key} section={props.organization} />;
      case 'goals':
        return <GoalsSection id={key} section={props.goals} />;
    }
  };

  return (
    <main id="main-content">
      <PageHero hero={props.hero} />
      {visible.map((key) => (
        <Fragment key={key}>{render(key)}</Fragment>
      ))}
      {props.cta.hidden ? null : <ClosingCta id="cta" section={props.cta} />}
    </main>
  );
}

/** Opening band of an inner page from its `hero` props. */
export function PageHero({ hero }: { hero: PageProps<'about'>['hero'] }) {
  return (
    <PageIntro
      eyebrow={hero.eyebrow}
      title={hero.title}
      lead={hero.description}
      breadcrumb={[{ label: hero.eyebrow ? sentenceCase(hero.eyebrow) : hero.title }]}
    />
  );
}
