import type { Metadata } from 'next';
import { SearchView } from '@/client/features/search/search-view';
import { search } from '@/client/services/public-api';
import type { SearchParams } from '@/lib/query';

export const metadata: Metadata = { title: 'Tìm kiếm', robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const values = await searchParams;
  const query = typeof values.q === 'string' ? values.q.trim() : '';
  const results = query.length >= 2 ? await search(query) : null;
  return <SearchView query={query} results={results} />;
}
