export type Section = {
  id: string;
  key: string;
  type: string;
  eyebrow: string | null;
  title: string | null;
  content: Record<string, any>;
  mediaUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  sortOrder: number;
  isVisible: boolean;
};

export type CmsPage = {
  id: string;
  key: string;
  slug: string;
  title: string;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  sections: Section[];
};

export type Project = {
  id: string;
  code: string;
  slug: string;
  name: string;
  summary: string;
  content: string;
  field: string | null;
  status: string;
  roleOfGieo: string | null;
  coverImageUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
  registrationOpen: boolean;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  sapo: string;
  content?: string;
  coverImageUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
  author?: { fullName: string };
  categories?: Array<{ category: { name: string; slug: string } }>;
};

export type GieoEvent = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content?: string;
  venue: string | null;
  province: string | null;
  startsAt: string | null;
  endsAt: string | null;
  registrationDeadline: string | null;
  capacity: number | null;
  guestAllowed: boolean;
  category?: { name: string } | null;
  _count?: { registrations: number };
};

export type PublicMember = {
  memberCode: string;
  expertise: string | null;
  publicBio: string | null;
  avatarUrl: string | null;
  province: string | null;
  user: { fullName: string };
  groups: Array<{ title: string | null; group: { name: string; code?: string } }>;
};

export type Pagination = { page: number; limit: number; total: number; totalPages: number };
