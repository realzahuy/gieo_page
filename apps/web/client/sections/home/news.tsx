import type { PageProps, Post } from '@/client/types/content';
import { PostCard } from '@/client/components/cards/post-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';

/** News & stories as a grid of vertical cards, three per row on large screens. */
export function HomeNews({
  id,
  section,
  items,
}: {
  id: string;
  section: PageProps<'home'>['news'];
  items: Post[];
}) {
  return (
    <Band id={id} labelledBy={`${id}-title`}>
      <div className="shell">
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          titleId={`${id}-title`}
          action={section.link ?? null}
          actionAlign="end"
        />
        {items.length ? (
          <div className="grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((post, i) => (
              <PostCard key={post.id} post={post} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState title="Chưa có bài viết." />
        )}
      </div>
    </Band>
  );
}
