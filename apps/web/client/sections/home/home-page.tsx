import { Fragment, type ReactNode } from 'react';
import type { HomeData, PageProps } from '@/client/types/content';
import { HomeEvents } from './events';
import { HomeHero } from './hero';
import { HomeImpact } from './impact';
import { HomeIntro } from './intro';
import { HomeNews } from './news';
import { HomePartners } from './partners';
import { HomePeople } from './people';
import { HomePillars } from './pillars';
import { HomeProjects } from './projects';

type Key = Exclude<keyof PageProps<'home'>, 'seo' | 'hero'>;

/** Order of the homepage sections after the hero. Copy comes from the `home` page props. */
const order: Key[] = [
  'intro',
  'pillars',
  'stats',
  'projects',
  'events',
  'members',
  'news',
  'partners',
];

export function HomePage({ data }: { data: HomeData }) {
  const { props } = data.page;
  const visible = order.filter((key) => !props[key].hidden);

  const render = (key: Key): ReactNode => {
    switch (key) {
      case 'intro':
        return <HomeIntro id={key} section={props.intro} />;
      case 'pillars':
        return <HomePillars id={key} section={props.pillars} />;
      case 'stats':
        return <HomeImpact id={key} section={props.stats} stats={data.stats} />;
      case 'projects':
        return <HomeProjects id={key} section={props.projects} items={data.projects} />;
      case 'events':
        return <HomeEvents id={key} section={props.events} items={data.events} />;
      case 'members':
        return <HomePeople id={key} section={props.members} items={data.members} />;
      case 'news':
        return <HomeNews id={key} section={props.news} items={data.posts} />;
      case 'partners':
        return <HomePartners id={key} section={props.partners} items={data.partners} />;
    }
  };

  return (
    <main id="main-content">
      <HomeHero section={props.hero} />
      {visible.map((key) => (
        <Fragment key={key}>{render(key)}</Fragment>
      ))}
    </main>
  );
}
