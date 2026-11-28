import type { Metadata } from 'next';
import { EventCard } from '@/client/components/cards/event-card';
import { ListingView } from '@/client/features/listing/listing-view';
import { getLayout, getPage, listEvents } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';
import { queryString, type SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('events'), '/events');
}

export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = queryString(await searchParams);
  const [page, data, layout] = await Promise.all([
    getPage('events'),
    listEvents(params),
    getLayout(),
  ]);
  return (
    <ListingView
      page={page}
      basePath="/events"
      layout="list"
      params={params}
      pagination={data.pagination}
      registrationOpen={layout.settings.membership?.registrationOpen === true}
      emptyTitle="Chưa có sự kiện phù hợp"
      search={{ placeholder: 'Tìm sự kiện, địa điểm, chủ đề' }}
      groups={[
        {
          name: 'time',
          label: 'Thời gian',
          allLabel: 'Sắp diễn ra',
          options: [
            { value: 'ongoing', label: 'Đang diễn ra' },
            { value: 'past', label: 'Đã diễn ra' },
          ],
        },
        {
          name: 'type',
          label: 'Loại hình',
          options: data.categories.map((category) => ({
            value: category.slug,
            label: category.name,
          })),
        },
      ]}
    >
      {data.items.map((event, index) => (
        <EventCard key={event.id} event={event} index={index} />
      ))}
    </ListingView>
  );
}
