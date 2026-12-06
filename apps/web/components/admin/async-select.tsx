'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@gieo/ui';
import { DropdownChevron, DropdownMenu } from '@/client/components/ui/dropdown';
import styles from '@/client/components/ui/dropdown.module.css';
import { SEARCH_DEBOUNCE_MS } from '@/client/lib/search';
import { api, ApiError } from '@/lib/api';
import { Field } from './fields';
import { Spinner } from './ui';

export type Option = { value: string; label: string };

/** Maps an `/admin/events` row to an option. */
export const eventOption = (item: { id: string; title: string }): Option => ({
  value: item.id,
  label: item.title,
});

type Page = { items: any[]; pagination: { page: number; totalPages: number } };

const PAGE_SIZE = 20;

/**
 * Select that searches an Admin list endpoint as you type and loads more rows on scroll, for
 * lists too long to put in a plain <select>. `endpoint` must accept `q`, `page` and `limit`.
 */
export function AsyncSelectField({
  label,
  required,
  error: fieldError,
  value,
  onChange,
  endpoint,
  toOption,
  placeholder = 'Gõ để tìm',
}: {
  label: string;
  required?: boolean;
  error?: string | undefined;
  value: Option | null;
  onChange: (option: Option | null) => void;
  endpoint: string;
  toOption: (item: any) => Option;
  placeholder?: string;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<Option[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLLIElement>(null);
  const toOptionRef = useRef(toOption);
  useEffect(() => {
    toOptionRef.current = toOption;
  }, [toOption]);

  // Debounce typing into the query that drives the request; a new search starts at page 1.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = text.trim();
      if (next === query) return;
      setQuery(next);
      setPage(1);
      setActive(-1);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [text, query]);

  // Load one page; page 1 replaces the list, later pages append. Stale responses are ignored.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    if (query) params.set('q', query);
    api<Page>(`${endpoint}${endpoint.includes('?') ? '&' : '?'}${params}`)
      .then((result) => {
        if (cancelled) return;
        const next = result.items.map((item) => toOptionRef.current(item));
        setOptions((current) => (page === 1 ? next : [...current, ...next]));
        setHasMore(result.pagination.page < result.pagination.totalPages);
      })
      .catch((reason) => {
        if (!cancelled)
          setError(reason instanceof ApiError ? reason.message : 'Không tải được danh sách.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, query, page, endpoint]);

  // Load the next page when the end of the list scrolls into view.
  useEffect(() => {
    const target = sentinel.current;
    if (!open || !target || !hasMore || loading) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setPage((current) => current + 1);
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [open, hasMore, loading, options.length]);

  function openList() {
    if (open) return;
    setText('');
    setQuery('');
    setPage(1);
    setActive(-1);
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setText('');
  }

  function choose(option: Option) {
    onChange(option);
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return openList();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => Math.max(0, Math.min(options.length - 1, current + step)));
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      const option = options[active];
      if (option) choose(option);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  useEffect(() => {
    if (active < 0) return;
    document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, id]);

  return (
    <Field label={label} required={required} error={fieldError} id={id}>
      <div
        ref={root}
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) close();
        }}
      >
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-required={required}
          aria-invalid={fieldError ? true : undefined}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${id}-option-${active}` : undefined}
          autoComplete="off"
          required={required && !value}
          value={open ? text : (value?.label ?? '')}
          placeholder={open ? placeholder : 'Chọn'}
          onFocus={openList}
          onClick={openList}
          onChange={(event) => {
            if (!open) openList();
            setText(event.target.value);
          }}
          onKeyDown={onKeyDown}
          className={cn(styles.trigger, styles.search, 'truncate')}
        />
        <div className="text-ink-muted pointer-events-none absolute inset-y-0 right-3 flex items-center gap-1.5">
          {value && !open ? (
            <button
              type="button"
              aria-label="Bỏ chọn"
              onClick={() => onChange(null)}
              className="hover:text-ink pointer-events-auto"
            >
              <X size={15} aria-hidden="true" />
            </button>
          ) : null}
          <DropdownChevron open={open} />
        </div>
        {open ? (
          <DropdownMenu
            anchor={root}
            onDismiss={close}
            id={listId}
            role="listbox"
            aria-label={label}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={option.value === value?.value}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
                data-selected={option.value === value?.value}
                data-active={index === active}
                className={cn(styles.option, 'cursor-pointer')}
              >
                {option.label}
                {option.value === value?.value ? <Check size={16} aria-hidden="true" /> : null}
              </li>
            ))}
            {hasMore ? <li ref={sentinel} aria-hidden="true" className="h-px" /> : null}
            {loading ? (
              <li className="text-ink-muted flex justify-center py-2.5" aria-label="Đang tải">
                <Spinner />
              </li>
            ) : null}
            {!loading && error ? (
              <li className="text-small text-danger px-3 py-2">{error}</li>
            ) : null}
            {!loading && !error && !options.length ? (
              <li className="text-small text-ink-muted px-3 py-2">Không có kết quả</li>
            ) : null}
          </DropdownMenu>
        ) : null}
      </div>
    </Field>
  );
}

/** Resolves the selected record label when the form only stores its ID. */
export function AsyncRecordSelect<T>({
  endpoint,
  toOption,
  label,
  value,
  onChange,
  required,
  error,
}: {
  endpoint: string;
  toOption: (record: T) => Option;
  label: string;
  value: string;
  onChange: (id: string | null) => void;
  required?: boolean | undefined;
  error?: string | undefined;
}) {
  const [selected, setSelected] = useState<Option | null>(null);
  useEffect(() => {
    if (!value) return setSelected(null);
    if (selected?.value === value) return;
    let cancelled = false;
    api<T>(`${endpoint}/${encodeURIComponent(value)}`)
      .then((item) => !cancelled && setSelected(toOption(item)))
      .catch(() => !cancelled && setSelected({ value, label: value }));
    return () => {
      cancelled = true;
    };
  }, [value, selected?.value, endpoint, toOption]);

  return (
    <AsyncSelectField
      label={label}
      required={required === true}
      error={error}
      endpoint={endpoint}
      toOption={toOption}
      value={selected}
      onChange={(option) => {
        setSelected(option);
        onChange(option?.value ?? null);
      }}
    />
  );
}
