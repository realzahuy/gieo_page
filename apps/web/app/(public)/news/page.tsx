import type { Metadata } from 'next';
import { PostCard } from '@/client/components/cards/post-card';
import { ListingView } from '@/client/features/listing/listing-view';
import { findPost, getPage, listPosts } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';
import { queryString, type SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('news'), '/news');
}

export default async function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = queryString(await searchParams);
  const [page, data] = await Promise.all([getPage('news'), listPosts(params)]);
  if (data.selectedCategoryId) params.set('category', data.selectedCategoryId);
  const featuredSlug = page.props.featuredPost;
  const lead = featuredSlug
    ? (data.items.find((post) => post.slug === featuredSlug) ?? (await findPost(featuredSlug)))
    : null;
  return (
    <ListingView
      page={page}
      basePath="/news"
      params={params}
      pagination={data.pagination}
      emptyTitle="Chưa có bài viết."
      feature={lead ? <PostCard post={lead} variant="lead" index={0} /> : null}
      search={{ placeholder: 'Tìm bài viết theo từ khóa' }}
      groups={[
        {
          name: 'category',
          label: 'Chuyên mục',
          options: data.categories.map((category) => ({
            value: category.id,
            label: category.name,
          })),
        },
      ]}
    >
      {data.items.map((post, index) => (
        <PostCard key={post.id} post={post} index={index} />
      ))}
    </ListingView>
  );
}
