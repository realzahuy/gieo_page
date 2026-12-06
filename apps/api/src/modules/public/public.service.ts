import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  isPagePublic,
  pagePath,
  type PageProps,
  type PageSlug,
  type PublicPageProps,
  ProjectStatus,
} from '@gieo/database';
import { isUUID } from 'class-validator';
import * as QRCode from 'qrcode';
import { SecurityService } from '../../common/services/security.service.js';
import { MailerService } from '../../common/services/mailer.service.js';
import { environment } from '../../config/environment.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ContactDto, EventRegistrationDto } from './dto/public.dto.js';

const legacyProjectFields = new Map([
  ['heritage', 'Di sản văn hóa'],
  ['education', 'Giáo dục thế hệ trẻ'],
  ['arts', 'Nghệ thuật & sáng tạo'],
  ['environment', 'Môi trường & bền vững'],
  ['community', 'Trách nhiệm cộng đồng'],
]);

function findCategoryId(
  categories: Array<{ id: string; name: string }>,
  value: string | undefined,
) {
  if (!value) return undefined;
  return (
    categories.find((category) => category.id === value || category.name === value)?.id ??
    categories.find(
      ({ name }) =>
        name
          .normalize('NFD')
          .replace(/\p{Mark}/gu, '')
          .replace(/đ/giu, 'd')
          .toLowerCase()
          .replace(/[^a-z0-9]+/gu, '-')
          .replace(/^-+|-+$/gu, '') === value,
    )?.id
  );
}

function withProjectField<T extends { category: { name: string } | null }>(project: T) {
  return { ...project, field: project.category?.name ?? null };
}

/** Order of the pages in the site header. */
const HEADER_ORDER: PageSlug[] = [
  'home',
  'about',
  'projects',
  'members',
  'news',
  'events',
  'contact',
];

@Injectable()
export class PublicService {
  private readonly logger = new Logger(PublicService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly security: SecurityService,
    private readonly mailer: MailerService,
  ) {}

  /**
   * What every public page needs: the site settings, the header (the website's pages, in a fixed
   * order, named as in Admin › Trang) and the paths that are published.
   */
  async layout() {
    const [site, pages] = await Promise.all([
      this.prisma.siteSetting.findUnique({ where: { id: 1 }, omit: { id: true, updatedAt: true } }),
      this.prisma.page.findMany({ select: { slug: true, name: true, props: true } }),
    ]);
    if (!site)
      throw new NotFoundException({ code: 'SITE_NOT_SET', message: 'Chưa có cài đặt website.' });
    const published = pages.filter((page) => isPagePublic(page.slug, page.props));
    const rank = (slug: string) => {
      const index = HEADER_ORDER.indexOf(slug as PageSlug);
      return index < 0 ? HEADER_ORDER.length : index;
    };
    return {
      site,
      header: [...published]
        .sort((a, b) => rank(a.slug) - rank(b.slug))
        .map((page) => ({ label: page.name, href: pagePath(page.slug) })),
      publishedPaths: published.map((page) => pagePath(page.slug)),
    };
  }

  /** Public page by slug: `{ id, name, slug, props, updatedAt }`, props per its contract. */
  async page<S extends PageSlug>(slug: S) {
    const page = await this.prisma.page.findUnique({
      where: { slug },
      select: { id: true, name: true, slug: true, props: true, updatedAt: true },
    });
    if (!page || !isPagePublic(page.slug, page.props))
      throw new NotFoundException({
        code: 'PAGE_NOT_FOUND',
        message: 'Nội dung chưa được xuất bản.',
      });
    if (slug === 'news') {
      const { featuredPostId, ...newsProps } = (page.props ?? {}) as unknown as PageProps<'news'>;
      const featuredPost =
        featuredPostId && isUUID(featuredPostId)
          ? await this.prisma.news.findUnique({
              where: { id: featuredPostId },
              select: { slug: true },
            })
          : null;
      const props = { ...newsProps, featuredPost: featuredPost?.slug ?? null };
      return { ...page, slug, props: props as PublicPageProps<S> };
    }
    return { ...page, slug, props: page.props as unknown as PublicPageProps<S> };
  }

  async home() {
    const now = new Date();
    const page = await this.page('home');
    // Each feed section sets how many records it shows; hidden sections load nothing.
    const take = (section: { limit: number; hidden?: boolean | undefined } | undefined) =>
      section && !section.hidden ? section.limit : 0;
    const [projects, events, members, posts, partners, memberCount, projectCount, eventCount] =
      await Promise.all([
        this.prisma.project.findMany({
          include: { category: true },
          take: take(page.props.projects),
          orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        }),
        this.prisma.event.findMany({
          where: { startsAt: { gte: now } },
          take: take(page.props.events),
          orderBy: { startsAt: 'asc' },
        }),
        this.publicMembers(take(page.props.members)),
        this.prisma.news.findMany({
          take: take(page.props.news),
          include: { category: true },
          orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
        }),
        this.prisma.partner.findMany({ orderBy: { name: 'asc' } }),
        this.prisma.member.count({ where: { memberCode: { not: null } } }),
        this.prisma.project.count(),
        this.prisma.event.count({
          where: { endsAt: { lt: now } },
        }),
      ]);
    return {
      page,
      projects: projects.map(withProjectField),
      events,
      members,
      posts,
      partners,
      stats: {
        members: memberCount,
        projects: projectCount,
        completedEvents: eventCount,
      },
    };
  }

  async projects(query: Record<string, string>) {
    const { page, limit, skip, search } = this.pagination(query);
    const categories = await this.prisma.projectCategory.findMany({ orderBy: { name: 'asc' } });
    const field = query['field'];
    const categoryId = findCategoryId(
      categories,
      field && (legacyProjectFields.get(field) ?? field),
    );
    const status = Object.values(ProjectStatus).find((value) => value === query['status']);
    const where = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { summary: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(field ? { categoryId: { in: categoryId ? [categoryId] : [] } } : {}),
      ...(status ? { status } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        include: { category: true },
      }),
      this.prisma.project.count({ where }),
    ]);
    return {
      items: items.map(withProjectField),
      categories,
      selectedCategoryId: categoryId ?? null,
      pagination: this.pageMetadata(page, limit, total),
    };
  }

  async project(slug: string) {
    const item = await this.prisma.project.findUnique({
      where: { slug },
      include: {
        category: true,
        events: true,
      },
    });
    if (!item)
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Dự án không tồn tại.',
      });
    return withProjectField(item);
  }

  async posts(query: Record<string, string>) {
    const { page, limit, skip, search } = this.pagination(query);
    const categories = await this.prisma.newsCategory.findMany({ orderBy: { name: 'asc' } });
    const categoryId = findCategoryId(categories, query['category']);
    const where = {
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' as const } },
              { sapo: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(query['category'] ? { categoryId: { in: categoryId ? [categoryId] : [] } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.news.findMany({
        where,
        omit: { content: true },
        include: { category: true },
        skip,
        take: limit,
        orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      }),
      this.prisma.news.count({ where }),
    ]);
    return {
      items,
      categories,
      selectedCategoryId: categoryId ?? null,
      pagination: this.pageMetadata(page, limit, total),
    };
  }

  async post(slug: string) {
    const post = await this.prisma.news.findUnique({
      where: { slug },
      include: { category: true },
    });
    if (!post)
      throw new NotFoundException({
        code: 'POST_NOT_FOUND',
        message: 'Bài viết không tồn tại.',
      });
    const related = await this.prisma.news.findMany({
      where: {
        id: { not: post.id },
        categoryId: post.categoryId,
      },
      omit: { content: true },
      include: { category: true },
      take: 4,
      orderBy: { publishedAt: 'desc' },
    });
    return { ...post, related };
  }

  async events(query: Record<string, string>) {
    const { page, limit, skip, search } = this.pagination(query);
    const categories = await this.prisma.eventCategory.findMany({ orderBy: { name: 'asc' } });
    const categoryId = findCategoryId(categories, query['type']);
    const now = new Date();
    const timeFilter =
      query['time'] === 'past'
        ? { endsAt: { lt: now } }
        : query['time'] === 'ongoing'
          ? { startsAt: { lte: now }, endsAt: { gte: now } }
          : { startsAt: { gte: now } };
    const where = {
      ...timeFilter,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' as const } },
              { summary: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(query['type'] ? { categoryId: { in: categoryId ? [categoryId] : [] } } : {}),
      ...(query['project'] ? { project: { slug: query['project'] } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.event.findMany({
        where,
        omit: { content: true },
        include: {
          category: true,
          project: { select: { name: true, slug: true } },
          _count: { select: { registrations: true } },
        },
        skip,
        take: limit,
        orderBy: [{ startsAt: query['time'] === 'past' ? 'desc' : 'asc' }, { id: 'asc' }],
      }),
      this.prisma.event.count({ where }),
    ]);
    return {
      items,
      categories,
      selectedCategoryId: categoryId ?? null,
      pagination: this.pageMetadata(page, limit, total),
    };
  }

  async event(slug: string) {
    const event = await this.prisma.event.findUnique({
      where: { slug },
      include: {
        category: true,
        project: true,
        _count: { select: { registrations: true } },
      },
    });
    if (!event)
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Sự kiện không tồn tại.',
      });
    return event;
  }

  private publicMembers(limit: number, skip = 0, group?: string) {
    return this.prisma.member.findMany({
      where: {
        publicProfile: true,
        memberCode: { not: null },
        ...(group ? { groups: { some: { group: { code: group } } } } : {}),
      },
      select: {
        memberCode: true,
        fullName: true,
        expertise: true,
        publicBio: true,
        avatarUrl: true,
        province: true,
        groups: { select: { title: true, group: { select: { name: true, code: true } } } },
      },
      take: limit,
      skip,
      orderBy: { joinedAt: 'asc' },
    });
  }

  async members(query: Record<string, string>) {
    const page = Math.max(1, Number(query['page']) || 1);
    const limit = Math.min(24, Math.max(1, Number(query['limit']) || 12));
    const where = {
      publicProfile: true,
      memberCode: { not: null },
      ...(query['group'] ? { groups: { some: { group: { code: query['group'] } } } } : {}),
    };
    const [items, total, groups] = await Promise.all([
      this.publicMembers(limit, (page - 1) * limit, query['group']),
      this.prisma.member.count({ where }),
      this.prisma.memberGroup.findMany({
        where: { isPublic: true },
        orderBy: { sortOrder: 'asc' },
        select: { code: true, name: true },
      }),
    ]);
    return { items, groups, pagination: this.pageMetadata(page, limit, total) };
  }

  async member(code: string) {
    const member = await this.prisma.member.findFirst({
      where: { memberCode: code.toUpperCase(), publicProfile: true },
      select: {
        memberCode: true,
        fullName: true,
        expertise: true,
        publicBio: true,
        avatarUrl: true,
        province: true,
        joinedAt: true,
        groups: { select: { title: true, group: { select: { name: true } } } },
      },
    });
    if (!member)
      throw new NotFoundException({
        code: 'MEMBER_NOT_FOUND',
        message: 'Hồ sơ không tồn tại hoặc không được công khai.',
      });
    return member;
  }

  async search(query: string) {
    const search = query.trim().slice(0, 100);
    if (!search) return { query: search, projects: [], posts: [], events: [] };
    const filter = { contains: search, mode: 'insensitive' as const };
    const [projects, posts, events] = await Promise.all([
      this.prisma.project.findMany({
        where: {
          OR: [{ name: filter }, { summary: filter }],
        },
        omit: { content: true },
        include: { category: true },
        take: 8,
      }),
      this.prisma.news.findMany({
        where: {
          OR: [{ title: filter }, { sapo: filter }],
        },
        omit: { content: true },
        include: { category: true },
        take: 8,
      }),
      this.prisma.event.findMany({
        where: {
          OR: [{ title: filter }, { summary: filter }],
        },
        omit: { content: true },
        take: 8,
      }),
    ]);
    return { query: search, projects: projects.map(withProjectField), posts, events };
  }

  async contact(dto: ContactDto) {
    if (dto.website) return { accepted: true };
    if (!dto.consent)
      throw new BadRequestException({
        code: 'CONSENT_REQUIRED',
        message: 'Bạn cần đồng ý xử lý dữ liệu liên hệ.',
      });
    const contact = await this.prisma.contact.create({
      data: {
        fullName: dto.fullName,
        email: dto.email.toLowerCase(),
        message: dto.message,
      },
      select: { fullName: true, email: true },
    });
    await this.mailer.queue('contact-received', contact.email, { fullName: contact.fullName });
    return {
      accepted: true,
      message: 'GIEO đã tiếp nhận thông tin kết nối của bạn.',
    };
  }

  async registerEvent(slug: string, dto: EventRegistrationDto) {
    if (dto.website) return { accepted: true };
    if (!dto.consent)
      throw new BadRequestException({
        code: 'CONSENT_REQUIRED',
        message: 'Bạn cần đồng ý với điều khoản tham dự.',
      });
    const rawToken = this.security.token();
    const qrDataUrl = await this.renderRegistrationQr(rawToken);
    const registration = await this.prisma.$transaction(async (transaction) => {
      // Serialize bookings and read the latest capacity under the same row lock.
      const [event] = await transaction.$queryRaw<
        Array<{ id: string; startsAt: Date | null; endsAt: Date | null; capacity: number | null }>
      >`
        SELECT "id", "startsAt", "endsAt", "capacity"
        FROM "Event"
        WHERE "slug" = ${slug}
        FOR UPDATE
      `;
      if (!event)
        throw new NotFoundException({ code: 'EVENT_NOT_FOUND', message: 'Sự kiện không tồn tại.' });
      const now = new Date();
      if (!event.startsAt || (event.endsAt && event.endsAt < now)) {
        throw new BadRequestException({
          code: 'REGISTRATION_CLOSED',
          message: 'Sự kiện đã đóng đăng ký.',
        });
      }
      if (event.capacity !== null) {
        const count = await transaction.eventRegistration.count({
          where: { eventId: event.id },
        });
        if (count >= event.capacity)
          throw new ConflictException({
            code: 'EVENT_FULL',
            message: 'Sự kiện đã đủ chỗ.',
          });
      }
      return transaction.eventRegistration.create({
        data: {
          eventId: event.id,
          fullName: dto.fullName,
          email: dto.email.toLowerCase(),
          phone: dto.phone ?? null,
          organization: dto.organization ?? null,
          attendeeRole: dto.attendeeRole ?? null,
          tokenHash: this.security.hashToken(rawToken),
          tokenCiphertext: this.security.encrypt(rawToken),
          consentAt: now,
        },
        include: { event: true },
      });
    });
    await this.mailer
      .queue(
        'event-registration',
        registration.email,
        {
          fullName: registration.fullName,
          eventTitle: registration.event.title,
          status: 'Đã xác nhận',
          eventUrl: `${environment.webOrigin}/events/${registration.event.slug}`,
        },
        {
          qrCodes: [
            {
              value: rawToken,
              caption: 'Mã QR check-in của bạn — vui lòng xuất trình khi đến sự kiện',
            },
          ],
        },
      )
      .catch((error: unknown) => {
        this.logger.error('Could not queue event registration email ' + registration.id, error);
      });
    return {
      accepted: true,
      id: registration.id,
      status: registration.status,
      registeredAt: registration.createdAt.toISOString(),
      registrationToken: rawToken,
      qrDataUrl,
    };
  }

  async registrationQr(id: string, token: string) {
    const registration = await this.prisma.eventRegistration.findUnique({
      where: { id },
      include: { event: { select: { title: true } } },
    });
    if (
      !registration ||
      !this.security.equal(registration.tokenHash, this.security.hashToken(token))
    ) {
      throw new NotFoundException({
        code: 'REGISTRATION_NOT_FOUND',
        message: 'Đăng ký không tồn tại.',
      });
    }
    const dataUrl = await this.renderRegistrationQr(token);
    return { dataUrl, eventTitle: registration.event.title, status: registration.status };
  }

  private renderRegistrationQr(token: string) {
    return QRCode.toDataURL(token, {
      width: 256,
      margin: 1,
      color: { dark: '#005447', light: '#FFFFFF' },
    });
  }

  async sitemap() {
    const [pages, projects, posts, events] = await Promise.all([
      this.prisma.page.findMany({ select: { slug: true, props: true, updatedAt: true } }),
      this.prisma.project.findMany({
        select: { slug: true, updatedAt: true },
      }),
      this.prisma.news.findMany({
        select: { slug: true, updatedAt: true },
      }),
      this.prisma.event.findMany({
        select: { slug: true, updatedAt: true },
      }),
    ]);
    return {
      pages: pages
        .filter((page) => isPagePublic(page.slug, page.props))
        .map(({ slug, updatedAt }) => ({ slug, path: pagePath(slug), updatedAt })),
      projects,
      posts,
      events,
    };
  }

  private pagination(query: Record<string, string>) {
    const page = Math.max(1, Number(query['page']) || 1);
    const limit = Math.min(24, Math.max(1, Number(query['limit']) || 6));
    return {
      page,
      limit,
      skip: (page - 1) * limit,
      search: (query['q'] ?? '').trim().slice(0, 100),
    };
  }

  private pageMetadata(page: number, limit: number, total: number) {
    return { page, limit, total, totalPages: Math.ceil(total / limit) };
  }
}
