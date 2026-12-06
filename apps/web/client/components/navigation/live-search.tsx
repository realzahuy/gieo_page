'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@gieo/ui';
import { SEARCH_DEBOUNCE_MS } from '@/client/lib/search';

/**
 * Search field that updates the `q` URL parameter as the visitor types (debounced), so
 * results refresh without pressing Enter. It stays a GET form, so Enter and no-JS still work.
 * Other query parameters are kept; pagination resets.
 */
export function LiveSearch({
  query,
  params,
  placeholder,
  label = placeholder,
  minLength = 1,
  className,
  inputClassName,
  iconSize = 18,
}: {
  /** Current `q` value from the URL. */
  query: string;
  /** Current query string, used to keep the other filters. */
  params: string;
  placeholder: string;
  label?: string | undefined;
  /** Shortest keyword that triggers a search; shorter input clears it. */
  minLength?: number | undefined;
  className?: string | undefined;
  inputClassName?: string | undefined;
  iconSize?: number | undefined;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(query);
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);

  // Follow the URL when it changes from elsewhere (back/forward, a filter link).
  useEffect(() => {
    setValue((current) => (current.trim() === query ? current : query));
  }, [query]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function navigate(raw: string) {
    window.clearTimeout(timer.current);
    const keyword = raw.trim();
    const next = new URLSearchParams(params);
    if (keyword.length >= minLength) next.set('q', keyword);
    else next.delete('q');
    next.delete('page');
    if ((next.get('q') ?? '') === query) return;
    const search = next.toString();
    startTransition(() => {
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    });
  }

  function change(next: string) {
    setValue(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => navigate(next), SEARCH_DEBOUNCE_MS);
  }

  return (
    <form
      role="search"
      action={pathname}
      onSubmit={(event) => {
        event.preventDefault();
        navigate(value);
      }}
      className={className}
    >
      {pending ? (
        <span
          className="border-brand-600 size-4 shrink-0 animate-spin rounded-full border-2 border-r-transparent"
          aria-hidden="true"
        />
      ) : (
        <Search size={iconSize} aria-hidden="true" className="text-brand-600 shrink-0" />
      )}
      <input
        ref={input}
        type="search"
        name="q"
        value={value}
        onChange={(event) => change(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        enterKeyHint="search"
        className={cn(
          'text-ink placeholder:text-ink-muted min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden',
          inputClassName,
        )}
      />
      {[...new URLSearchParams(params)]
        .filter(([name]) => name !== 'q' && name !== 'page')
        .map(([name, param]) => (
          <input key={name} type="hidden" name={name} value={param} />
        ))}
      {value ? (
        <button
          type="button"
          onClick={() => {
            setValue('');
            navigate('');
            input.current?.focus();
          }}
          aria-label="Xóa từ khóa"
          className="text-ink hover:bg-ink grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:text-white"
        >
          <X size={16} strokeWidth={2.5} aria-hidden="true" />
        </button>
      ) : null}
    </form>
  );
}
