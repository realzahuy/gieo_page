const zone = 'Asia/Ho_Chi_Minh';

function part(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: zone, ...options }).format(date);
}

/** Calendar-tile parts for an event date, formatted in Vietnam time. */
export function dateParts(value: string | null | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return {
    day: part(date, { day: '2-digit' }),
    month: part(date, { month: '2-digit' }),
    year: part(date, { year: 'numeric' }),
    weekday: part(date, { weekday: 'long' }),
    time: part(date, { hour: '2-digit', minute: '2-digit' }),
  };
}

export type EventTiming = 'upcoming' | 'ongoing' | 'past' | 'unscheduled';

export function eventTiming(
  startsAt: string | null | undefined,
  endsAt: string | null | undefined,
  now = new Date(),
): EventTiming {
  if (!startsAt) return 'unscheduled';
  const start = new Date(startsAt);
  const end = endsAt ? new Date(endsAt) : start;
  if (now < start) return 'upcoming';
  if (now <= end) return 'ongoing';
  return 'past';
}

export const timingLabels: Record<EventTiming, string> = {
  upcoming: 'Sắp diễn ra',
  ongoing: 'Đang diễn ra',
  past: 'Đã diễn ra',
  unscheduled: 'Chờ xác nhận lịch',
};

/** Estimated reading time for Vietnamese prose (~220 words per minute). */
export function readingMinutes(text: string | null | undefined) {
  // Content may be editor HTML: count the words, not the tags.
  const plain = text?.replace(/<[^>]*>/g, ' ');
  const words = plain?.trim().split(/\s+/).filter(Boolean).length ?? 0;
  return Math.max(1, Math.round(words / 220));
}
