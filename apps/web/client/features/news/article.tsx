import type { PostDetail } from '@/client/types/content';
import { RichText } from '@/client/components/content/rich-text';
import { Picture } from '@/client/components/media/picture';
import { formatDate } from '@/lib/format';
import { ShareBar } from '../detail/share-bar';
import { ReadingProgress } from './reading-progress';

/** Long-form article body: wide cover, narrow reading column, source and sharing. */
export function Article({ post, path }: { post: PostDetail; path: string }) {
  return (
    <article className="bg-white pt-[clamp(2.25rem,1.75rem+2vw,3.5rem)] pb-[clamp(3rem,2rem+3.5vw,5.5rem)]">
      <ReadingProgress />
      {post.coverImageUrl ? (
        <div className="shell mb-[clamp(2rem,1.5rem+2vw,3.5rem)]">
          <Picture
            src={post.coverImageUrl}
            alt={post.title}
            priority
            reveal="load"
            sizes="(min-width: 90rem) 88rem, 100vw"
            className="rounded-panel aspect-video"
          />
        </div>
      ) : null}
      <div className="shell-narrow grid gap-12">
        <RichText content={post.content} />
        <footer className="border-line grid gap-4 border-t pt-8">
          {post.sourceUrl ? (
            <p className="text-small text-ink-soft">
              Nguồn tư liệu:{' '}
              <a
                href={post.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-brand-800 underline underline-offset-[0.2em]"
              >
                {post.sourceName ?? post.sourceUrl}
              </a>
            </p>
          ) : null}
          <p className="text-micro text-ink-muted">
            Cập nhật lần cuối {formatDate(post.updatedAt)}
          </p>
          <ShareBar path={path} title={post.title} />
        </footer>
      </div>
    </article>
  );
}
