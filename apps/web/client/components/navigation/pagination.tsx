import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Paginated } from '@/client/types/content';

const control =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full font-medium tabular-nums transition-colors duration-300 hover:bg-brand-100';

/** Numbered pagination with a compact window around the current page. */
export function Pagination({
  pagination,
  params,
}: {
  pagination: Paginated<unknown>['pagination'];
  params: URLSearchParams;
}) {
  const { page, totalPages } = pagination;
  if (totalPages <= 1) return null;
  const href = (target: number) => {
    const next = new URLSearchParams(params);
    if (target === 1) next.delete('page');
    else next.set('page', String(target));
    const query = next.toString();
    return query ? `?${query}` : '?';
  };
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (value) => value === 1 || value === totalPages || Math.abs(value - page) <= 1,
  );

  return (
    <nav
      className="border-line mt-[clamp(2rem,1.5rem+2vw,3rem)] flex items-center justify-between gap-3 border-t pt-5"
      aria-label="Phân trang"
    >
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${control} border-line border px-4`} rel="prev">
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Trước</span>
        </Link>
      ) : (
        <span />
      )}
      <ol className="flex flex-wrap items-center justify-center gap-1">
        {pages.map((value, index) => (
          <li key={value} className="flex items-center">
            {index > 0 && value - pages[index - 1]! > 1 ? (
              <span className="text-ink-muted px-1" aria-hidden="true">
                …
              </span>
            ) : null}
            <Link
              href={href(value)}
              className={`${control} aria-[current=page]:bg-brand-900 aria-[current=page]:text-white`}
              aria-current={value === page ? 'page' : undefined}
              aria-label={`Trang ${value}`}
            >
              {value}
            </Link>
          </li>
        ))}
      </ol>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={`${control} border-line border px-4`} rel="next">
          <span>Sau</span>
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
