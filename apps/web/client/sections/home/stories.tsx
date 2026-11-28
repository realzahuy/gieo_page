import type { Post, Section } from '@/client/types/content';
import { PostCard } from '@/client/components/cards/post-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { LinkButton } from '@/client/components/ui/button';

/** News & stories in a magazine layout: one cover story, then a column of recent pieces. */
export function HomeStories({
  section,
  index,
  items,
}: {
  section: Section;
  index: number;
  items: Post[];
}) {
  const [lead, ...rest] = items;
  return (
    <Band tone="paper" id={section.key} labelledBy={`${section.key}-title`}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={`${section.key}-title`}
          action={
            section.ctaHref && section.ctaLabel
              ? { href: section.ctaHref, label: section.ctaLabel }
              : null
          }
        />
        {lead ? (
          <div className="grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
            <PostCard post={lead} variant="lead" index={0} />
            {rest.length ? (
              <div className="border-line grid border-t">
                {rest.slice(0, 5).map((post, i) => (
                  <PostCard key={post.id} post={post} variant="row" index={i + 1} />
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState
            kicker="Đang biên tập"
            title="Những câu chuyện văn hóa đang được kiểm chứng trước khi xuất bản"
            description={section.content.emptyMessage}
            action={
              <LinkButton href={section.ctaHref ?? '/news'} variant="secondary">
                Đến chuyên mục Tin tức
              </LinkButton>
            }
          />
        )}
      </div>
    </Band>
  );
}
