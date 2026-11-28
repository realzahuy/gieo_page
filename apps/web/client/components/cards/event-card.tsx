import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import type { GieoEvent } from '@/client/types/content';
import { dateParts, eventTiming, timingLabels } from '@/client/lib/dates';
import { Tag } from '../ui/tag';

/** Ticket-style event row: calendar stub, details and status. */
export function EventCard({ event, index }: { event: GieoEvent; index?: number }) {
  const date = dateParts(event.startsAt);
  const timing = eventTiming(event.startsAt, event.endsAt);
  return (
    <Link
      href={`/events/${event.slug}`}
      className="group/card rounded-card border-line text-ink ease-gentle hover:border-brand-600 hover:shadow-lift relative grid grid-cols-[5.5rem_minmax(0,1fr)] overflow-hidden border bg-white transition-[border-color,box-shadow,translate] duration-500 hover:-translate-y-0.5 sm:grid-cols-[8rem_minmax(0,1fr)_auto]"
      data-reveal
      style={index !== undefined ? ({ '--i': index % 4 } as CSSProperties) : undefined}
    >
      <div className="bg-brand-800 text-frost relative grid content-center justify-items-center gap-0.5 px-2 py-4 text-center after:absolute after:inset-y-0 after:-right-px after:w-0.5 after:bg-[radial-gradient(circle,white_1.5px,transparent_2px)] after:bg-size-[2px_10px] after:bg-repeat-y">
        {date ? (
          <>
            <span className="text-[clamp(2rem,1.6rem+1.5vw,2.75rem)] leading-none font-bold tabular-nums">
              {date.day}
            </span>
            <span className="text-micro font-semibold uppercase">Tháng {date.month}</span>
            <span className="text-frost/75 text-xs">{date.year}</span>
          </>
        ) : (
          <span className="text-micro leading-snug font-semibold">Lịch chờ xác nhận</span>
        )}
      </div>
      <div className="grid min-w-0 content-center gap-3 p-5">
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
          {event.venue || event.province ? (
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} aria-hidden="true" />
              {[event.venue, event.province].filter(Boolean).join(' · ')}
            </span>
          ) : null}
        </p>
      </div>
      <span
        className="border-line ease-gentle group-hover/card:border-gold group-hover/card:bg-gold mr-5 hidden size-13 place-items-center self-center rounded-full border transition-[background-color,border-color] duration-500 sm:grid"
        aria-hidden="true"
      >
        <ArrowUpRight size={22} />
      </span>
    </Link>
  );
}
