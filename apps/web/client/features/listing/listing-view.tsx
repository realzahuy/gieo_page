import { Children, type ReactNode } from 'react';
import type { CmsPage, Paginated } from '@/client/types/content';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section } from '@/client/components/layout/section';
import { FilterBar, type FilterGroup } from '@/client/components/navigation/filter-bar';
import { Pagination } from '@/client/components/navigation/pagination';
import { ArrowLink } from '@/client/components/ui/button';
import { PageHero } from '@/client/sections/page/cms-page';
import { ClosingCta } from '@/client/sections/shared/closing-cta';

const layouts = {
  grid: 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-12 [&>[data-variant=lead]]:col-span-full lg:[&>[data-variant=lead]]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:[&>[data-variant=lead]]:items-center lg:[&>[data-variant=lead]]:gap-x-[clamp(2rem,4vw,4rem)]',
  list: 'grid gap-4 xl:grid-cols-2',
  people:
    'grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10',
  /** The child lays itself out (e.g. the members pyramid). */
  custom: 'mt-[clamp(1.5rem,1rem+2vw,3rem)]',
};

/**
 * Shared template for collection pages. The page props supply the intro band, the empty
 * message and (members) the closing CTA; the caller supplies filters and items.
 */
export function ListingView({
  page,
  basePath,
  params,
  pagination,
  search,
  groups,
  layout = 'grid',
  emptyTitle,
  feature,
  children,
}: {
  /** Highlighted item shown above the filters (e.g. the featured news story). */
  feature?: ReactNode | undefined;
  page: CmsPage<'projects' | 'events' | 'news' | 'members'>;
  basePath: string;
  params: URLSearchParams;
  pagination: Paginated<unknown>['pagination'];
  search?: { placeholder: string } | undefined;
  groups: FilterGroup[];
  layout?: keyof typeof layouts | undefined;
  emptyTitle: string;
  children: ReactNode;
}) {
  const { hero } = page.props;
  const cta = 'cta' in page.props ? page.props.cta : undefined;
  const hasItems = pagination.total > 0;
  const filtered = [...params.keys()].some((key) => key !== 'page');

  return (
    <main id="main-content">
      <PageHero hero={hero} />
      <Section spacing="tight" id="listing">
        <div className="shell">
          {feature ? (
            <div className="mb-[clamp(2rem,1.5rem+2vw,3.5rem)] grid lg:[&>[data-variant=lead]]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:[&>[data-variant=lead]]:items-center lg:[&>[data-variant=lead]]:gap-x-[clamp(2rem,4vw,4rem)]">
              {feature}
            </div>
          ) : null}
          <FilterBar
            basePath={basePath}
            params={params}
            total={pagination.total}
            search={search}
            groups={groups}
          />
          {hasItems ? (
            Children.count(children) > 0 ? (
              <div className={layouts[layout]}>{children}</div>
            ) : null
          ) : (
            <EmptyState
              title={filtered ? 'Không có kết quả phù hợp.' : emptyTitle}
              action={filtered ? <ArrowLink href={basePath}>Xem tất cả</ArrowLink> : null}
            />
          )}
          <Pagination pagination={pagination} params={params} />
        </div>
      </Section>
      {cta && !cta.hidden ? <ClosingCta id="cta" section={cta} /> : null}
    </main>
  );
}
