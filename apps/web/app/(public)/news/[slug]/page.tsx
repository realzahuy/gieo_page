import type { Metadata } from 'next';
import { PostCard } from '@/client/components/cards/post-card';
import { CardGrid } from '@/client/components/layout/card-grid';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Section, SectionHeader } from '@/client/components/layout/section';
import { Tag } from '@/client/components/ui/tag';
import { Article } from '@/client/features/news/article';
import { getPost } from '@/client/services/public-api';
import { readingMinutes } from '@/client/lib/dates';
import { absoluteUrl, entityMetadata, jsonLd } from '@/client/lib/seo';
import { formatDate } from '@/lib/format';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return entityMetadata({
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.sapo,
    path: `/news/${post.slug}`,
    image: post.coverImageUrl,
    type: 'article',
  });
}

export default async function PostDetailPage({ params }: Params) {
  const post = await getPost((await params).slug);
  const path = `/news/${post.slug}`;
  const category = post.categories[0]?.category.name ?? 'Tin tức & Dấu ấn';

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@type': 'Article',
          headline: post.title,
          description: post.sapo,
          datePublished: post.publishedAt ?? undefined,
          dateModified: post.updatedAt,
          author: { '@type': 'Person', name: post.author.fullName },
          publisher: {
            '@type': 'Organization',
            name: 'GIEO',
            logo: absoluteUrl('/images/gieo-logo.png'),
          },
          image: post.coverImageUrl ? absoluteUrl(post.coverImageUrl) : undefined,
          mainEntityOfPage: absoluteUrl(path),
        })}
      />
      <PageIntro
        eyebrow={category}
        title={post.title}
        lead={post.sapo}
        breadcrumb={[{ label: 'Tin tức', href: '/news' }, { label: post.title }]}
        meta={
          <>
            {post.categories.map((entry) => (
              <Tag key={entry.categoryId} tone="light">
                {entry.category.name}
              </Tag>
            ))}
            <Tag tone="outline">{post.author.fullName}</Tag>
            <Tag tone="outline">
              <time dateTime={post.publishedAt ?? undefined}>{formatDate(post.publishedAt)}</time>
            </Tag>
            <Tag tone="outline">{readingMinutes(post.content)} phút đọc</Tag>
          </>
        }
      />

      <Article post={post} path={path} />

      {post.related.length ? (
        <Section tone="paper">
          <div className="shell">
            <SectionHeader
              eyebrow="Đọc tiếp"
              title="Bài viết liên quan"
              action={{ href: '/news', label: 'Tất cả bài viết' }}
            />
            <CardGrid>
              {post.related.map((item, index) => (
                <PostCard key={item.id} post={item} index={index} />
              ))}
            </CardGrid>
          </div>
        </Section>
      ) : null}
    </main>
  );
}
