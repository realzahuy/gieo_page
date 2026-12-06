import type { Metadata } from 'next';
import type { CmsPage } from '@/client/types/content';

export const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/** Metadata for a CMS page from its `seo` props, with canonical URL and Open Graph defaults. */
export function cmsMetadata(page: CmsPage, path: string): Metadata {
  const { seo } = page.props;
  return entityMetadata({ title: seo.title, description: seo.description, path, image: seo.image });
}

export function entityMetadata({
  title,
  description,
  path,
  image,
  type = 'website',
}: {
  title: string;
  description?: string | null | undefined;
  path: string;
  image?: string | null | undefined;
  type?: 'website' | 'article' | undefined;
}): Metadata {
  return {
    title,
    description: description ?? undefined,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: description ?? undefined,
      url: path,
      type,
      locale: 'vi_VN',
      siteName: 'GIEO',
      images: image ? [image] : undefined,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description: description ?? undefined,
    },
  };
}

/** Serialises JSON-LD safely for an inline script tag. */
export function jsonLd(data: Record<string, unknown>) {
  return {
    __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c'),
  };
}

export const absoluteUrl = (path: string) => new URL(path, siteOrigin).toString();
