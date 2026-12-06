import Link from 'next/link';
import type { CSSProperties } from 'react';
import { MapPin } from 'lucide-react';
import { cn } from '@gieo/ui';
import type { GieoEvent } from '@/client/types/content';
import { dateParts, eventTiming, timingLabels } from '@/client/lib/dates';
import { Picture } from '../media/picture';
import { Tag } from '../ui/tag';

/**
 * Ticket-style event card: calendar stub, details and status. `row` lays the stub beside the
 * details (list pages); `tile` stacks it on top for vertical cards in a grid.
 */
export function EventCard({
  event,
  index,
  layout = 'row',
}: {
  event: GieoEvent;
  index?: number;
  layout?: 'row' | 'tile';
}) {
  const date = dateParts(event.startsAt);
  const timing = eventTiming(event.startsAt, event.endsAt);
  const tile = layout === 'tile';
  return (
    <Link
      href={`/events/${event.slug}`}
      className={cn(
        'group/card rounded-card border-line text-ink ease-gentle hover:border-brand-600 relative grid overflow-hidden border bg-white transition-[border-color] duration-500',
        tile
          ? 'grid-rows-[auto_minmax(0,1fr)]'
          : 'grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[8rem_minmax(0,1fr)]',
      )}
      data-reveal
      style={index !== undefined ? ({ '--i': index % 4 } as CSSProperties) : undefined}
    >
      <div
        className={cn(
          'bg-brand-800 text-frost relative isolate',
          tile
            ? 'flex min-h-36 items-end gap-4 px-5 py-5 after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-[radial-gradient(circle,white_1.5px,transparent_2px)] after:bg-size-[10px_2px] after:bg-repeat-x'
            : 'grid content-center justify-items-center gap-0.5 px-2 py-4 text-center after:absolute after:inset-y-0 after:-right-px after:w-0.5 after:bg-[radial-gradient(circle,white_1.5px,transparent_2px)] after:bg-size-[2px_10px] after:bg-repeat-y',
        )}
      >
        {event.coverImageUrl ? (
          <Picture
            src={event.coverImageUrl}
            alt=""
            fill
            zoom
            sizes={tile ? '(min-width: 64rem) 30vw, (min-width: 40rem) 50vw, 100vw' : '8rem'}
            className="bg-brand-800 -z-10"
            imageClassName="opacity-35"
          />
        ) : null}
        {date ? (
          <span
            className={cn('grid gap-0.5', tile ? 'justify-items-start' : 'justify-items-center')}
          >
            <span className="text-[clamp(2rem,1.6rem+1.5vw,2.75rem)] leading-none font-bold tabular-nums">
              {date.day}
            </span>
            <span className="text-micro font-semibold uppercase">Tháng {date.month}</span>
            <span className="text-frost/75 text-xs">{date.year}</span>
          </span>
        ) : (
          <span className="text-micro leading-snug font-semibold">Lịch chờ xác nhận</span>
        )}
      </div>
      <div className={cn('grid min-w-0 gap-3 p-5', tile ? 'content-start' : 'content-center')}>
        <div className="flex flex-wrap gap-2">
          <Tag tone={timing === 'ongoing' ? 'gold' : 'green'}>{timingLabels[timing]}</Tag>
          {event.category?.name ? <Tag>{event.category.name}</Tag> : null}
        </div>
        <h3 className="text-h4">{event.title}</h3>
        <p className="text-small text-ink-muted line-clamp-2">{event.summary}</p>
        <p className="text-micro text-ink-soft flex flex-wrap gap-x-4 gap-y-2">
          {date ? (
            <span className="inline-flex items-center gap-1.5 first-letter:uppercase">
              {date.weekday}, {date.time}
            </span>
          ) : null}
          {event.venue ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} aria-hidden="true" />
              {event.venue}
            </span>
          ) : null}
        </p>
      </div>
    </Link>
  );
}
