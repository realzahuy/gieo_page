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
  Paginated,
  Post,
  PostDetail,
  Project,
  ProjectDetail,
  PublicMember,
  SearchResults,
  Verification,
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

export const getPage = cache((key: string) =>
  orNotFound(serverApi<CmsPage>(`/public/pages/${key}`)),
);

/** Optional page lookup: returns null instead of a 404 when a page is unpublished. */
export const findPage = cache(async (key: string) => {
  try {
    return await serverApi<CmsPage>(`/public/pages/${key}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});

export const listProjects = (query: URLSearchParams) =>
  serverApi<Paginated<Project>>(`/public/projects?${query}`);

export const listPosts = (query: URLSearchParams) =>
  serverApi<Paginated<Post> & { categories: Category[] }>(`/public/posts?${query}`);

export const listEvents = (query: URLSearchParams) =>
  serverApi<Paginated<GieoEvent> & { categories: Category[] }>(`/public/events?${query}`);

export const listMembers = (query: URLSearchParams) =>
  serverApi<Paginated<PublicMember> & { groups: Array<{ code: string; name: string }> }>(
    `/public/members?${query}`,
  );

export const getProject = cache((slug: string) =>
  orNotFound(serverApi<ProjectDetail>(`/public/projects/${encodeURIComponent(slug)}`)),
);

export const getPost = cache((slug: string) =>
  orNotFound(serverApi<PostDetail>(`/public/posts/${encodeURIComponent(slug)}`)),
);

export const getEvent = cache((slug: string) =>
  orNotFound(serverApi<EventDetail>(`/public/events/${encodeURIComponent(slug)}`)),
);

export const getMember = cache((code: string) =>
  orNotFound(serverApi<MemberDetail>(`/public/members/${encodeURIComponent(code)}`)),
);

export const search = (query: string) =>
  serverApi<SearchResults>(`/public/search?q=${encodeURIComponent(query)}`);

export async function getVerification(token: string): Promise<Verification> {
  try {
    return await serverApi<NonNullable<Verification>>(
      `/public/verify/${encodeURIComponent(token)}`,
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
