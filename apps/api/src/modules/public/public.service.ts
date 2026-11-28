import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContributionStatus,
  Locale,
  MemberStatus,
  ProjectStatus,
  PublishStatus,
  RegistrationStatus,
} from '@gieo/database';
import * as QRCode from 'qrcode';
import { BusinessCodeService } from '../../common/services/business-code.service';
import { SecurityService } from '../../common/services/security.service';
import { MailerService } from '../../common/services/mailer.service';
import type { AuthUser } from '../../common/types/auth.types';
import { environment } from '../../config/environment';
import { PrismaService } from '../../prisma/prisma.service';
import type { ContactDto, EventRegistrationDto } from './dto/public.dto';

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly codes: BusinessCodeService,
    private readonly security: SecurityService,
    private readonly mailer: MailerService,
  ) {}

  async layout() {
    const [settings, navigation, publishedPages] = await Promise.all([
      this.prisma.setting.findMany({ where: { isPublic: true } }),
      this.prisma.navigationItem.findMany({
        where: { isVisible: true, locale: Locale.VI },
        orderBy: [{ location: 'asc' }, { sortOrder: 'asc' }],
      }),
      this.prisma.page.findMany({
        where: { status: PublishStatus.PUBLISHED, locale: Locale.VI },
        select: { key: true, slug: true },
      }),
    ]);
    return {
      settings: Object.fromEntries(settings.map((setting) => [setting.key, setting.value])),
      navigation: navigation.map(({ key, location, label, href }) => ({
        key,
        location,
        label,
        href,
      })),
      publishedPaths: publishedPages.map((page) => (page.key === 'home' ? '/' : `/${page.slug}`)),
    };
  }

  async page(key: string) {
    const page = await this.prisma.page.findFirst({
      where: { key, locale: Locale.VI, status: PublishStatus.PUBLISHED },
      include: { sections: { where: { isVisible: true }, orderBy: { sortOrder: 'asc' } } },
    });
    if (!page)
      throw new NotFoundException({
        code: 'PAGE_NOT_FOUND',
        message: 'Nội dung chưa được xuất bản.',
      });
    return page;
  }

  async home() {
    const now = new Date();
    const [
      page,
      projects,
      events,
      members,
      posts,
      partners,
      memberCount,
      projectCount,
      eventCount,
      hours,
      chapterCount,
    ] = await Promise.all([
      this.page('home'),
      this.prisma.project.findMany({
        where: { publishStatus: PublishStatus.PUBLISHED, featured: true },
        take: 8,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.event.findMany({
        where: { publishStatus: PublishStatus.PUBLISHED, startsAt: { gte: now } },
        take: 4,
        orderBy: { startsAt: 'asc' },
      }),
      this.publicMembers(8),
      this.prisma.post.findMany({
        where: { status: PublishStatus.PUBLISHED, publishedAt: { lte: now } },
        take: 6,
        orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
      }),
      this.prisma.partner.findMany({
        where: { isPublished: true, cooperationConfirmed: true, usageAllowed: true },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.member.count({ where: { status: MemberStatus.ACTIVE } }),
      this.prisma.project.count({ where: { publishStatus: PublishStatus.PUBLISHED } }),
      this.prisma.event.count({
        where: { publishStatus: PublishStatus.PUBLISHED, endsAt: { lt: now } },
      }),
      this.prisma.contribution.aggregate({
        where: { status: ContributionStatus.APPROVED },
        _sum: { hours: true },
      }),
      this.prisma.chapter.count({ where: { isActive: true } }),
    ]);
    return {
      page,
      projects,
      events,
      members,
      posts,
      partners,
      stats: {
        members: memberCount,
        projects: projectCount,
        completedEvents: eventCount,
        approvedHours: hours._sum.hours ?? 0,
        chapters: chapterCount,
      },
    };
  }

  async projects(query: Record<string, string>) {
    const { page, limit, skip, search } = this.pagination(query);
    const fieldMap: Record<string, string> = {
      heritage: 'Di sản văn hóa',
      education: 'Giáo dục thế hệ trẻ',
      arts: 'Nghệ thuật & sáng tạo',
      environment: 'Môi trường & bền vững',
      community: 'Trách nhiệm cộng đồng',
    };
    const field = query['field'] ? (fieldMap[query['field']] ?? query['field']) : undefined;
    const status = Object.values(ProjectStatus).find((value) => value === query['status']);
    const where = {
      publishStatus: PublishStatus.PUBLISHED,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { summary: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(field ? { field } : {}),
      ...(status ? { status } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
      }),
      this.prisma.project.count({ where }),
    ]);
    return { items, pagination: this.pageMetadata(page, limit, total) };
  }

  async project(slug: string) {
    const item = await this.prisma.project.findFirst({
      where: { slug, locale: Locale.VI, publishStatus: PublishStatus.PUBLISHED },
      include: {
        milestones: { orderBy: { sortOrder: 'asc' } },
        metrics: true,
        members: {
          where: { isPublic: true },
          include: { member: { include: { user: { select: { fullName: true } } } } },
        },
        partners: { include: { partner: true } },
        events: { where: { publishStatus: PublishStatus.PUBLISHED } },
        posts: { include: { post: true } },
      },
    });
    if (!item)
      throw new NotFoundException({
        code: 'PROJECT_NOT_FOUND',
        message: 'Dự án không tồn tại hoặc chưa được công bố.',
      });
    return item;
  }

  async posts(query: Record<string, string>) {
    const { page, limit, skip, search } = this.pagination(query);
    const where = {
      status: PublishStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' as const } },
              { sapo: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(query['category']
        ? { categories: { some: { category: { slug: query['category'] } } } }
        : {}),
      ...(query['project'] ? { projects: { some: { project: { slug: query['project'] } } } } : {}),
    };
    const [items, total, categories] = await Promise.all([
      this.prisma.post.findMany({
        where,
        omit: { content: true },
        include: {
          categories: { include: { category: true } },
          author: { select: { fullName: true } },
        },
        skip,
        take: limit,
        orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }],
      }),
      this.prisma.post.count({ where }),
      this.prisma.category.findMany({
        where: { type: 'POST', isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
    ]);
    return { items, categories, pagination: this.pageMetadata(page, limit, total) };
  }

  async post(slug: string) {
    const post = await this.prisma.post.findFirst({
      where: {
        slug,
        locale: Locale.VI,
        status: PublishStatus.PUBLISHED,
        publishedAt: { lte: new Date() },
      },
      include: {
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
        projects: { include: { project: true } },
        events: { include: { event: true } },
        author: { select: { fullName: true } },
      },
    });
    if (!post)
      throw new NotFoundException({
        code: 'POST_NOT_FOUND',
        message: 'Bài viết không tồn tại hoặc chưa được xuất bản.',
      });
    const related = await this.prisma.post.findMany({
      where: {
        id: { not: post.id },
        status: PublishStatus.PUBLISHED,
        publishedAt: { lte: new Date() },
        categories: {
          some: { categoryId: { in: post.categories.map((entry) => entry.categoryId) } },
        },
      },
      omit: { content: true },
      take: 4,
      orderBy: { publishedAt: 'desc' },
    });
    return { ...post, related };
  }

  async events(query: Record<string, string>) {
    const { page, limit, skip, search } = this.pagination(query);
    const now = new Date();
    const timeFilter =
      query['time'] === 'past'
        ? { endsAt: { lt: now } }
        : query['time'] === 'ongoing'
          ? { startsAt: { lte: now }, endsAt: { gte: now } }
          : { startsAt: { gte: now } };
    const where = {
      publishStatus: PublishStatus.PUBLISHED,
      ...timeFilter,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' as const } },
              { summary: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
      ...(query['province'] ? { province: query['province'] } : {}),
      ...(query['type'] ? { category: { slug: query['type'] } } : {}),
      ...(query['project'] ? { project: { slug: query['project'] } } : {}),
    };
    const [items, total, categories] = await Promise.all([
      this.prisma.event.findMany({
        where,
        omit: { content: true },
        include: {
          category: true,
          project: { select: { name: true, slug: true } },
          _count: {
            select: { registrations: { where: { status: RegistrationStatus.CONFIRMED } } },
          },
        },
        skip,
        take: limit,
        orderBy: { startsAt: query['time'] === 'past' ? 'desc' : 'asc' },
      }),
      this.prisma.event.count({ where }),
      this.prisma.category.findMany({
        where: { type: 'EVENT', isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
    ]);
    return { items, categories, pagination: this.pageMetadata(page, limit, total) };
  }

  async event(slug: string) {
    const event = await this.prisma.event.findFirst({
      where: { slug, locale: Locale.VI, publishStatus: PublishStatus.PUBLISHED },
      include: {
        category: true,
        project: true,
        _count: { select: { registrations: { where: { status: RegistrationStatus.CONFIRMED } } } },
      },
    });
    if (!event)
      throw new NotFoundException({
        code: 'EVENT_NOT_FOUND',
        message: 'Sự kiện không tồn tại hoặc chưa được công bố.',
      });
    return event;
  }

  private publicMembers(limit: number, skip = 0, group?: string) {
    return this.prisma.member.findMany({
      where: {
        status: MemberStatus.ACTIVE,
        publicProfile: true,
        memberCode: { not: null },
        ...(group ? { groups: { some: { group: { code: group } } } } : {}),
      },
      select: {
        memberCode: true,
        expertise: true,
        publicBio: true,
        avatarUrl: true,
        province: true,
        user: { select: { fullName: true } },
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
      status: MemberStatus.ACTIVE,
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
      where: { memberCode: code.toUpperCase(), status: MemberStatus.ACTIVE, publicProfile: true },
      select: {
        memberCode: true,
        expertise: true,
        publicBio: true,
        avatarUrl: true,
        province: true,
        joinedAt: true,
        user: { select: { fullName: true } },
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
    if (search.length < 2) return { query: search, projects: [], posts: [], events: [] };
    const filter = { contains: search, mode: 'insensitive' as const };
    const [projects, posts, events] = await Promise.all([
      this.prisma.project.findMany({
        where: {
          publishStatus: PublishStatus.PUBLISHED,
          OR: [{ name: filter }, { summary: filter }],
        },
        omit: { content: true },
        take: 8,
      }),
      this.prisma.post.findMany({
        where: {
          status: PublishStatus.PUBLISHED,
          publishedAt: { lte: new Date() },
          OR: [{ title: filter }, { sapo: filter }],
        },
        omit: { content: true },
        take: 8,
      }),
      this.prisma.event.findMany({
        where: {
          publishStatus: PublishStatus.PUBLISHED,
          OR: [{ title: filter }, { summary: filter }],
        },
        omit: { content: true },
        take: 8,
      }),
    ]);
    return { query: search, projects, posts, events };
  }

  async contact(dto: ContactDto) {
    if (dto.website) return { accepted: true };
    if (!dto.consent)
      throw new BadRequestException({
        code: 'CONSENT_REQUIRED',
        message: 'Bạn cần đồng ý xử lý dữ liệu liên hệ.',
      });
    const contact = await this.prisma.$transaction(async (transaction) => {
      const code = await this.codes.next(transaction, 'contact');
      return transaction.contact.create({
        data: {
          code,
          fullName: dto.fullName,
          organization: dto.organization ?? null,
          email: dto.email.toLowerCase(),
          phone: dto.phone ?? null,
          needType: dto.needType,
          message: dto.message,
        },
      });
    });
    await this.mailer.queue('contact-received', contact.email, {
      fullName: contact.fullName,
      code: contact.code,
    });
    return {
      accepted: true,
      code: contact.code,
      message: 'GIEO đã tiếp nhận thông tin kết nối của bạn.',
    };
  }

  async registerEvent(slug: string, dto: EventRegistrationDto, user?: AuthUser) {
    if (dto.website) return { accepted: true };
    if (!dto.consent)
      throw new BadRequestException({
        code: 'CONSENT_REQUIRED',
        message: 'Bạn cần đồng ý với điều khoản tham dự.',
      });
    if (user?.memberId && user.memberStatus !== MemberStatus.ACTIVE) {
      throw new ForbiddenException({
        code: 'MEMBER_NOT_ACTIVE',
        message: 'Hồ sơ thành viên cần được duyệt trước khi đăng ký.',
      });
    }
    const rawToken = this.security.token();
    const registration = await this.prisma.$transaction(async (transaction) => {
      const event = await transaction.event.findFirst({
        where: { slug, locale: Locale.VI, publishStatus: PublishStatus.PUBLISHED },
      });
      if (!event)
        throw new NotFoundException({ code: 'EVENT_NOT_FOUND', message: 'Sự kiện không tồn tại.' });
      const now = new Date();
      if (
        !event.startsAt ||
        (event.endsAt && event.endsAt < now) ||
        (event.registrationDeadline && event.registrationDeadline < now)
      ) {
        throw new BadRequestException({
          code: 'REGISTRATION_CLOSED',
          message: 'Sự kiện đã đóng đăng ký.',
        });
      }
      if (!user?.memberId && !event.guestAllowed)
        throw new ForbiddenException({
          code: 'MEMBER_REQUIRED',
          message: 'Sự kiện chỉ cho phép thành viên đăng ký.',
        });
      await transaction.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${event.id}::uuid FOR UPDATE`;
      let status: RegistrationStatus = RegistrationStatus.CONFIRMED;
      if (event.capacity !== null) {
        const count = await transaction.eventRegistration.count({
          where: { eventId: event.id, status: RegistrationStatus.CONFIRMED },
        });
        if (count >= event.capacity) status = RegistrationStatus.WAITLIST;
      }
      return transaction.eventRegistration.create({
        data: {
          eventId: event.id,
          memberId: user?.memberId ?? null,
          fullName: user?.memberId ? user.fullName : dto.fullName,
          email: user?.memberId ? user.email : dto.email.toLowerCase(),
          phone: dto.phone ?? null,
          organization: dto.organization ?? null,
          attendeeRole: dto.attendeeRole ?? null,
          participationChoice: dto.participationChoice ?? null,
          status,
          tokenHash: this.security.hashToken(rawToken),
          tokenCiphertext: this.security.encrypt(rawToken),
          consentAt: now,
        },
        include: { event: true },
      });
    });
    await this.mailer.queue('event-registration', registration.email, {
      fullName: registration.fullName,
      eventTitle: registration.event.title,
      status: registration.status,
      eventUrl: `${environment.webOrigin}/events/${registration.event.slug}`,
    });
    return {
      accepted: true,
      id: registration.id,
      status: registration.status,
      registrationToken: rawToken,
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
    const dataUrl = await QRCode.toDataURL(token, {
      width: 256,
      margin: 1,
      color: { dark: '#005447', light: '#FFFFFF' },
    });
    return { dataUrl, eventTitle: registration.event.title, status: registration.status };
  }

  async verify(token: string) {
    const hash = this.security.hashToken(token);
    const [member, certificate] = await Promise.all([
      this.prisma.member.findFirst({
        where: { verificationTokenHash: hash },
        include: { user: { select: { fullName: true } } },
      }),
      this.prisma.certificate.findFirst({
        where: { tokenHash: hash },
        include: {
          member: { include: { user: { select: { fullName: true } } } },
          event: { select: { title: true } },
        },
      }),
    ]);
    if (member)
      return {
        type: 'MEMBER',
        valid: member.status === MemberStatus.ACTIVE,
        status: member.status,
        code: member.memberCode,
        fullName: member.user.fullName,
      };
    if (certificate)
      return {
        type: 'CERTIFICATE',
        valid: certificate.status === 'ACTIVE',
        status: certificate.status,
        code: certificate.code,
        fullName: certificate.member.user.fullName,
        title: certificate.title,
        issuedAt: certificate.issuedAt,
        revokedAt: certificate.revokedAt,
      };
    throw new NotFoundException({
      code: 'VERIFICATION_NOT_FOUND',
      message: 'Mã xác thực không tồn tại hoặc đã bị thu hồi.',
    });
  }

  async sitemap() {
    const [pages, projects, posts, events] = await Promise.all([
      this.prisma.page.findMany({
        where: { status: PublishStatus.PUBLISHED },
        select: { key: true, slug: true, updatedAt: true },
      }),
      this.prisma.project.findMany({
        where: { publishStatus: PublishStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
      }),
      this.prisma.post.findMany({
        where: { status: PublishStatus.PUBLISHED, publishedAt: { lte: new Date() } },
        select: { slug: true, updatedAt: true },
      }),
      this.prisma.event.findMany({
        where: { publishStatus: PublishStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
      }),
    ]);
    return { pages, projects, posts, events };
  }

  private pagination(query: Record<string, string>) {
    const page = Math.max(1, Number(query['page']) || 1);
    const limit = Math.min(24, Math.max(1, Number(query['limit']) || 12));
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
