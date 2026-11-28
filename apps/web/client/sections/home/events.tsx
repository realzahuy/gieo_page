import type { GieoEvent, Section } from '@/client/types/content';
import { EventCard } from '@/client/components/cards/event-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { LinkButton } from '@/client/components/ui/button';

/** Upcoming events as a stack of tickets on the deep green band. */
export function HomeEvents({
  section,
  index,
  items,
}: {
  section: Section;
  index: number;
  items: GieoEvent[];
}) {
  return (
    <Band tone="deep" id={section.key} labelledBy={`${section.key}-title`}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={`${section.key}-title`}
          action={
            section.ctaHref && section.ctaLabel
              ? { href: section.ctaHref, label: section.ctaLabel }
              : null
          }
        />
        {items.length ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {items.map((event, i) => (
              <EventCard key={event.id} event={event} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState
            tone="dark"
            kicker="Lịch đang được xác nhận"
            title="Điểm hẹn cộng đồng sẽ được công bố khi đủ thông tin"
            description={section.content.emptyMessage}
            action={
              <LinkButton href={section.ctaHref ?? '/events'} variant="light">
                Theo dõi lịch sự kiện
              </LinkButton>
            }
          />
        )}
      </div>
    </Band>
  );
}
