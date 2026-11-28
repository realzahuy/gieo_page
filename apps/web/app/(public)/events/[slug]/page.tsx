import type { Metadata } from 'next';
import { RichText } from '@/client/components/content/rich-text';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Picture } from '@/client/components/media/picture';
import { ArrowLink } from '@/client/components/ui/button';
import { Tag } from '@/client/components/ui/tag';
import {
  DetailHeading,
  DetailLayout,
  FactList,
  InfoPanel,
} from '@/client/features/detail/detail-layout';
import { RegistrationForm } from '@/client/features/events/registration-form';
import { getEvent } from '@/client/services/public-api';
import { eventTiming, timingLabels } from '@/client/lib/dates';
import { absoluteUrl, entityMetadata, jsonLd } from '@/client/lib/seo';
import { formatDate } from '@/lib/format';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  return entityMetadata({
    title: event.seoTitle ?? event.title,
    description: event.seoDescription ?? event.summary,
    path: `/events/${event.slug}`,
    image: event.coverImageUrl,
  });
}

export default async function EventDetailPage({ params }: Params) {
  const event = await getEvent((await params).slug);
  const timing = eventTiming(event.startsAt, event.endsAt);
  const when = event.startsAt
    ? `${formatDate(event.startsAt, true)}${event.endsAt ? ` – ${formatDate(event.endsAt, true)}` : ''}`
    : 'Chờ xác nhận';
  const capacity = event.capacity
    ? `${event._count.registrations}/${event.capacity} chỗ đã xác nhận`
    : 'Không giới hạn chỗ';

  return (
    <main id="main-content">
      {event.startsAt ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd({
            '@type': 'Event',
            name: event.title,
            description: event.summary,
            startDate: event.startsAt,
            endDate: event.endsAt ?? undefined,
            eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
            location: event.venue
              ? { '@type': 'Place', name: event.venue, address: event.province ?? undefined }
              : undefined,
            image: event.coverImageUrl ? absoluteUrl(event.coverImageUrl) : undefined,
            organizer: { '@type': 'Organization', name: 'GIEO', url: absoluteUrl('/') },
          })}
        />
      ) : null}
      <PageIntro
        eyebrow={event.category?.name ?? 'Điểm hẹn cộng đồng'}
        title={event.title}
        lead={event.summary}
        breadcrumb={[{ label: 'Sự kiện', href: '/events' }, { label: event.title }]}
        meta={
          <>
            <Tag tone="light">{timingLabels[timing]}</Tag>
            {event.startsAt ? <Tag tone="outline">{formatDate(event.startsAt, true)}</Tag> : null}
            {event.venue ? <Tag tone="outline">{event.venue}</Tag> : null}
          </>
        }
      />

      <DetailLayout
        aside={
          <>
            <InfoPanel title="Thông tin sự kiện">
              <FactList
                items={[
                  ['Thời gian', when],
                  [
                    'Địa điểm',
                    [event.venue, event.province].filter(Boolean).join(' · ') || 'Chờ xác nhận',
                  ],
                  ['Quy mô', capacity],
                  ...(event.registrationDeadline
                    ? ([['Hạn đăng ký', formatDate(event.registrationDeadline, true)]] as Array<
                        [string, string]
                      >)
                    : []),
                ]}
              />
            </InfoPanel>
            {timing !== 'past' ? (
              <InfoPanel title="Đăng ký tham dự">
                <RegistrationForm slug={event.slug} scheduled={Boolean(event.startsAt)} />
              </InfoPanel>
            ) : null}
          </>
        }
      >
        {event.coverImageUrl ? (
          <Picture
            src={event.coverImageUrl}
            alt={event.title}
            priority
            sizes="(min-width: 64rem) 60vw, 100vw"
            className="rounded-card aspect-16/9"
          />
        ) : null}
        <DetailHeading>Về sự kiện</DetailHeading>
        <RichText content={event.content} />
        {event.project ? (
          <ArrowLink href={`/projects/${event.project.slug}`}>
            Thuộc dự án: {event.project.name}
          </ArrowLink>
        ) : null}
      </DetailLayout>
    </main>
  );
}
