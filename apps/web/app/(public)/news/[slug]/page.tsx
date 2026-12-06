import type { Metadata } from 'next';
import { PostCard } from '@/client/components/cards/post-card';
import { CardGrid } from '@/client/components/layout/card-grid';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Section, SectionHeader } from '@/client/components/layout/section';
import { Tag } from '@/client/components/ui/tag';
import { Article } from '@/client/features/news/article';
import { getLayout, getPost } from '@/client/services/public-api';
import { readingMinutes } from '@/client/lib/dates';
import { absoluteUrl, entityMetadata, jsonLd } from '@/client/lib/seo';
import { formatDate } from '@/lib/format';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = await getPost((await params).slug);
  return entityMetadata({
    title: post.title,
    description: post.sapo,
    path: `/news/${post.slug}`,
    image: post.coverImageUrl,
    type: 'article',
  });
}

export default async function PostDetailPage({ params }: Params) {
  const { slug } = await params;
  const [post, { site }] = await Promise.all([getPost(slug), getLayout()]);
  const logo = site.logoLight || site.logoDark;
  const path = `/news/${post.slug}`;

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          '@type': 'Article',
          headline: post.title,
          description: post.sapo,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          publisher: {
            '@type': 'Organization',
            name: site.name,
            logo: logo ? absoluteUrl(logo) : undefined,
          },
          image: post.coverImageUrl ? absoluteUrl(post.coverImageUrl) : undefined,
          mainEntityOfPage: absoluteUrl(path),
        })}
      />
      <PageIntro
        eyebrow={post.category.name}
        title={post.title}
        lead={post.sapo}
        breadcrumb={[{ label: 'Tin tức', href: '/news' }, { label: post.title }]}
        meta={
          <>
            <Tag tone="outline">
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
            </Tag>
            <Tag tone="outline">{readingMinutes(post.content)} phút đọc</Tag>
          </>
        }
      />

      <Article post={post} path={path} />

      {post.related.length ? (
        <Section>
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
