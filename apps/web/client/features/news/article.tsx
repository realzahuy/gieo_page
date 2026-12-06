import { RichText } from '@/client/components/content/rich-text';
import { Picture } from '@/client/components/media/picture';
import { formatDate } from '@/lib/format';
import { ShareBar } from '../detail/share-bar';
import { ReadingProgress } from './reading-progress';

/** What an article page shows: news posts and projects both read as plain articles. */
export type ArticleContent = {
  title: string;
  content: string;
  coverImageUrl: string | null;
  updatedAt?: string | null | undefined;
};

/** Long-form article body: cover, body and sharing, all on the page shell. */
export function Article({ post, path }: { post: ArticleContent; path: string }) {
  return (
    <article className="pt-[clamp(2.25rem,1.75rem+2vw,3.5rem)] pb-[clamp(3rem,2rem+3.5vw,5.5rem)]">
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
      <div className="shell grid gap-12">
        <RichText content={post.content} className="max-w-none!" />
        <footer className="border-line grid gap-4 border-t pt-8">
          {post.updatedAt ? (
            <p className="text-micro text-ink-muted">
              Cập nhật lần cuối {formatDate(post.updatedAt)}
            </p>
          ) : null}
          <ShareBar path={path} title={post.title} />
        </footer>
      </div>
    </article>
  );
}
