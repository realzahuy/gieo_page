'use client';

import { useRouter } from 'next/navigation';
import { EmptyState } from '@gieo/ui';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format';

export function NotificationList({ items }: { items: any[] }) {
  const router = useRouter();
  if (!items.length)
    return (
      <EmptyState
        title="Không có thông báo"
        description="Cập nhật hồ sơ, dự án, sự kiện và đóng góp sẽ được thông báo tại đây."
      />
    );
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={async () => {
            if (!item.readAt) {
              await api(`/portal/notifications/${item.id}/read`, { method: 'PATCH' });
              router.refresh();
            }
          }}
          className={`block w-full border-l-4 p-5 text-left ${item.readAt ? 'border-[var(--gieo-border)] bg-white' : 'border-[var(--gieo-primary)] bg-[var(--gieo-surface)]'}`}
        >
          <div className="flex flex-wrap justify-between gap-3">
            <h2 className="font-semibold">{item.title}</h2>
            <time className="text-muted text-xs">{formatDate(item.createdAt, true)}</time>
          </div>
          <p className="text-muted mt-2 text-sm">{item.body}</p>
          {!item.readAt ? (
            <span className="text-primary mt-3 inline-block text-xs font-semibold">
              Đánh dấu đã đọc
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}
