import type { CmsPage, GieoEvent, Post, Project, PublicMember } from '@/lib/types';

export type {
  Category,
  CmsPage,
  GieoEvent,
  PageLink,
  PageProps,
  PageSlug,
  Post,
  Project,
  PublicMember,
} from '@/lib/types';
export type { FooterColumn, NavigationItem, PublicLayout, SiteSettings } from '@/lib/layout';

export type Partner = {
  id: string;
  name: string;
  logoUrl: string | null;
};

export type HomeStats = {
  members: number;
  projects: number;
  completedEvents: number;
};

export type HomeData = {
  page: CmsPage<'home'>;
  projects: Project[];
  events: GieoEvent[];
  members: PublicMember[];
  posts: Post[];
  partners: Partner[];
  stats: HomeStats;
};

export type ProjectDetail = Project & {
  updatedAt?: string | null | undefined;
  events: GieoEvent[];
};

export type PostDetail = Post & {
  content: string;
  related: Post[];
};

export type EventDetail = GieoEvent & {
  content: string;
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
