import { randomUUID } from 'node:crypto';
import argon2 from 'argon2';
import type { Response } from 'express';
import { RegistrationStatus, ScopeType } from '@gieo/database';
import { MailerService } from '../src/common/services/mailer.service.js';
import { PolicyService } from '../src/common/services/policy.service.js';
import { SecurityService } from '../src/common/services/security.service.js';
import type { AuthUser } from '../src/common/types/auth.types.js';
import { AdminService } from '../src/modules/admin/admin.service.js';
import { OperationsService } from '../src/modules/admin/operations.service.js';
import { resourceRegistry } from '../src/modules/admin/resource-registry.js';
import { MediaService } from '../src/modules/media/media.service.js';
import { MediaStorage } from '../src/modules/media/media-storage.js';
import { AuthService } from '../src/modules/auth/auth.service.js';
import { AuthContextService } from '../src/common/services/auth-context.service.js';
import { PublicService } from '../src/modules/public/public.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('PostgreSQL domain integration', () => {
  const prisma = new PrismaService();
  const security = new SecurityService();
  const mailer = new MailerService(prisma, security);
  const publicService = new PublicService(prisma, security, mailer);
  const mediaService = new MediaService(prisma, new MediaStorage());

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
      permissions: new Set(permissions),
      assignments: [
        { roleCode: 'SUPER_ADMIN', scopeType: ScopeType.GLOBAL, scopeId: '', permissions },
      ],
    };
    const admin = new AdminService(prisma, new PolicyService(), mediaService);
    for (const resource of Object.keys(resourceRegistry)) {
      const result = await admin.list(resource, actor, { limit: '1' });
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.pagination.total).toBeGreaterThanOrEqual(0);
    }

    const groupFields = admin.schema('member-groups', actor).fields.map(({ key }) => key);
    expect(groupFields).not.toContain('chapterId');
    expect(groupFields).not.toContain('description');
    expect(admin.schema('events', actor).fields.map(({ key }) => key)).not.toContain(
      'publishStatus',
    );

    const operations = new OperationsService(prisma, new PolicyService(), security);
    const scopedActor = {
      ...actor,
      assignments: [
        {
          roleCode: 'PROJECT_ADMIN',
          scopeType: ScopeType.PROJECT,
          scopeId: randomUUID(),
          permissions,
        },
      ],
    };
    const header = 'memberCode,fullName,email,province\n';
    expect((await operations.exportMembers(scopedActor)) === header).toBe(true);
    expect((await operations.exportMembers(actor)).startsWith('\uFEFF' + header)).toBe(true);
    await expect(operations.reports(actor)).resolves.toMatchObject({
      eventCount: await prisma.event.count(),
    });

    const newsCategory = await prisma.newsCategory.findUniqueOrThrow({
      where: { name: 'Tin hoạt động' },
    });
    const prefix = 'page-' + randomUUID();
    const fixtures = Array.from({ length: 7 }, (_, index) => ({
      slug: prefix + '-' + index,
      label: prefix + ' ' + index,
    }));
    const publishedAt = new Date();
    const startsAt = new Date(Date.now() + 86_400_000);
    try {
      await Promise.all([
        prisma.project.createMany({
          data: fixtures.map(({ slug, label }) => ({
            slug,
            name: label,
            summary: label,
            content: '',
          })),
        }),
        prisma.news.createMany({
          data: fixtures.map(({ slug, label }) => ({
            slug,
            title: label,
            sapo: label,
            content: '',
            categoryId: newsCategory.id,
            publishedAt,
          })),
        }),
        prisma.event.createMany({
          data: fixtures.map(({ slug, label }) => ({
            slug,
            title: label,
            summary: label,
            content: '',
            startsAt,
          })),
        }),
      ]);
      for (const resource of ['projects', 'posts', 'events'] as const) {
        const query = { q: prefix };
        const secondQuery = { ...query, page: '2' };
        const results = await Promise.all([
          admin.list(resource, actor, query),
          admin.list(resource, actor, secondQuery),
          publicService[resource](query),
          publicService[resource](secondQuery),
        ]);
        const [adminFirst, adminSecond, publicFirst, publicSecond] = results;
        for (const [first, second] of [
          [adminFirst, adminSecond],
          [publicFirst, publicSecond],
        ] as const) {
          expect(first.pagination).toEqual({ page: 1, limit: 6, total: 7, totalPages: 2 });
          expect(first.items).toHaveLength(6);
          expect(second.items).toHaveLength(1);
          expect(new Set([...first.items, ...second.items].map(({ id }) => id)).size).toBe(7);
        }
      }
    } finally {
      const where = { slug: { startsWith: prefix } };
      await Promise.all([
        prisma.project.deleteMany({ where }),
        prisma.news.deleteMany({ where }),
        prisma.event.deleteMany({ where }),
      ]);
    }
  });

  it('never exceeds capacity under concurrent registrations', async () => {
    const suffix = randomUUID().slice(0, 8);
    const event = await prisma.event.create({
      data: {
        slug: `race-${suffix}`,
        title: 'Sự kiện kiểm thử đồng thởi',
        summary: 'Kiểm thử transaction thật',
        content: '',
        startsAt: new Date(Date.now() + 86_400_000),
        endsAt: new Date(Date.now() + 172_800_000),
        venue: 'Test venue',
        capacity: 2,
      },
    });
    try {
      const tickets = await Promise.allSettled(
        Array.from({ length: 6 }, (_, index) =>
          publicService.registerEvent(event.slug, {
            fullName: `Khách ${index}`,
            email: `race-${index}-${suffix}@test.local`,
            consent: true,
          }),
        ),
      );
      const accepted = tickets.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : [],
      );
      const rejected = tickets.flatMap((result) =>
        result.status === 'rejected' ? [result.reason] : [],
      );
      expect(accepted).toHaveLength(2);
      expect(rejected).toHaveLength(4);
      for (const reason of rejected) {
        expect(reason).toMatchObject({ status: 409, response: { code: 'EVENT_FULL' } });
      }
      const registrations = await prisma.eventRegistration.findMany({
        where: { eventId: event.id },
      });
      expect(registrations).toHaveLength(2);
      for (const registration of registrations) {
        expect(registration.status).toBe(RegistrationStatus.CONFIRMED);
        expect(accepted).toContainEqual(
          expect.objectContaining({
            accepted: true,
            id: registration.id,
            registeredAt: registration.createdAt.toISOString(),
            qrDataUrl: expect.stringMatching(/^data:image\/png;base64,/u),
          }),
        );
      }
    } finally {
      await prisma.event.delete({ where: { id: event.id } });
    }
  });

  it('keeps check-in and check-out in one record and keeps the seat occupied', async () => {
    const operator = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const event = await prisma.event.create({
      data: {
        slug: 'checkin-' + randomUUID(),
        title: 'Sự kiện kiểm thử check-in',
        summary: 'Kiểm thử quét mã QR',
        content: '',
        startsAt: new Date(),
        capacity: 1,
      },
    });
    try {
      const token = security.token();
      const registration = await prisma.eventRegistration.create({
        data: {
          eventId: event.id,
          fullName: 'Khách kiểm thử check-in',
          email: 'checkin-' + randomUUID() + '@test.invalid',
          tokenHash: security.hashToken(token),
          consentAt: new Date(),
        },
      });
      const permissions = ['event.checkin', 'event.read'];
      const actor: AuthUser = {
        id: operator.id,
        email: operator.email,
        fullName: operator.fullName,
        permissions: new Set(permissions),
        assignments: [
          { roleCode: 'EVENT_ADMIN', scopeType: ScopeType.EVENT, scopeId: event.id, permissions },
        ],
      };
      const operations = new OperationsService(prisma, new PolicyService(), security);
      await expect(
        operations.checkin(event.id, actor, { token, type: 'OUT' }),
      ).rejects.toMatchObject({ status: 409, response: { code: 'NOT_CHECKED_IN' } });
      const checkin = await operations.checkin(event.id, actor, { token, type: 'IN' });
      expect(checkin).toEqual({
        registrationId: registration.id,
        type: 'IN',
        createdAt: expect.any(Date),
        fullName: registration.fullName,
      });
      await expect(
        operations.checkin(event.id, actor, { token, type: 'IN' }),
      ).rejects.toMatchObject({ response: { code: 'ALREADY_CHECKED_IN' } });
      const anotherRegistration = {
        fullName: 'Khách đăng ký sau',
        email: 'overflow-' + randomUUID() + '@test.invalid',
        consent: true,
      };
      await expect(publicService.event(event.slug)).resolves.toMatchObject({
        _count: { registrations: 1 },
      });
      await expect(
        publicService.registerEvent(event.slug, anotherRegistration),
      ).rejects.toMatchObject({
        status: 409,
        response: { code: 'EVENT_FULL' },
      });

      const checkout = await operations.checkin(event.id, actor, { token, type: 'OUT' });
      expect(checkout).toMatchObject({
        registrationId: registration.id,
        type: 'OUT',
      });
      await expect(
        operations.checkin(event.id, actor, { token, type: 'OUT' }),
      ).rejects.toMatchObject({ response: { code: 'ALREADY_CHECKED_OUT' } });
      await expect(
        prisma.eventCheckIn.findMany({ where: { registrationId: registration.id } }),
      ).resolves.toEqual([
        {
          registrationId: registration.id,
          checkedInAt: checkin.createdAt,
          checkedOutAt: checkout.createdAt,
        },
      ]);
      await expect(
        operations.registrations(event.id, actor, { mode: 'attended' }),
      ).resolves.toMatchObject({
        items: [
          {
            id: registration.id,
            status: RegistrationStatus.ATTENDED,
            checkin: { checkedInAt: checkin.createdAt, checkedOutAt: checkout.createdAt },
          },
        ],
        counts: { registered: 1, attended: 1, checkedOut: 1 },
      });
      await expect(
        publicService.registerEvent(event.slug, anotherRegistration),
      ).rejects.toMatchObject({
        status: 409,
        response: { code: 'EVENT_FULL' },
      });
    } finally {
      await prisma.event.delete({ where: { id: event.id } });
    }
  });

  it('lists standalone members and keeps private profiles out of the public directory', async () => {
    const suffix = randomUUID().toUpperCase();
    const publicCode = 'PUBLIC-' + suffix;
    const privateCode = 'PRIVATE-' + suffix;
    try {
      await prisma.member.createMany({
        data: [
          { fullName: 'Thành viên công khai', memberCode: publicCode, publicProfile: true },
          { fullName: 'Thành viên riêng tư', memberCode: privateCode },
        ],
      });
      await expect(publicService.member(publicCode)).resolves.toMatchObject({
        fullName: 'Thành viên công khai',
        memberCode: publicCode,
      });
      await expect(publicService.member(privateCode)).rejects.toMatchObject({ status: 404 });
    } finally {
      await prisma.member.deleteMany({ where: { memberCode: { in: [publicCode, privateCode] } } });
    }
  });

  it('logs in an admin-created account without creating a member', async () => {
    const suffix = randomUUID().slice(0, 8);
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const permissions = await prisma.permission.findMany();
    const admin: AuthUser = {
      id: adminUser.id,
      email: adminUser.email,
      fullName: adminUser.fullName,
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
    const context = new AuthContextService(prisma, security);
    const auth = new AuthService(prisma, security, context, mailer);
    const email = `account-${suffix}@test.local`;
    const password = 'DangKy@TichHop123';
    // There is no sign-up: accounts are created by admins, verified from the start.
    const registered = await prisma.user.create({
      data: {
        email,
        fullName: 'Tài khoản Tích hợp',
        passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
        emailVerifiedAt: new Date(),
      },
    });

    const cookieValues = new Map<string, string>();
    const response = {
      cookie(name: string, value: string) {
        cookieValues.set(name, value);
      },
    } as unknown as Response;
    const login = await auth.login({ email, password }, response);
    expect(login.user.id).toBe(registered.id);
    expect(login.user.permissions).not.toContain('member.portal');
    expect(cookieValues.has('gieo_session')).toBe(true);
    const firstToken = cookieValues.get('gieo_session');
    const firstSession = await context.resolve(firstToken);
    expect(firstSession?.user.id).toBe(registered.id);
    expect(firstSession?.user.permissions.has('member.portal')).toBe(false);
    if (!firstSession) throw new Error('First login session was not created.');
    await prisma.session.update({
      where: { id: firstSession.session.id },
      data: { createdAt: new Date(Date.now() - 60_000) },
    });

    await auth.login({ email, password }, response);
    const currentToken = cookieValues.get('gieo_session');
    const current = await context.resolve(currentToken);
    if (!current) throw new Error('Second login session was not created.');
    const sessions = await auth.sessions(current.user, current.session.id);
    expect(sessions.map(({ id }) => id)).toEqual([current.session.id, firstSession.session.id]);
    expect(sessions[0]).toEqual({
      id: current.session.id,
      createdAt: expect.any(Date),
      expiresAt: expect.any(Date),
      current: true,
    });

    const newPassword = 'DangKy@TichHop456';
    await auth.changePassword(current.user, current.session.id, {
      currentPassword: password,
      newPassword,
    });
    await expect(context.resolve(firstToken)).resolves.toBeNull();
    await expect(context.resolve(currentToken)).resolves.toMatchObject({
      user: { id: registered.id },
    });

    const operations = new OperationsService(prisma, new PolicyService(), security);
    const assignment = await operations.assignRole(admin, {
      userId: registered.id,
      roleCode: 'EDITOR',
      scopeType: ScopeType.SELF,
    });
    await expect(context.resolve(currentToken)).resolves.toBeNull();

    await auth.login({ email, password: newPassword }, response);
    const assignedToken = cookieValues.get('gieo_session');
    await expect(context.resolve(assignedToken)).resolves.toMatchObject({
      user: { id: registered.id },
    });
    await operations.revokeRole(assignment.id, admin);
    await expect(context.resolve(assignedToken)).resolves.toBeNull();
  });

  it('makes saved projects public without a publication status', async () => {
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: process.env.SEED_ADMIN_EMAIL! },
    });
    const permissions = ['project.read', 'project.edit'];
    const admin: AuthUser = {
      id: adminUser.id,
      email: adminUser.email,
      fullName: adminUser.fullName,
      permissions: new Set(permissions),
      assignments: [
        {
          roleCode: 'PROJECT_ADMIN',
          scopeType: ScopeType.GLOBAL,
          scopeId: '',
          permissions,
        },
      ],
    };
    const adminService = new AdminService(prisma, new PolicyService(), mediaService);
    const suffix = randomUUID().slice(0, 8);
    const slug = 'test-' + suffix;
    try {
      const project = await adminService.create('projects', admin, {
        slug,
        name: 'Dự án kiểm thử xuất bản',
        summary: 'Mô tả kiểm thử',
        content: 'Nội dung trang chi tiết',
      });
      for (const field of [
        'code',
        'featured',
        'version',
        'seoTitle',
        'seoDescription',
        'publishStatus',
      ]) {
        expect(project).not.toHaveProperty(field);
      }
      await adminService.update('projects', project.id, admin, { name: 'Dự án đã chỉnh sửa' });
      const results = await adminService.list('projects', admin, { q: slug });
      expect(results.items).toEqual([expect.objectContaining({ id: project.id, slug })]);
      await expect(publicService.project(slug)).resolves.toMatchObject({
        name: 'Dự án đã chỉnh sửa',
        content: 'Nội dung trang chi tiết',
      });
      expect((await publicService.home()).projects).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: project.id })]),
      );
    } finally {
      await prisma.project.deleteMany({ where: { slug } });
    }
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
    const adminService = new AdminService(prisma, new PolicyService(), mediaService);
    const suffix = randomUUID().slice(0, 8);
    const [firstCategory, secondCategory] = await Promise.all([
      adminService.create('news-categories', admin, { name: 'Tin nội bộ ' + suffix }),
      adminService.create('news-categories', admin, { name: 'Tin hoạt động ' + suffix }),
    ]);
    const editor = { ...admin, permissions: new Set(['post.read', 'post.edit']) };
    const article = {
      slug: `xss-${suffix}`,
      title: 'Kiểm thử sanitize',
      sapo: 'Nội dung an toàn',
      content: '<script>alert(1)</script><p>Nội dung an toàn</p>',
    };
    await expect(adminService.create('posts', editor, article)).rejects.toMatchObject({
      status: 400,
      response: { code: 'FIELD_REQUIRED' },
    });
    const post = await adminService.create('posts', editor, {
      ...article,
      categoryId: firstCategory.id,
    });
    await expect(publicService.post(post.slug)).resolves.toMatchObject({
      id: post.id,
      publishedAt: expect.any(Date),
    });
    expect(post.content).not.toContain('<script>');
    expect(post.content).not.toContain('alert(1)');

    const updated = await adminService.update('posts', post.id, admin, {
      content: '<script>alert(2)</script><p>Nội dung cập nhật</p>',
      categoryId: secondCategory.id,
    });
    expect(updated.content).toBe('<p>Nội dung cập nhật</p>');
    for (const field of [
      'sourceUrl',
      'sourceName',
      'authorId',
      'author',
      'approvedById',
      'approvedBy',
      'version',
      'status',
      'seoTitle',
      'seoDescription',
    ]) {
      expect(updated).not.toHaveProperty(field);
    }
    expect(updated).not.toHaveProperty('revisions');
    expect(updated).not.toHaveProperty('tags');
    expect(updated.category).toEqual({ id: secondCategory.id, name: secondCategory.name });

    await expect(
      adminService.update('posts', post.id, admin, {
        categoryId: randomUUID(),
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      adminService.update('posts', post.id, admin, {
        categoryId: [firstCategory.id, secondCategory.id],
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(adminService.delete('posts', post.id, admin)).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      adminService.delete('news-categories', firstCategory.id, {
        ...admin,
        permissions: new Set(['post.read']),
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      adminService.update('news-categories', firstCategory.id, admin, { name: 'Tên mới' }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      prisma.newsCategory.delete({ where: { id: secondCategory.id } }),
    ).rejects.toMatchObject({ code: 'P2003' });
    await expect(
      adminService.delete('news-categories', secondCategory.id, admin),
    ).rejects.toMatchObject({ status: 409, response: { code: 'CATEGORY_IN_USE' } });
    const afterDelete = await adminService.get('posts', post.id, admin);
    expect(afterDelete.categoryId).toBe(secondCategory.id);
    await expect(
      adminService.update('posts', post.id, admin, {
        categoryId: null,
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(adminService.delete('news-categories', firstCategory.id, admin)).resolves.toEqual({
      deleted: true,
    });

    expect(adminService.schema('posts', editor).fields.map(({ key }) => key)).not.toContain(
      'publishedAt',
    );
    await adminService.update('posts', post.id, editor, { title: 'Tiêu đề đã chỉnh sửa' });
    await expect(publicService.post(post.slug)).resolves.toMatchObject({
      title: 'Tiêu đề đã chỉnh sửa',
      publishedAt: post.publishedAt,
    });

    await expect(
      mediaService.uploadImage(
        {
          originalname: 'evil.svg',
          buffer: Buffer.from('<svg onload=alert(1)>'),
        } as Express.Multer.File,
        admin,
        'content',
      ),
    ).rejects.toThrow('Chỉ hỗ trợ ảnh PNG, JPEG hoặc WebP');
  });

  it('uses the same password-reset response for existing and unknown emails', async () => {
    const resetMailer = new MailerService(prisma, security);
    resetMailer.queue = () => Promise.resolve('password-reset-test');
    const auth = new AuthService(
      prisma,
      security,
      new AuthContextService(prisma, security),
      resetMailer,
    );
    const unknown = await auth.forgotPassword({ email: `unknown-${randomUUID()}@test.local` });
    const known = await auth.forgotPassword({ email: process.env.SEED_ADMIN_EMAIL! });
    expect(unknown.message).toBe(known.message);
  });

  it('filters public resources with English API names and values', async () => {
    const suffix = randomUUID().slice(0, 8);
    const project = await prisma.project.create({
      data: {
        slug: `api-${suffix}`,
        name: 'English API Filter',
        summary: 'Filter by English field',
        content: '',
        category: { connect: { name: 'Di sản văn hóa' } },
        status: 'ACTIVE',
      },
    });
    const newsCategory = await prisma.newsCategory.create({
      data: { name: 'Test post ' + suffix },
    });
    const eventCategory = await prisma.eventCategory.create({
      data: { name: 'Test event ' + suffix },
    });
    const post = await prisma.news.create({
      data: {
        slug: `api-post-${suffix}`,
        title: 'English category filter',
        sapo: 'Category test',
        content: 'Content',
        publishedAt: new Date(),
        categoryId: newsCategory.id,
      },
    });
    const past = await prisma.event.create({
      data: {
        slug: `past-${suffix}`,
        title: 'Past event',
        summary: 'Past filter',
        content: '',
        startsAt: new Date(Date.now() - 172_800_000),
        endsAt: new Date(Date.now() - 86_400_000),
        venue: 'Past venue',
        categoryId: eventCategory.id,
      },
    });
    await prisma.event.create({
      data: {
        slug: `future-${suffix}`,
        title: 'Future event',
        summary: 'Future filter',
        content: '',
        startsAt: new Date(Date.now() + 172_800_000),
        endsAt: new Date(Date.now() + 259_200_000),
        venue: 'Future venue',
        categoryId: eventCategory.id,
      },
    });

    const filteredProjects = await publicService.projects({ field: 'heritage', status: 'ACTIVE' });
    expect(filteredProjects.items.map((item) => item.id)).toContain(project.id);
    expect(filteredProjects.selectedCategoryId).toBe(project.categoryId);
    await expect(publicService.project(project.slug)).resolves.toMatchObject({
      field: 'Di sản văn hóa',
      category: { id: project.categoryId, name: 'Di sản văn hóa' },
    });
    expect(
      (await publicService.projects({ field: 'education' })).items.map((item) => item.id),
    ).not.toContain(project.id);
    const filteredPosts = await publicService.posts({ category: newsCategory.id });
    expect(filteredPosts.items.map((item) => item.id)).toEqual([post.id]);
    const legacyPosts = await publicService.posts({ category: 'test-post-' + suffix });
    expect(legacyPosts.selectedCategoryId).toBe(newsCategory.id);
    const postDetail = await publicService.post(post.slug);
    expect(postDetail.category).toEqual(newsCategory);
    expect(postDetail).not.toHaveProperty('tags');
    const filteredEvents = await publicService.events({ time: 'past', type: eventCategory.id });
    expect(filteredEvents.selectedCategoryId).toBe(eventCategory.id);
    expect(filteredEvents.items.map((item) => item.id)).toEqual([past.id]);
    await expect(
      prisma.eventCategory.delete({ where: { id: eventCategory.id } }),
    ).rejects.toMatchObject({ code: 'P2003' });
    await expect(
      prisma.projectCategory.delete({ where: { id: project.categoryId! } }),
    ).rejects.toMatchObject({ code: 'P2003' });
  });

  it('includes seeded projects in the public API', async () => {
    await expect(publicService.project('gieo-unitour')).resolves.toMatchObject({
      slug: 'gieo-unitour',
    });
    const home = await publicService.home();
    expect(Object.keys(home.page.props).sort()).toEqual(
      [
        'seo',
        'hero',
        'intro',
        'pillars',
        'stats',
        'projects',
        'events',
        'members',
        'news',
        'partners',
      ].sort(),
    );
    expect(home.stats.projects).toBe(await prisma.project.count());
  });
});
