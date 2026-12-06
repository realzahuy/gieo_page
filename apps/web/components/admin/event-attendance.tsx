'use client';

import { useState } from 'react';
import { formatDate } from '@/lib/format';
import { AsyncSelectField, eventOption, type Option } from './async-select';
import { AnimatedHeight, Empty, Loading, Notice, Pagination, Panel, SearchBox } from './ui';
import { useAdminData } from './use-admin-data';

type Registration = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  organization: string | null;
  attendeeRole: string | null;
  status: string;
  createdAt: string;
  checkin: { checkedInAt: string; checkedOutAt: string | null } | null;
};

type RegistrationPage = {
  items: Registration[];
  pagination: { page: number; total: number; totalPages: number };
  counts: { registered: number; attended: number; checkedOut: number };
};

type Mode = 'registered' | 'attended';

const PAGE_SIZE = 20;

/** The event picked last, so switching between the two tabs keeps the same event. */
let lastEvent: Option | null = null;

/**
 * One event's people. `registered` lists everyone who signed up, checked in or not;
 * `attended` lists only those who checked in, with their in/out times.
 */
export function EventAttendance({ mode }: { mode: Mode }) {
  const [event, setEvent] = useState(lastEvent);
  // grid-cols-1 is minmax(0, 1fr): the wide table scrolls inside instead of widening the page.
  return (
    <div className="grid grid-cols-1 gap-4">
      <Panel className="max-w-2xl p-5">
        <AsyncSelectField
          label="Sự kiện"
          value={event}
          onChange={(option) => {
            lastEvent = option;
            setEvent(option);
          }}
          endpoint="/admin/events"
          toOption={eventOption}
        />
      </Panel>
      {event ? <PeopleTable key={event.value} eventId={event.value} mode={mode} /> : null}
    </div>
  );
}

function PeopleTable({ eventId, mode }: { eventId: string; mode: Mode }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ mode, page: String(page), limit: String(PAGE_SIZE) });
  if (query) params.set('q', query);
  const { data, loading, error } = useAdminData<RegistrationPage>(
    `/admin/events/${eventId}/registrations?${params}`,
  );

  const counts = data?.counts;
  const summary =
    counts && mode === 'attended'
      ? `${counts.attended} đã check-in · ${counts.checkedOut} đã check-out`
      : '';
  const items = data?.items ?? [];
  const totalPages = Math.max(1, data?.pagination.totalPages ?? 1);
  const emptyTitle = query
    ? 'Không có kết quả'
    : mode === 'attended'
      ? 'Chưa có người check-in'
      : 'Chưa có người đăng ký';

  /* Fixed column widths (table-fixed), so every page of results lines up the same way. */
  const columns: Array<[label: string, width: string]> = [
    ['Họ tên', mode === 'attended' ? '16%' : '18%'],
    ['Email', mode === 'attended' ? '20%' : '22%'],
    ['Điện thoại', mode === 'attended' ? '11%' : '12%'],
    ['Chức vụ', mode === 'attended' ? '12%' : '14%'],
    ['Đơn vị / Tổ chức', mode === 'attended' ? '15%' : '18%'],
    ...(mode === 'attended'
      ? ([
          ['Vào', '13%'],
          ['Ra', '13%'],
        ] as Array<[string, string]>)
      : ([['Đăng ký lúc', '16%']] as Array<[string, string]>)),
  ];

  return (
    <div className="grid grid-cols-1 gap-4">
      <Notice>{error}</Notice>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-ink-muted">{summary}</p>
        <SearchBox
          onSearch={(value) => {
            setPage(1);
            setQuery(value);
          }}
          placeholder="Tìm tên, email, SĐT, đơn vị"
        />
      </div>
      {loading && !data ? (
        <Loading />
      ) : items.length ? (
        <AnimatedHeight>
          {/* overscroll-x-contain: a swipe that reaches the table's edge does not move the page. */}
          <div
            aria-busy={loading || undefined}
            className={`rounded-tile border-line bg-surface scrollbar-brand overflow-x-auto overscroll-x-contain border transition-opacity duration-300 ${loading ? 'opacity-60' : ''}`}
          >
            <table className="text-small w-full min-w-[56rem] table-fixed border-collapse text-left">
              <colgroup>
                {columns.map(([label, width]) => (
                  <col key={label} style={{ width }} />
                ))}
              </colgroup>
              <thead className="bg-canvas text-micro text-ink-soft">
                <tr>
                  {columns.map(([label]) => (
                    <th
                      key={label}
                      scope="col"
                      className="border-line truncate border-b px-4 py-3 font-semibold"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody
                key={`${items[0]?.id}-${items.length}`}
                className="divide-line divide-y motion-safe:animate-[admin-fade_400ms_ease-out]"
              >
                {items.map((item) => (
                  <PersonRow key={item.id} item={item} mode={mode} />
                ))}
              </tbody>
            </table>
          </div>
        </AnimatedHeight>
      ) : (
        <Empty title={emptyTitle} />
      )}
      <Pagination page={page} pages={totalPages} onChange={setPage} />
    </div>
  );
}

const cell = 'px-4 py-3 align-top break-words';
const muted = (value: string | null) => value || <span className="text-ink-muted">—</span>;

function PersonRow({ item, mode }: { item: Registration; mode: Mode }) {
  const checkIn = item.checkin?.checkedInAt;
  const checkOut = item.checkin?.checkedOutAt;
  return (
    <tr>
      <td className={`${cell} font-semibold`}>{item.fullName}</td>
      <td className={`${cell} break-all`}>{item.email}</td>
      <td className={`${cell}`}>{muted(item.phone)}</td>
      <td className={cell}>{muted(item.attendeeRole)}</td>
      <td className={cell}>{muted(item.organization)}</td>
      {mode === 'attended' ? (
        <>
          <td className={`${cell}`}>{checkIn ? formatDate(checkIn, true) : muted(null)}</td>
          <td className={`${cell}`}>{checkOut ? formatDate(checkOut, true) : muted(null)}</td>
        </>
      ) : (
        <td className={`${cell}`}>{formatDate(item.createdAt, true)}</td>
      )}
    </tr>
  );
}
