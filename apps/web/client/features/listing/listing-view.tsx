import type { ReactNode } from 'react';
import type { CmsPage, Paginated } from '@/client/types/content';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Section } from '@/client/components/layout/section';
import { FilterBar, type FilterGroup } from '@/client/components/navigation/filter-bar';
import { Pagination } from '@/client/components/navigation/pagination';
import { LinkButton } from '@/client/components/ui/button';
import { sentenceCase } from '@/client/lib/text';
import { ClosingCta } from '@/client/sections/shared/closing-cta';

const layouts = {
  grid: 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-12 [&>[data-variant=lead]]:col-span-full lg:[&>[data-variant=lead]]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:[&>[data-variant=lead]]:items-center lg:[&>[data-variant=lead]]:gap-x-[clamp(2rem,4vw,4rem)]',
  list: 'grid gap-4 xl:grid-cols-2',
  people:
    'grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10',
};

/**
 * Shared template for collection pages. The CMS page supplies the intro copy, listing
 * heading, empty message and optional closing CTA; the caller supplies filters and items.
 */
export function ListingView({
  page,
  basePath,
  params,
  pagination,
  search,
  groups,
  layout = 'grid',
  registrationOpen,
  emptyTitle,
  children,
}: {
  page: CmsPage;
  basePath: string;
  params: URLSearchParams;
  pagination: Paginated<unknown>['pagination'];
  search?: { placeholder: string } | undefined;
  groups: FilterGroup[];
  layout?: 'grid' | 'list' | 'people' | undefined;
  registrationOpen: boolean;
  emptyTitle: string;
  children: ReactNode;
}) {
  const hero = page.sections.find((section) => section.type === 'page-hero');
  const listing = page.sections.find((section) => section.type.endsWith('-list'));
  const cta = page.sections.find((section) => section.type === 'cta');
  const hasItems = pagination.total > 0;
  const filtered = [...params.keys()].some((key) => key !== 'page');

  return (
    <main id="main-content">
      <PageIntro
        eyebrow={hero?.eyebrow}
        title={hero?.title ?? page.title}
        lead={hero?.content.body ?? page.description}
        breadcrumb={[{ label: hero?.eyebrow ? sentenceCase(hero.eyebrow) : page.title }]}
      />
      <Section tone="paper" spacing="tight" id="listing">
        <div className="shell">
          {listing?.title ? (
            <h2 className="text-h3 mb-5" data-reveal="fade">
              {listing.title}
            </h2>
          ) : null}
          <FilterBar
            basePath={basePath}
            params={params}
            total={pagination.total}
            search={search}
            groups={groups}
          />
          {hasItems ? (
            <div className={layouts[layout]}>{children}</div>
          ) : (
            <EmptyState
              size="compact"
              kicker={filtered ? 'Không có kết quả' : 'Đang cập nhật'}
              title={emptyTitle}
              description={listing?.content.emptyMessage}
              action={
                filtered ? (
                  <LinkButton href={basePath} variant="secondary">
                    Xem tất cả
                  </LinkButton>
                ) : (
                  <LinkButton href="/contact" variant="secondary">
                    Kết nối với GIEO
                  </LinkButton>
                )
              }
            />
          )}
          <Pagination pagination={pagination} params={params} />
        </div>
      </Section>
      {cta ? <ClosingCta section={cta} registrationOpen={registrationOpen} /> : null}
    </main>
  );
}
