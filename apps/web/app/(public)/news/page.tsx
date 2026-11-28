import type { Metadata } from 'next';
import { PostCard } from '@/client/components/cards/post-card';
import { ListingView } from '@/client/features/listing/listing-view';
import { getLayout, getPage, listPosts } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';
import { queryString, type SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('news'), '/news');
}

export default async function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = queryString(await searchParams);
  const [page, data, layout] = await Promise.all([getPage('news'), listPosts(params), getLayout()]);
  const firstPage = !params.get('page') || params.get('page') === '1';
  return (
    <ListingView
      page={page}
      basePath="/news"
      params={params}
      pagination={data.pagination}
      registrationOpen={layout.settings.membership?.registrationOpen === true}
      emptyTitle="Chưa có bài viết phù hợp"
      search={{ placeholder: 'Tìm bài viết theo từ khóa' }}
      groups={[
        {
          name: 'category',
          label: 'Chuyên mục',
          options: data.categories.map((category) => ({
            value: category.slug,
            label: category.name,
          })),
        },
      ]}
    >
      {data.items.map((post, index) => (
        <PostCard
          key={post.id}
          post={post}
          index={index}
          variant={firstPage && index === 0 ? 'lead' : 'default'}
        />
      ))}
    </ListingView>
  );
}
