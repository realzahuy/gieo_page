import Link from 'next/link';
import type { CSSProperties } from 'react';
import { cn } from '@gieo/ui';
import { formatDate } from '@/lib/format';
import type { Post } from '@/client/types/content';
import { Picture } from '../media/picture';

type Variant = 'default' | 'lead' | 'row';

const layouts: Record<Variant, { card: string; picture: string; title: string }> = {
  default: { card: 'gap-4', picture: 'aspect-16/10 rounded-tile', title: 'text-h4' },
  lead: {
    card: 'gap-4',
    picture: 'aspect-4/3 rounded-card',
    title: 'text-[clamp(1.75rem,1.2rem+2vw,3rem)] leading-[1.15] font-semibold tracking-[-0.02em]',
  },
  row: {
    card: 'grid-cols-[minmax(6rem,34%)_minmax(0,1fr)] items-center gap-4 border-b border-line py-4',
    picture: 'aspect-square rounded-lg',
    title: 'text-[1.0625rem] leading-snug font-semibold',
  },
};

/**
 * Story card. `lead` is the magazine cover story, `row` a compact list entry, `default` a
 * standard grid tile. `data-variant` lets a parent grid give the lead story a full row.
 */
export function PostCard({
  post,
  variant = 'default',
  index,
}: {
  post: Post;
  variant?: Variant | undefined;
  index?: number | undefined;
}) {
  const category = post.categories?.[0]?.category.name ?? 'Tin tức GIEO';
  const layout = layouts[variant];
  return (
    <Link
      href={`/news/${post.slug}`}
      className={cn('group/card grid content-start text-inherit', layout.card)}
      data-variant={variant}
      data-reveal
      style={index !== undefined ? ({ '--i': index % 4 } as CSSProperties) : undefined}
    >
      <Picture
        src={post.coverImageUrl}
        fallback="dong-son"
        alt=""
        caption={variant === 'row' ? 'none' : 'credit'}
        zoom
        sizes={
          variant === 'lead' ? '(min-width: 64rem) 55vw, 100vw' : '(min-width: 64rem) 22vw, 50vw'
        }
        className={layout.picture}
      />
      <div className="grid gap-3">
        <p className="text-micro text-ink-muted flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-brand-800 font-semibold tracking-[0.06em] uppercase">
            {category}
          </span>
          <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
        </p>
        <h3
          className={cn(
            'ease-gentle underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] duration-500 group-hover/card:decoration-current',
            layout.title,
          )}
        >
          {post.title}
        </h3>
        {variant !== 'row' ? (
          <p className={cn('text-ink-muted line-clamp-3', variant === 'lead' && 'text-lead')}>
            {post.sapo}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
