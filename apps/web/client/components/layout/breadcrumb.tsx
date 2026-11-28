import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { absoluteUrl } from '@/client/lib/seo';

export type Crumb = { label: string; href?: string };

const item = 'inline-block max-w-[28ch] truncate py-2.5';

/** Breadcrumb trail with BreadcrumbList structured data. */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  const trail: Crumb[] = [{ label: 'Trang chủ', href: '/' }, ...items];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      ...(crumb.href ? { item: absoluteUrl(crumb.href) } : {}),
    })),
  };
  return (
    <nav aria-label="Đường dẫn">
      <ol className="text-micro flex flex-wrap items-center gap-1">
        {trail.map((crumb, index) => (
          <li key={`${crumb.label}-${index}`} className="inline-flex min-w-0 items-center gap-1">
            {index > 0 ? (
              <ChevronRight size={14} aria-hidden="true" className="opacity-50" />
            ) : null}
            {crumb.href && index < trail.length - 1 ? (
              <Link
                href={crumb.href}
                className={`${item} underline-offset-4 opacity-75 transition-opacity duration-300 hover:underline hover:opacity-100`}
              >
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page" className={`${item} font-semibold`}>
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    </nav>
  );
}
