import type { PageSlug, PublicPageProps } from '@gieo/database/pages';

export type { PageLink, PageProps, PageSlug } from '@gieo/database/pages';

/** A public page as returned by `GET /public/pages/:slug`; `props` follows the page contract. */
export type CmsPage<S extends PageSlug = PageSlug> = {
  id: string;
  name: string;
  slug: S;
  props: PublicPageProps<S>;
  updatedAt: string;
};

export type Category = { id: string; name: string };

export type Project = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  content: string;
  field: string | null;
  category: Category | null;
  status: string;
  coverImageUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  sapo: string;
  content?: string;
  coverImageUrl: string | null;
  publishedAt: string;
  updatedAt: string;
  category: Category;
};

export type GieoEvent = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content?: string;
  coverImageUrl?: string | null | undefined;
  venue: string | null;
  startsAt: string | null;
  endsAt: string | null;
  capacity: number | null;
  category?: Category | null;
  _count?: { registrations: number };
};

export type PublicMember = {
  memberCode: string;
  expertise: string | null;
  publicBio: string | null;
  avatarUrl: string | null;
  province: string | null;
  fullName: string;
  groups: Array<{ title: string | null; group: { name: string; code?: string } }>;
};

export type Pagination = { page: number; limit: number; total: number; totalPages: number };
