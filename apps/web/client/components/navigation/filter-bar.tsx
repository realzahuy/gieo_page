import Link from 'next/link';
import { RotateCcw, Search } from 'lucide-react';

export type FilterOption = { value: string; label: string };
export type FilterGroup = {
  name: string;
  label: string;
  options: FilterOption[];
  allLabel?: string;
};

function withParam(basePath: string, params: URLSearchParams, name: string, value: string) {
  const next = new URLSearchParams(params);
  if (value) next.set(name, value);
  else next.delete(name);
  next.delete('page');
  const query = next.toString();
  return query ? `${basePath}?${query}` : basePath;
}

/**
 * URL-driven filters: every state is a shareable link, works without JavaScript and keeps
 * the browser history meaningful. Search submits as a GET form.
 */
export function FilterBar({
  basePath,
  params,
  total,
  search,
  groups,
}: {
  basePath: string;
  params: URLSearchParams;
  total: number;
  search?: { placeholder: string } | undefined;
  groups: FilterGroup[];
}) {
  const names = ['q', ...groups.map((group) => group.name)];
  const active = names.some((name) => params.get(name));
  const reset = new URLSearchParams(params);
  names.forEach((name) => reset.delete(name));
  reset.delete('page');
  const keyword = params.get('q');

  return (
    <div
      className="rounded-card border-line mb-[clamp(1.5rem,1.25rem+1.5vw,2.5rem)] grid gap-4 border bg-white p-[clamp(1rem,0.75rem+1.2vw,1.75rem)]"
      data-reveal
    >
      {search ? (
        <form
          className="border-line-strong bg-brand-50 focus-within:border-brand-600 flex items-center gap-3 rounded-full border py-1.5 pr-1.5 pl-4 transition-[border-color,box-shadow] duration-300 focus-within:shadow-[0_0_0_4px_rgb(0_127_104/0.14)]"
          role="search"
          action={basePath}
        >
          <Search size={20} aria-hidden="true" className="text-brand-600" />
          <input
            type="search"
            name="q"
            defaultValue={keyword ?? ''}
            placeholder={search.placeholder}
            aria-label={search.placeholder}
            className="text-ink placeholder:text-ink-muted min-h-11 min-w-0 flex-1 bg-transparent text-base outline-none"
          />
          {groups.map((group) =>
            params.get(group.name) ? (
              <input
                key={group.name}
                type="hidden"
                name={group.name}
                value={params.get(group.name) ?? ''}
              />
            ) : null,
          )}
          <button
            type="submit"
            className="bg-brand-600 hover:bg-brand-900 min-h-11 rounded-full px-6 font-semibold text-white transition-colors duration-500"
          >
            Tìm
          </button>
        </form>
      ) : null}

      {groups.map((group) => {
        const current = params.get(group.name) ?? '';
        const options = [{ value: '', label: group.allLabel ?? 'Tất cả' }, ...group.options];
        return (
          <div
            key={group.name}
            className="grid gap-2 md:grid-cols-[7.5rem_minmax(0,1fr)] md:items-center"
          >
            <span className="text-label text-ink-muted uppercase" id={`filter-${group.name}`}>
              {group.label}
            </span>
            {/* Chips scroll horizontally on small screens instead of wrapping into tall stacks. */}
            <nav
              aria-labelledby={`filter-${group.name}`}
              className="-mx-2 [scrollbar-width:none] overflow-x-auto mask-[linear-gradient(90deg,transparent_0,#000_0.5rem,#000_calc(100%-1.5rem),transparent)] px-2 py-1 lg:overflow-visible lg:mask-none"
            >
              <ul className="flex w-max gap-2 lg:w-auto lg:flex-wrap">
                {options.map((option) => (
                  <li key={option.value || 'all'}>
                    <Link
                      href={withParam(basePath, params, group.name, option.value)}
                      aria-current={current === option.value ? 'true' : undefined}
                      scroll={false}
                      className="border-line text-small text-ink-soft hover:border-brand-600 hover:text-ink aria-[current=true]:border-brand-900 aria-[current=true]:bg-brand-900 inline-flex min-h-10 items-center rounded-full border px-4 whitespace-nowrap transition-colors duration-300 aria-[current=true]:text-white"
                    >
                      {option.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        );
      })}

      <div className="border-line text-small text-ink-muted flex flex-wrap items-center justify-between gap-3 border-t pt-3">
        <p aria-live="polite">
          <strong className="text-ink">{total.toLocaleString('vi-VN')}</strong> kết quả
          {keyword ? <> cho “{keyword}”</> : null}
        </p>
        {active ? (
          <Link
            href={reset.toString() ? `${basePath}?${reset}` : basePath}
            scroll={false}
            className="text-brand-800 inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          >
            <RotateCcw size={14} aria-hidden="true" />
            Đặt lại bộ lọc
          </Link>
        ) : null}
      </div>
    </div>
  );
}
