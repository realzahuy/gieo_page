import type { CSSProperties } from 'react';
import { CheckCircle2, CircleDashed } from 'lucide-react';
import type { Milestone } from '@/client/types/content';
import { formatDate } from '@/lib/format';

/** Verified project milestones. Progress is never inferred: only confirmed dates are shown. */
export function Milestones({ items }: { items: Milestone[] }) {
  if (!items.length)
    return (
      <p className="rounded-tile bg-brand-50 text-ink-muted p-5">
        Chưa có mốc tiến độ được xác nhận.
      </p>
    );
  return (
    <ol className="border-line grid border-t">
      {items.map((item, index) => {
        const done = Boolean(item.completedAt);
        const Icon = done ? CheckCircle2 : CircleDashed;
        return (
          <li
            key={item.id}
            className="border-line grid grid-cols-[auto_minmax(0,1fr)] gap-4 border-b py-5"
            data-reveal
            style={{ '--i': index % 4 } as CSSProperties}
          >
            <Icon
              className={done ? 'text-brand-600' : 'text-ink-muted'}
              size={22}
              aria-hidden="true"
            />
            <div>
              <h3 className="text-h4">{item.title}</h3>
              {item.description ? <p className="text-ink-muted mt-2">{item.description}</p> : null}
              <p className="text-micro text-brand-800 mt-2 font-semibold">
                {done
                  ? `Hoàn thành: ${formatDate(item.completedAt)}`
                  : `Thời hạn: ${formatDate(item.dueAt)}`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
