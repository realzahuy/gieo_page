'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useState } from 'react';
import { Badge, Button, EmptyState } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { formatDate, statusLabel } from '@/lib/format';

export function EventList({ registrations }: { registrations: any[] }) {
  const router = useRouter();
  const [qr, setQr] = useState<any>(null);
  const [error, setError] = useState('');
  if (!registrations.length)
    return (
      <EmptyState
        title="Chưa có đăng ký sự kiện"
        description="Các sự kiện bạn đăng ký sẽ xuất hiện tại đây cùng trạng thái và QR tham dự."
      />
    );
  return (
    <>
      <div className="space-y-4">
        {registrations.map((registration) => (
          <article
            className="hairline grid gap-4 border bg-white p-5 md:grid-cols-[minmax(0,1fr)_auto]"
            key={registration.id}
          >
            <div>
              <Badge>{statusLabel(registration.status)}</Badge>
              <h2 className="mt-3 text-xl font-semibold">{registration.event.title}</h2>
              <p className="text-muted mt-2 text-sm">
                {formatDate(registration.event.startsAt, true)} · {registration.event.venue}
              </p>
              <p className="text-muted mt-2 text-xs">
                {registration.checkins.length
                  ? `${registration.checkins.length} lượt check-in/out`
                  : 'Chưa check-in'}
              </p>
            </div>
            <div className="flex items-start gap-2">
              <Button
                variant="secondary"
                onClick={async () => {
                  try {
                    setQr(await api(`/portal/events/registrations/${registration.id}/qr`));
                  } catch (reason) {
                    setError(reason instanceof ApiError ? reason.message : 'Không thể tải QR.');
                  }
                }}
              >
                Xem QR
              </Button>
              {!['CANCELLED', 'ATTENDED'].includes(registration.status) ? (
                <Button
                  variant="ghost"
                  onClick={async () => {
                    if (!window.confirm('Xác nhận hủy đăng ký này?')) return;
                    await api(`/portal/events/registrations/${registration.id}`, {
                      method: 'DELETE',
                    });
                    router.refresh();
                  }}
                >
                  Hủy
                </Button>
              ) : null}
            </div>
          </article>
        ))}
      </div>
      {error ? <p className="form-error mt-4">{error}</p> : null}
      {qr ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-5"
          role="dialog"
          aria-modal="true"
          aria-label="QR tham dự"
        >
          <div className="max-w-md bg-white p-7">
            <h2 className="text-xl font-semibold">{qr.event.title}</h2>
            <Image
              src={qr.qr}
              alt="QR tham dự"
              width={256}
              height={256}
              unoptimized
              className="mx-auto mt-5 w-64"
            />
            <p className="text-muted mt-3 text-center text-sm">{statusLabel(qr.status)}</p>
            <Button className="mt-5 w-full" variant="secondary" onClick={() => setQr(null)}>
              Đóng
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
