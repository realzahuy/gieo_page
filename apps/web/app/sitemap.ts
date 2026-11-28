import type { MetadataRoute } from 'next';
import { serverApi } from '@/lib/api';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await serverApi<{
    pages: Array<{ slug: string; key: string; updatedAt: string }>;
    projects: Array<{ slug: string; updatedAt: string }>;
    posts: Array<{ slug: string; updatedAt: string }>;
    events: Array<{ slug: string; updatedAt: string }>;
  }>('/public/sitemap');
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  return [
    ...data.pages.map((item) => ({
      url: `${origin}${item.key === 'home' ? '' : `/${item.slug}`}`,
      lastModified: item.updatedAt,
    })),
    ...data.projects.map((item) => ({
      url: `${origin}/projects/${item.slug}`,
      lastModified: item.updatedAt,
    })),
    ...data.posts.map((item) => ({
      url: `${origin}/news/${item.slug}`,
      lastModified: item.updatedAt,
    })),
    ...data.events.map((item) => ({
      url: `${origin}/events/${item.slug}`,
      lastModified: item.updatedAt,
    })),
  ];
}
