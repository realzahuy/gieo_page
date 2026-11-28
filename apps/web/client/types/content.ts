import type { CmsPage, GieoEvent, Post, Project, PublicMember } from '@/lib/types';

export type { CmsPage, GieoEvent, Post, Project, PublicMember, Section } from '@/lib/types';
export type { NavigationItem, PublicLayout } from '@/lib/layout';

export type Category = { name: string; slug: string };

export type Partner = {
  id: string;
  name: string;
  logoUrl: string | null;
  websiteUrl?: string | null | undefined;
};

export type HomeStats = {
  members: number;
  projects: number;
  completedEvents: number;
  approvedHours: number;
  chapters: number;
};

export type HomeData = {
  page: CmsPage;
  projects: Project[];
  events: GieoEvent[];
  members: PublicMember[];
  posts: Post[];
  partners: Partner[];
  stats: HomeStats;
};

export type Milestone = {
  id: string;
  title: string;
  description: string | null;
  dueAt: string | null;
  completedAt: string | null;
};

export type ProjectDetail = Project & {
  seoTitle?: string | null | undefined;
  seoDescription?: string | null | undefined;
  milestones: Milestone[];
  events: GieoEvent[];
  posts: Array<{ post: Post }>;
};

export type PostDetail = Omit<Post, 'categories'> & {
  content: string;
  seoTitle?: string | null | undefined;
  seoDescription?: string | null | undefined;
  sourceUrl?: string | null | undefined;
  sourceName?: string | null | undefined;
  author: { fullName: string };
  categories: Array<{ categoryId: string; category: Category }>;
  related: Post[];
};

export type EventDetail = GieoEvent & {
  content: string;
  seoTitle?: string | null | undefined;
  seoDescription?: string | null | undefined;
  coverImageUrl?: string | null | undefined;
  project?: { name: string; slug: string } | null | undefined;
  _count: { registrations: number };
};

export type MemberDetail = PublicMember & { joinedAt: string | null };

export type Paginated<T> = {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type SearchResults = { projects: Project[]; events: GieoEvent[]; posts: Post[] };

export type Verification = {
  valid: boolean;
  type: 'MEMBER' | 'CERTIFICATE';
  status: string;
  code: string;
  fullName: string;
  title?: string | null | undefined;
  issuedAt?: string | null | undefined;
} | null;
