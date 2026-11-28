import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { Response } from 'express';
import {
  CategoryType,
  MemberStatus,
  PublishStatus,
  RegistrationStatus,
  ScopeType,
} from '@gieo/database';
import argon2 from 'argon2';
import { AuditService } from '../src/common/services/audit.service';
import { BusinessCodeService } from '../src/common/services/business-code.service';
import { MailerService } from '../src/common/services/mailer.service';
import { PolicyService } from '../src/common/services/policy.service';
import { SecurityService } from '../src/common/services/security.service';
import type { AuthUser } from '../src/common/types/auth.types';
import { OperationsService } from '../src/modules/admin/operations.service';
import { AdminService } from '../src/modules/admin/admin.service';
import { resourceRegistry } from '../src/modules/admin/resource-registry';
import { MediaService } from '../src/modules/media/media.service';
import { AuthService } from '../src/modules/auth/auth.service';
import { AuthContextService } from '../src/common/services/auth-context.service';
import { PortalService } from '../src/modules/portal/portal.service';
import { PublicService } from '../src/modules/public/public.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('PostgreSQL domain integration', () => {
  const prisma = new PrismaService();
  const security = new SecurityService();
  const mailer = new MailerService(prisma, security);
  const publicService = new PublicService(prisma, new BusinessCodeService(), security, mailer);
  const operations = new OperationsService(
    prisma,
    new PolicyService(),
    new AuditService(prisma),
    new BusinessCodeService(),
    security,
    mailer,
  );
  const portal = new PortalService(prisma, security, new AuditService(prisma));

  afterAll(async () => prisma.$disconnect());

  it('lists every CMS resource with ordering supported by its actual database model', async () => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const permissions = (await prisma.permission.findMany()).map((permission) => permission.code);
    const actor: AuthUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      memberId: null,
      memberStatus: null,
      permissions: new Set(permissions),
      assignments: [
        { roleCode: 'SUPER_ADMIN', scopeType: ScopeType.GLOBAL, scopeId: '', permissions },
      ],
    };
    const admin = new AdminService(prisma, new PolicyService(), new AuditService(prisma));
    for (const resource of Object.keys(resourceRegistry)) {
      const result = await admin.list(resource, actor, { limit: '1' });
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.pagination.total).toBeGreaterThanOrEqual(0);
    }
  });

  it('never exceeds capacity under concurrent registrations', async () => {
    const suffix = randomUUID().slice(0, 8);
    const event = await prisma.event.create({
      data: {
        slug: `race-${suffix}`,
        translationKey: `race-${suffix}`,
        title: 'Sự kiện kiểm thử đồng thởi',
        summary: 'Kiểm thử transaction thật',
        content: '',
        publishStatus: PublishStatus.PUBLISHED,
        startsAt: new Date(Date.now() + 86_400_000),
        endsAt: new Date(Date.now() + 172_800_000),
        venue: 'Test venue',
        capacity: 2,
      },
    });
    await Promise.all(
      Array.from({ length: 6 }, (_, index) =>
        publicService.registerEvent(event.slug, {
          fullName: `Khách ${index}`,
          email: `race-${index}-${suffix}@test.local`,
          consent: true,
        }),
      ),
    );
    const registrations = await prisma.eventRegistration.findMany({ where: { eventId: event.id } });
    expect(registrations).toHaveLength(6);
    expect(
      registrations.filter((item) => item.status === RegistrationStatus.CONFIRMED),
    ).toHaveLength(2);
    expect(
      registrations.filter((item) => item.status === RegistrationStatus.WAITLIST),
    ).toHaveLength(4);
  });

  it('issues unique member codes concurrently and isolates portal ownership', async () => {
    const suffix = randomUUID().slice(0, 8);
    const members = await Promise.all(
      Array.from({ length: 4 }, async (_, index) =>
        prisma.user.create({
          data: {
            email: `member-${index}-${suffix}@test.local`,
            fullName: `Thành viên ${index}`,
            emailVerifiedAt: new Date(),
            passwordHash: await argon2.hash('Integration-Test-123', { type: argon2.argon2id }),
            member: { create: { status: MemberStatus.PENDING_REVIEW } },
          },
          include: { member: true },
        }),
      ),
    );
    const permissions = await prisma.permission.findMany();
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const admin: AuthUser = {
      id: adminUser.id,
      email: adminUser.email,
      fullName: adminUser.fullName,
      memberId: null,
      memberStatus: null,
      permissions: new Set(permissions.map((item) => item.code)),
      assignments: [
        {
          roleCode: 'SUPER_ADMIN',
          scopeType: ScopeType.GLOBAL,
          scopeId: '',
          permissions: permissions.map((item) => item.code),
        },
      ],
    };
    await Promise.all(
      members.map((user) =>
        operations.reviewMember(user.member!.id, admin, {
          status: MemberStatus.ACTIVE,
          note: 'Integration approval',
        }),
      ),
    );
    const codes = await prisma.member.findMany({
      where: { userId: { in: members.map((user) => user.id) } },
      select: { memberCode: true },
    });
    expect(new Set(codes.map((item) => item.memberCode)).size).toBe(4);
    expect(codes.every((item) => /^GIEO-\d{4}-\d{6}$/.test(item.memberCode!))).toBe(true);

    const [first, second] = members;
    const firstMember = await prisma.member.findUniqueOrThrow({ where: { userId: first!.id } });
    const secondMember = await prisma.member.findUniqueOrThrow({ where: { userId: second!.id } });
    await prisma.contribution.create({
      data: {
        memberId: firstMember.id,
        type: 'TEST',
        title: 'First private contribution',
        description: 'Owned by first member',
        hours: 2,
        occurredAt: new Date(),
      },
    });
    await prisma.contribution.create({
      data: {
        memberId: secondMember.id,
        type: 'TEST',
        title: 'Second private contribution',
        description: 'Owned by second member',
        hours: 3,
        occurredAt: new Date(),
      },
    });
    const portalUser: AuthUser = {
      ...admin,
      id: first!.id,
      memberId: firstMember.id,
      memberStatus: MemberStatus.ACTIVE,
    };
    const result = await portal.contributions(portalUser);
    expect(result.items).toHaveLength(1);
    expect(result.items[0]!.title).toBe('First private contribution');
    const cardPdf = await portal.cardPdf(portalUser);
    expect(cardPdf.subarray(0, 4).toString()).toBe('%PDF');
    expect(cardPdf.length).toBeGreaterThan(1000);
  });

  it('completes registration, email verification, approval and member login', async () => {
    const suffix = randomUUID().slice(0, 8);
    await prisma.pageSection.updateMany({
      where: { page: { key: { in: ['privacy', 'rules'] } } },
      data: { content: { body: 'Nội dung pháp lý dùng riêng cho integration test.' } },
    });
    await prisma.page.updateMany({
      where: { key: { in: ['privacy', 'rules'] } },
      data: { status: PublishStatus.PUBLISHED, publishedAt: new Date() },
    });
    await prisma.setting.update({
      where: { key: 'membership' },
      data: {
        value: {
          registrationOpen: true,
          privacyPolicyVersion: 'TEST-2026-01',
          publicVerificationEnabled: true,
        },
      },
    });
    const context = new AuthContextService(prisma, security);
    const auth = new AuthService(prisma, security, context, mailer);
    const email = `registration-${suffix}@test.local`;
    const password = 'DangKyTichHop123';
    await auth.register({
      fullName: 'Đăng ký Tích hợp',
      email,
      password,
      phone: '0900000000',
      province: 'Hà Nội',
      consent: true,
    });
    const emailLog = await prisma.emailLog.findFirstOrThrow({
      where: { toEmail: email },
      orderBy: { createdAt: 'desc' },
    });
    await mailer.processPending();
    const message = JSON.parse(
      await readFile(resolve(process.cwd(), '../../.runtime/mail', `${emailLog.id}.json`), 'utf8'),
    ) as { bodyText: string };
    const verificationUrl = message.bodyText.match(/https?:\/\/\S+/u)?.[0];
    const token = verificationUrl ? new URL(verificationUrl).searchParams.get('token') : null;
    expect(token).toBeTruthy();
    await auth.verifyEmail({ token: token! });
    const registered = await prisma.user.findUniqueOrThrow({
      where: { email },
      include: { member: true },
    });
    expect(registered.member!.status).toBe(MemberStatus.PENDING_REVIEW);

    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const permissions = await prisma.permission.findMany();
    const admin: AuthUser = {
      id: adminUser.id,
      email: adminUser.email,
      fullName: adminUser.fullName,
      memberId: null,
      memberStatus: null,
      permissions: new Set(permissions.map((item) => item.code)),
      assignments: [
        {
          roleCode: 'SUPER_ADMIN',
          scopeType: ScopeType.GLOBAL,
          scopeId: '',
          permissions: permissions.map((item) => item.code),
        },
      ],
    };
    await operations.reviewMember(registered.member!.id, admin, { status: MemberStatus.ACTIVE });
    const cookieValues = new Map<string, string>();
    const response = {
      cookie(name: string, value: string) {
        cookieValues.set(name, value);
      },
    } as unknown as Response;
    const login = await auth.login({ email, password }, response);
    expect(login.user.memberStatus).toBe(MemberStatus.ACTIVE);
    expect(cookieValues.has('gieo_session')).toBe(true);
    const session = await context.resolve(cookieValues.get('gieo_session'));
    expect(session?.user.memberStatus).toBe(MemberStatus.ACTIVE);
  });

  it('blocks direct publication when mandatory confirmation is missing', async () => {
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const permissions = await prisma.permission.findMany();
    const admin: AuthUser = {
      id: adminUser.id,
      email: adminUser.email,
      fullName: adminUser.fullName,
      memberId: null,
      memberStatus: null,
      permissions: new Set(permissions.map((item) => item.code)),
      assignments: [
        {
          roleCode: 'SUPER_ADMIN',
          scopeType: ScopeType.GLOBAL,
          scopeId: '',
          permissions: permissions.map((item) => item.code),
        },
      ],
    };
    const adminService = new AdminService(prisma, new PolicyService(), new AuditService(prisma));
    const suffix = randomUUID().slice(0, 8);
    await expect(
      adminService.create('projects', admin, {
        code: `TEST-${suffix}`,
        slug: `test-${suffix}`,
        translationKey: `test-${suffix}`,
        name: 'Dự án thiếu xác nhận',
        summary: 'Nội dung kiểm thử',
        publishStatus: 'PUBLISHED',
      }),
    ).rejects.toThrow('Cần xác nhận vai trò của GIEO');
  });

  it('sanitizes rich text and rejects disguised upload content', async () => {
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const permissions = await prisma.permission.findMany();
    const admin: AuthUser = {
      id: adminUser.id,
      email: adminUser.email,
      fullName: adminUser.fullName,
      memberId: null,
      memberStatus: null,
      permissions: new Set(permissions.map((item) => item.code)),
      assignments: [
        {
          roleCode: 'SUPER_ADMIN',
          scopeType: ScopeType.GLOBAL,
          scopeId: '',
          permissions: permissions.map((item) => item.code),
        },
      ],
    };
    const adminService = new AdminService(prisma, new PolicyService(), new AuditService(prisma));
    const suffix = randomUUID().slice(0, 8);
    const post = await adminService.create('posts', admin, {
      slug: `xss-${suffix}`,
      translationKey: `xss-${suffix}`,
      title: 'Kiểm thử sanitize',
      sapo: 'Nội dung an toàn',
      content: '<script>alert(1)</script><p>Nội dung an toàn</p>',
    });
    expect(post.content).not.toContain('<script>');
    expect(post.content).not.toContain('alert(1)');
    const media = new MediaService(prisma);
    await expect(
      media.upload(
        {
          originalname: 'evil.svg',
          buffer: Buffer.from('<svg onload=alert(1)>'),
        } as Express.Multer.File,
        admin,
        {},
      ),
    ).rejects.toThrow('Chỉ hỗ trợ PNG, JPEG, WebP hoặc PDF');
  });

  it('uses the same password-reset response for existing and unknown emails', async () => {
    const auth = new AuthService(
      prisma,
      security,
      new AuthContextService(prisma, security),
      mailer,
    );
    const unknown = await auth.forgotPassword({ email: `unknown-${randomUUID()}@test.local` });
    const known = await auth.forgotPassword({ email: process.env.SEED_ADMIN_EMAIL! });
    expect(unknown.message).toBe(known.message);
  });

  it('filters public resources with English API names and values', async () => {
    const suffix = randomUUID().slice(0, 8);
    const admin = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const project = await prisma.project.create({
      data: {
        code: `API-${suffix}`,
        slug: `api-${suffix}`,
        translationKey: `api-${suffix}`,
        name: 'English API Filter',
        summary: 'Filter by English field',
        content: '',
        field: 'Di sản văn hóa',
        status: 'ACTIVE',
        publishStatus: PublishStatus.PUBLISHED,
      },
    });
    const postCategory = await prisma.category.create({
      data: {
        code: `TEST-POST-${suffix}`,
        type: CategoryType.POST,
        name: 'Test category',
        slug: `test-post-${suffix}`,
      },
    });
    const eventCategory = await prisma.category.create({
      data: {
        code: `TEST-EVENT-${suffix}`,
        type: CategoryType.EVENT,
        name: 'Test event type',
        slug: `test-event-${suffix}`,
      },
    });
    const post = await prisma.post.create({
      data: {
        slug: `api-post-${suffix}`,
        translationKey: `api-post-${suffix}`,
        title: 'English category filter',
        sapo: 'Category test',
        content: 'Content',
        authorId: admin.id,
        status: PublishStatus.PUBLISHED,
        publishedAt: new Date(),
        categories: { create: { categoryId: postCategory.id } },
        projects: { create: { projectId: project.id } },
      },
    });
    const past = await prisma.event.create({
      data: {
        slug: `past-${suffix}`,
        translationKey: `past-${suffix}`,
        title: 'Past event',
        summary: 'Past filter',
        content: '',
        publishStatus: PublishStatus.PUBLISHED,
        startsAt: new Date(Date.now() - 172_800_000),
        endsAt: new Date(Date.now() - 86_400_000),
        venue: 'Past venue',
        categoryId: eventCategory.id,
      },
    });
    await prisma.event.create({
      data: {
        slug: `future-${suffix}`,
        translationKey: `future-${suffix}`,
        title: 'Future event',
        summary: 'Future filter',
        content: '',
        publishStatus: PublishStatus.PUBLISHED,
        startsAt: new Date(Date.now() + 172_800_000),
        endsAt: new Date(Date.now() + 259_200_000),
        venue: 'Future venue',
        categoryId: eventCategory.id,
      },
    });

    const filteredProjects = await publicService.projects({ field: 'heritage', status: 'ACTIVE' });
    expect(filteredProjects.items.map((item) => item.id)).toContain(project.id);
    expect(
      (await publicService.projects({ field: 'education' })).items.map((item) => item.id),
    ).not.toContain(project.id);
    const filteredPosts = await publicService.posts({
      category: postCategory.slug,
      project: project.slug,
    });
    expect(filteredPosts.items.map((item) => item.id)).toEqual([post.id]);
    const filteredEvents = await publicService.events({ time: 'past', type: eventCategory.slug });
    expect(filteredEvents.items.map((item) => item.id)).toEqual([past.id]);
  });

  it('keeps seed drafts out of the public API', async () => {
    await expect(publicService.project('gieo-unitour')).rejects.toMatchObject({ status: 404 });
    const home = await publicService.home();
    expect(home.page.sections).toHaveLength(10);
    expect(home.projects).toHaveLength(0);
  });
});
