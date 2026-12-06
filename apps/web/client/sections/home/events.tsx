import type { PageProps, GieoEvent } from '@/client/types/content';
import { EventCard } from '@/client/components/cards/event-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';

/** Upcoming events as vertical tickets, three per row. */
export function HomeEvents({
  id,
  section,
  items,
}: {
  id: string;
  section: PageProps<'home'>['events'];
  items: GieoEvent[];
}) {
  return (
    <Band id={id} labelledBy={`${id}-title`}>
      <div className="shell">
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          titleId={`${id}-title`}
          action={section.link ?? null}
          actionAlign="end"
        />
        {items.length ? (
          <div className="grid gap-[clamp(1rem,0.6rem+1.4vw,2rem)] sm:grid-cols-2 lg:grid-cols-3">
            {items.map((event, i) => (
              <EventCard key={event.id} event={event} index={i} layout="tile" />
            ))}
          </div>
        ) : (
          <EmptyState title="Chưa có sự kiện sắp diễn ra." />
        )}
      </div>
    </Band>
  );
}
