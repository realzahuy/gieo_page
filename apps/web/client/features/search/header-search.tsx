'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CalendarDays, FolderKanban, Newspaper, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@gieo/ui';
import { api } from '@/lib/api';
import type { SearchResults } from '@/client/types/content';

type Status = 'idle' | 'loading' | 'done' | 'error';
const MIN_QUERY = 2;

/**
 * Inline header search. The field grows out of the header's search button while the
 * navigation fades back; live results drop down beneath it once two characters are typed. Escape or a click outside
 * collapses it and returns focus to the button.
 */
export function HeaderSearch({
  open,
  onClose,
  returnFocus,
}: {
  open: boolean;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [results, setResults] = useState<SearchResults | null>(null);
  const trimmed = query.trim();

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || trimmed.length < MIN_QUERY) {
      setStatus('idle');
      setResults(null);
      return;
    }
    const controller = new AbortController();
    setStatus('loading');
    const timer = window.setTimeout(async () => {
      try {
        const data = await api<SearchResults>(`/public/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        setResults(data);
        setStatus('done');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }, 220);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, trimmed]);

  function close() {
    onClose();
    returnFocus.current?.focus();
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  const groups = results
    ? [
        {
          label: 'Dự án',
          icon: FolderKanban,
          items: results.projects.map((item) => ({
            key: item.id,
            title: item.name,
            meta: item.field ?? 'Dự án GIEO',
            href: `/projects/${item.slug}`,
          })),
        },
        {
          label: 'Sự kiện',
          icon: CalendarDays,
          items: results.events.map((item) => ({
            key: item.id,
            title: item.title,
            meta: item.venue ?? 'Sự kiện GIEO',
            href: `/events/${item.slug}`,
          })),
        },
        {
          label: 'Tin tức',
          icon: Newspaper,
          items: results.posts.map((item) => ({
            key: item.id,
            title: item.title,
            meta: item.sapo,
            href: `/news/${item.slug}`,
          })),
        },
      ].filter((group) => group.items.length)
    : [];

  return (
    <div
      ref={root}
      className={cn(
        'ease-gentle absolute top-1/2 right-2 z-10 -translate-y-1/2 duration-500',
        // Visibility switches instantly on open (so the field can take focus) and only
        // after the collapse animation on close.
        open
          ? 'visible w-[calc(100%-1rem)] opacity-100 transition-[width,opacity] sm:w-[min(46rem,calc(100%-11rem))]'
          : 'invisible w-11 opacity-0 transition-[width,opacity,visibility]',
      )}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
      }}
    >
      <form
        role="search"
        onSubmit={submit}
        className="border-brand-600 flex h-11 items-center gap-3 rounded-full border bg-white pr-1 pl-4 shadow-[0_0_0_4px_rgb(0_127_104/0.12)]"
      >
        <Search size={18} className="text-brand-600" aria-hidden="true" />
        <input
          ref={input}
          type="search"
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Tìm dự án, sự kiện, câu chuyện…"
          aria-label="Tìm kiếm trên GIEO"
          autoComplete="off"
          enterKeyHint="search"
          tabIndex={open ? 0 : -1}
          className="text-body text-ink placeholder:text-ink-muted h-full min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="button"
          onClick={close}
          tabIndex={open ? 0 : -1}
          className="bg-brand-50 text-ink hover:bg-brand-100 grid size-9 place-items-center rounded-full transition-colors duration-300"
          aria-label="Đóng tìm kiếm"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </form>

      {open && trimmed.length >= MIN_QUERY ? (
        <div className="rounded-card border-line shadow-float absolute inset-x-0 top-[calc(100%+0.75rem)] max-h-[min(70svh,34rem)] overflow-y-auto overscroll-contain border bg-white p-5 motion-safe:animate-[rise-in_400ms_var(--ease-gentle)]">
          <div aria-live="polite">
            {status === 'loading' || status === 'idle' ? (
              <p className="text-ink-muted flex items-center gap-3 py-2">
                <span
                  className="border-brand-600 size-4 animate-spin rounded-full border-2 border-r-transparent"
                  aria-hidden="true"
                />
                Đang tìm kiếm…
              </p>
            ) : status === 'error' ? (
              <p className="text-ink-muted py-2">
                Không thể tải kết quả lúc này. Nhấn Enter để mở trang tìm kiếm.
              </p>
            ) : groups.length === 0 ? (
              <p className="text-ink-muted py-2">
                Không tìm thấy nội dung phù hợp cho “{trimmed}”.
              </p>
            ) : (
              <div className="grid gap-5">
                {groups.map((group) => (
                  <section key={group.label}>
                    <h3 className="text-label text-ink-muted mb-2 flex items-center gap-2 uppercase">
                      <group.icon size={15} aria-hidden="true" />
                      {group.label}
                    </h3>
                    <ul>
                      {group.items.slice(0, 4).map((item) => (
                        <li key={item.key}>
                          <Link
                            href={item.href}
                            onClick={onClose}
                            className="hover:bg-brand-50 focus-visible:bg-brand-50 -mx-3 grid gap-0.5 rounded-lg p-3 transition-colors duration-300"
                          >
                            <strong className="text-ink font-semibold">{item.title}</strong>
                            <span className="text-small text-ink-muted truncate">{item.meta}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </div>
          <Link
            href={`/search?q=${encodeURIComponent(trimmed)}`}
            onClick={onClose}
            className="border-line text-brand-800 hover:bg-brand-50 -mx-5 mt-4 -mb-5 flex min-h-13 items-center justify-center gap-2 border-t font-semibold transition-colors duration-300"
          >
            Xem toàn bộ kết quả
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
