import { z } from 'zod';

/**
 * Contract for the `Page.props` JSON document.
 *
 * Every public page is one `Page` row (`id`, `name`, `slug`, `props`). `props` holds the page's
 * editable content as named sections (`hero`, `intro`, `values`…). Repeatable content such as
 * cards, buttons or paragraphs is an array of small objects. The section order on screen is
 * fixed by the website; `hidden: true` takes a section off the page without deleting its copy.
 *
 * The API validates every write against the schema of the page's slug and rejects unknown
 * fields. Public news props replace the stored featured article ID with its slug.
 * Shared field names: `eyebrow`, `title`, `description`, `image`, `link`, `actions`, `items`.
 */

const message = 'Không được để trống.';

/** Plain text; surrounding whitespace is trimmed. Optional fields may be left empty. */
const text = z.string().trim();
const required = text.min(1, message);
const optional = text.optional();

/** Internal path (`/about`, `#section`), absolute http(s) URL or `mailto:` address. */
const href = required.refine(
  (value) => /^(\/|#|https?:\/\/|mailto:)/u.test(value),
  'Đường dẫn phải bắt đầu bằng /, #, http(s):// hoặc mailto:.',
);

/** Optional media URL saved for this section. */
const image = optional;

const hidden = z.boolean().optional();

const link = z.strictObject({ label: required, href });

/** Search engine and social sharing metadata. */
const seo = z.strictObject({ title: required, description: required, image });

/** Opening band of an inner page. */
const pageHero = z.strictObject({
  eyebrow: optional,
  title: required,
  description: optional,
  image,
});

/** Homepage block that lists records from another table (projects, events, news, members). */
const feed = z.strictObject({
  eyebrow: optional,
  title: required,
  /** How many records to show. */
  limit: z.int().min(1).max(24),
  /** Shown while nothing is published yet. */
  emptyMessage: required,
  link: link.optional(),
  hidden,
});

/** Closing invitation band. Links to `/register` are hidden while registration is closed. */
const cta = z.strictObject({
  eyebrow: optional,
  title: required,
  description: optional,
  actions: z.array(link).max(3),
  hidden,
});

/** Collection pages: intro band plus the message shown when no record matches. */
const listing = z.strictObject({ emptyMessage: required });

export const homeProps = z.strictObject({
  seo,
  hero: z.strictObject({
    title: required,
    description: optional,
    image,
    /** Up to two buttons; the first is the primary one. */
    actions: z.array(link).max(2),
  }),
  intro: z.strictObject({
    eyebrow: optional,
    title: required,
    paragraphs: z.array(required).min(1),
    image,
    link: link.optional(),
    hidden,
  }),
  pillars: z.strictObject({
    eyebrow: optional,
    title: required,
    description: optional,
    items: z
      .array(
        z.strictObject({ title: required, description: required, href: href.optional(), image }),
      )
      .min(1),
    hidden,
  }),
  /** Figures are counted live from the database; only the heading is editable. */
  stats: z.strictObject({ eyebrow: optional, title: required, link: link.optional(), hidden }),
  projects: feed,
  events: feed,
  members: feed,
  news: feed,
  partners: z.strictObject({ eyebrow: optional, title: required, emptyMessage: optional, hidden }),
});

export const aboutProps = z.strictObject({
  seo,
  hero: pageHero,
  story: z.strictObject({
    eyebrow: optional,
    title: required,
    paragraphs: z.array(required).min(1),
    image,
    hidden,
  }),
  vision: z.strictObject({
    eyebrow: optional,
    title: required,
    vision: required,
    mission: required,
    hidden,
  }),
  values: z.strictObject({
    eyebrow: optional,
    title: required,
    items: z.array(z.strictObject({ title: required, description: required })).min(1),
    hidden,
  }),
  /** The pillar list itself is shared with the homepage (`home.pillars.items`). */
  pillars: z.strictObject({ eyebrow: optional, title: required, hidden }),
  timeline: z.strictObject({
    eyebrow: optional,
    title: required,
    items: z
      .array(z.strictObject({ period: required, title: required, description: required }))
      .min(1),
    hidden,
  }),
  organization: z.strictObject({
    eyebrow: optional,
    title: required,
    description: optional,
    items: z.array(required).min(1),
    hidden,
  }),
  goals: z.strictObject({ eyebrow: optional, title: required, description: required, hidden }),
  cta,
});

export const listingProps = z.strictObject({ seo, hero: pageHero, listing });

const newsProps = listingProps.extend({ featuredPostId: z.uuid().optional() });

export const membersProps = z.strictObject({ seo, hero: pageHero, listing, cta });

export const contactProps = z.strictObject({
  seo,
  hero: pageHero,
  form: z.strictObject({
    title: required,
    successMessage: required,
  }),
});

export const pageSchemas = {
  home: homeProps,
  about: aboutProps,
  projects: listingProps,
  events: listingProps,
  news: newsProps,
  members: membersProps,
  contact: contactProps,
} as const;

export type PageSlug = keyof typeof pageSchemas;
export type PageProps<S extends PageSlug = PageSlug> = z.output<(typeof pageSchemas)[S]>;
export type PublicPageProps<S extends PageSlug = PageSlug> = S extends 'news'
  ? Omit<PageProps<'news'>, 'featuredPostId'> & { featuredPost: string | null }
  : PageProps<S>;
export type HomeProps = PageProps<'home'>;
export type AboutProps = PageProps<'about'>;
export type ListingProps = PageProps<'projects'>;
export type MembersProps = PageProps<'members'>;
export type ContactProps = PageProps<'contact'>;
export type PageLink = z.output<typeof link>;
export type PageSeo = z.output<typeof seo>;

export function isPageSlug(slug: string): slug is PageSlug {
  return Object.hasOwn(pageSchemas, slug);
}

export type PagePropsIssue = { path: string; message: string };

/** Validates `props` for a page. Unknown slugs and unknown fields are rejected. */
export function parsePageProps<S extends PageSlug>(
  slug: S,
  props: unknown,
): { success: true; data: PageProps<S> } | { success: false; issues: PagePropsIssue[] } {
  const result = pageSchemas[slug].safeParse(props);
  if (result.success) return { success: true, data: result.data as PageProps<S> };
  return {
    success: false,
    issues: result.error.issues.map((issue) => ({
      path: issue.path.map(String).join('.'),
      message: issue.message,
    })),
  };
}

/** JSON Schema of a page's props, for API consumers and editor tooling. */
export function pagePropsJsonSchema(slug: PageSlug) {
  return z.toJSONSchema(pageSchemas[slug]);
}

/** A page is public once it exists. `props` is kept for callers that pass the page record. */
export function isPagePublic(slug: string, _props?: unknown) {
  return isPageSlug(slug);
}

/** Public URL of a page. */
export function pagePath(slug: string) {
  return slug === 'home' ? '/' : `/${slug}`;
}
