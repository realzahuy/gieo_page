import { cache } from 'react';
import { notFound } from 'next/navigation';
import { ApiError, serverApi } from '@/lib/api';
import { getPublicLayout } from '@/lib/layout';
import type {
  Category,
  CmsPage,
  EventDetail,
  GieoEvent,
  HomeData,
  MemberDetail,
  PageSlug,
  Paginated,
  Post,
  PostDetail,
  Project,
  ProjectDetail,
  PublicMember,
  SearchResults,
} from '@/client/types/content';

/**
 * Server-side data access for the public Client website. All requests go to the existing
 * `/api/v1/public/*` endpoints; `cache` de-duplicates identical calls made while rendering
 * one request (e.g. metadata + page body).
 */

async function orNotFound<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export const getLayout = cache(getPublicLayout);

export const getHome = cache(() => serverApi<HomeData>('/public/home'));

const fetchPage = cache((slug: PageSlug) =>
  orNotFound(serverApi<CmsPage>(`/public/pages/${slug}`)),
);

/** Public page by slug; renders the 404 page while it is not public. */
export function getPage<S extends PageSlug>(slug: S) {
  return fetchPage(slug) as Promise<CmsPage<S>>;
}

type CategorizedList<T> = Paginated<T> & {
  categories: Category[];
  selectedCategoryId: string | null;
};

export const listProjects = (query: URLSearchParams) =>
  serverApi<CategorizedList<Project>>(`/public/projects?${query}`);

export const listPosts = (query: URLSearchParams) =>
  serverApi<CategorizedList<Post>>(`/public/posts?${query}`);

export const listEvents = (query: URLSearchParams) =>
  serverApi<CategorizedList<GieoEvent>>(`/public/events?${query}`);

export const listMembers = (query: URLSearchParams) =>
  serverApi<Paginated<PublicMember> & { groups: Array<{ code: string; name: string }> }>(
    `/public/members?${query}`,
  );

export const getProject = cache((slug: string) =>
  orNotFound(serverApi<ProjectDetail>(`/public/projects/${encodeURIComponent(slug)}`)),
);

export const findPost = cache(async (slug: string): Promise<PostDetail | null> => {
  try {
    return await serverApi<PostDetail>(`/public/posts/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});

export async function getPost(slug: string) {
  return (await findPost(slug)) ?? notFound();
}

export const getEvent = cache((slug: string) =>
  orNotFound(serverApi<EventDetail>(`/public/events/${encodeURIComponent(slug)}`)),
);

export const getMember = cache((code: string) =>
  orNotFound(serverApi<MemberDetail>(`/public/members/${encodeURIComponent(code)}`)),
);

export const search = (query: string) =>
  serverApi<SearchResults>(`/public/search?q=${encodeURIComponent(query)}`);
