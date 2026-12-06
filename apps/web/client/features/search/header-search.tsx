'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@gieo/ui';
import { api } from '@/lib/api';
import { SEARCH_DEBOUNCE_MS } from '@/client/lib/search';
import type { SearchResults } from '@/client/types/content';

type Status = 'idle' | 'loading' | 'done' | 'error';
const MIN_QUERY = 1;

/**
 * Inline header search. The field fades in over the header while the navigation fades
 * back; live results drop down beneath it as soon as something is typed. Escape or a click outside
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
    // Closing (X, Escape, click outside, navigation) always starts the next search fresh,
    // so old results never pop up while the field is opening again.
    if (!open) {
      setQuery('');
      return;
    }
    input.current?.focus({ preventScroll: true });
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      // The header's search button toggles the field itself.
      if (root.current?.contains(target) || returnFocus.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open, onClose, returnFocus]);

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
    }, SEARCH_DEBOUNCE_MS);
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
          items: results.projects.map((item) => ({
            key: item.id,
            title: item.name,
            meta: item.field ?? 'Dự án GIEO',
            href: `/projects/${item.slug}`,
          })),
        },
        {
          label: 'Sự kiện',
          items: results.events.map((item) => ({
            key: item.id,
            title: item.title,
            meta: item.venue ?? 'Sự kiện GIEO',
            href: `/events/${item.slug}`,
          })),
        },
        {
          label: 'Tin tức',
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
        // Phones: a bar below the header, leaving the logo in place. Larger screens: inline,
        // over the navigation.
        'absolute inset-x-0 top-[calc(100%+0.75rem)] z-10 sm:inset-x-auto sm:top-1/2 sm:right-2 sm:w-[min(32rem,calc(100%-11rem))] sm:-translate-y-1/2',
        // Stay visible until the closing slide has finished.
        open ? 'visible' : 'invisible transition-[visibility] delay-600',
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
        className={cn(
          // The field keeps its width; a clip-path slides it open from the search button
          // (right edge) to the left, so the header never reflows while it animates.
          'border-brand-600 flex h-11 items-center gap-3 rounded-full border bg-white pr-1 pl-4 shadow-[0_0_0_4px_rgb(0_127_104/0.12)] transition-[clip-path,opacity] [transition-duration:600ms,250ms] ease-[cubic-bezier(0.32,0.72,0,1)]',
          open
            ? 'opacity-100 [clip-path:inset(-6px_round_9999px)]'
            : 'opacity-0 [clip-path:inset(-6px_-6px_-6px_calc(100%_-_2.75rem)_round_9999px)]',
        )}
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
        <div className="rounded-card border-line shadow-float absolute inset-x-0 top-[calc(100%+0.75rem)] flex max-h-[min(70svh,34rem)] flex-col overflow-hidden border bg-white motion-safe:animate-[rise-in_250ms_ease-out]">
          {/* Only the results scroll; the card keeps its rounded corners and the footer link stays put. */}
          <div
            aria-live="polite"
            className="scrollbar-brand min-h-0 flex-1 overflow-y-auto overscroll-contain p-5"
          >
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
                    <h3 className="text-label text-ink-muted mb-2 uppercase">{group.label}</h3>
                    <ul>
                      {group.items.slice(0, 4).map((item) => (
                        <li key={item.key}>
                          <Link
                            href={item.href}
                            onClick={onClose}
                            className="group/result hover:bg-brand-100 focus-visible:bg-brand-100 -mx-3 grid gap-0.5 rounded-lg p-3 transition-colors duration-300"
                          >
                            <strong className="text-ink group-hover/result:text-brand-600 group-focus-visible/result:text-brand-600 font-semibold transition-colors duration-300">
                              {item.title}
                            </strong>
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
            className="border-line text-brand-800 flex min-h-13 shrink-0 items-center justify-center gap-2 border-t font-semibold underline-offset-4 transition-colors duration-300 hover:underline focus-visible:underline"
          >
            Xem toàn bộ kết quả
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
