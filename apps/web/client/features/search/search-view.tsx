import type { SearchResults } from '@/client/types/content';
import { LiveSearch } from '@/client/components/navigation/live-search';
import { EventCard } from '@/client/components/cards/event-card';
import { PostCard } from '@/client/components/cards/post-card';
import { ProjectCard } from '@/client/components/cards/project-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { CardGrid } from '@/client/components/layout/card-grid';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Section } from '@/client/components/layout/section';
import { LinkButton } from '@/client/components/ui/button';

export function SearchView({ query, results }: { query: string; results: SearchResults | null }) {
  const total = results
    ? results.projects.length + results.events.length + results.posts.length
    : 0;
  const groups = results
    ? [
        { key: 'projects', label: 'Dự án', count: results.projects.length },
        { key: 'events', label: 'Sự kiện', count: results.events.length },
        { key: 'posts', label: 'Tin tức', count: results.posts.length },
      ].filter((group) => group.count)
    : [];

  return (
    <main id="main-content">
      <PageIntro
        eyebrow="Tìm kiếm"
        title={query ? `Kết quả cho “${query}”` : 'Bạn đang tìm điều gì?'}
        breadcrumb={[{ label: 'Tìm kiếm' }]}
        meta={
          // With a query the header search is enough; the big bar only shows on the blank page.
          query ? null : (
            <LiveSearch
              query={query}
              params={query ? `q=${encodeURIComponent(query)}` : ''}
              placeholder="Dự án, bài viết, sự kiện…"
              label="Từ khóa tìm kiếm"
              iconSize={20}
              className="text-ink shadow-hairline flex w-[min(100%,44rem)] items-center gap-3 rounded-full border border-white bg-white py-1.5 pr-3 pl-5 transition-shadow duration-300 focus-within:shadow-[0_0_0_4px_rgb(112_183_126/0.45)]"
              inputClassName="min-h-12 text-[1.0625rem]"
            />
          )
        }
      />
      <Section spacing="tight">
        <div className="shell">
          {!results ? (
            <EmptyState title="Nhập từ khóa để tìm kiếm." />
          ) : total === 0 ? (
            <EmptyState
              title={`Không tìm thấy “${query}”.`}
              action={
                <>
                  <LinkButton href="/projects" variant="secondary">
                    Dự án
                  </LinkButton>
                  <LinkButton href="/events" variant="secondary">
                    Sự kiện
                  </LinkButton>
                  <LinkButton href="/news" variant="secondary">
                    Tin tức
                  </LinkButton>
                </>
              }
            />
          ) : (
            <>
              <nav
                className="border-line mb-12 flex flex-wrap items-center justify-between gap-3 border-b pb-4"
                aria-label="Nhóm kết quả"
              >
                <p>
                  <strong>{total}</strong> kết quả
                </p>
                <ul className="flex flex-wrap gap-2">
                  {groups.map((group) => (
                    <li key={group.key}>
                      <a
                        href={`#${group.key}`}
                        className="border-line inline-flex min-h-11 items-center gap-2 rounded-full border bg-white px-4"
                      >
                        {group.label}{' '}
                        <span className="text-brand-800 font-semibold">{group.count}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              {results.projects.length ? (
                <ResultGroup id="projects" title="Dự án">
                  {results.projects.map((item, index) => (
                    <ProjectCard key={item.id} project={item} index={index} />
                  ))}
                </ResultGroup>
              ) : null}
              {results.events.length ? (
                <ResultGroup id="events" title="Sự kiện">
                  {results.events.map((item, index) => (
                    <EventCard key={item.id} event={item} index={index} />
                  ))}
                </ResultGroup>
              ) : null}
              {results.posts.length ? (
                <ResultGroup id="posts" title="Tin tức">
                  {results.posts.map((item, index) => (
                    <PostCard key={item.id} post={item} index={index} />
                  ))}
                </ResultGroup>
              ) : null}
            </>
          )}
        </div>
      </Section>
    </main>
  );
}

function ResultGroup({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="grid scroll-mt-(--header-offset) gap-6 [&+&]:mt-16"
      aria-labelledby={`${id}-heading`}
    >
      <h2 id={`${id}-heading`} className="text-h3">
        {title}
      </h2>
      <CardGrid min={id === 'events' ? 'lg' : 'md'}>{children}</CardGrid>
    </section>
  );
}
