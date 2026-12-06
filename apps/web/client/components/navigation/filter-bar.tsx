import { FilterSelect } from './filter-select';
import { LiveSearch } from './live-search';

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
 * URL-driven toolbar: result count on the left; dropdown filters and search on the right.
 * Every state is a shareable link and search submits as a GET form.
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
  const keyword = params.get('q');

  return (
    <div
      className="border-line relative z-20 mb-[clamp(1.5rem,1.25rem+1.5vw,2.5rem)] flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-b pb-5"
      data-reveal
    >
      <div className="text-small text-ink-muted">
        <p aria-live="polite">
          <strong className="text-ink">{total.toLocaleString('vi-VN')}</strong> kết quả
          {keyword ? <> cho “{keyword}”</> : null}
        </p>
      </div>

      <div className="grid w-full gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
        {groups.map((group) => {
          const current = params.get(group.name) ?? '';
          const options = [{ value: '', label: group.allLabel ?? 'Tất cả' }, ...group.options];
          return (
            <FilterSelect
              key={group.name}
              label={group.label}
              options={options.map((option) => ({
                label: option.label,
                href: withParam(basePath, params, group.name, option.value),
                current: current === option.value,
              }))}
            />
          );
        })}

        {search ? (
          <LiveSearch
            query={keyword ?? ''}
            params={params.toString()}
            placeholder={search.placeholder}
            className="border-line-strong focus-within:border-brand-600 flex min-h-11 items-center gap-2 rounded-full border bg-white pr-2 pl-4 transition-[border-color,box-shadow] duration-300 focus-within:shadow-[0_0_0_4px_rgb(0_127_104/0.14)] sm:w-[clamp(14rem,22vw,20rem)]"
            inputClassName="text-small min-h-10"
          />
        ) : null}
      </div>
    </div>
  );
}
