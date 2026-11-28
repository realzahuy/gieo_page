import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { designScreenshot, expectNoHorizontalOverflow } from './design-helpers';

test('public and auth templates are fluid at every requested viewport', async ({ page }) => {
  test.setTimeout(180_000);
  const widths = [320, 375, 390, 480, 640, 768, 900, 1024, 1152, 1280, 1440, 1920];
  const routes = [
    '/',
    '/about',
    '/projects',
    '/members',
    '/news',
    '/events',
    '/contact',
    '/search',
    '/login',
    '/register',
    '/forgot-password',
    '/verify-email',
    '/verify/certificate/design-invalid',
    '/missing-design-page',
  ];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 960 });
      await expectNoHorizontalOverflow(page, `${route} at ${width}px`);
    }
    if (['/about', '/projects', '/contact', '/login'].includes(route)) {
      for (const width of [320, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await designScreenshot(page, `${route.slice(1)}-${width}`);
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Điều hướng di động' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Mở menu' })).toBeFocused();
  const mobileAccessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
  expect(mobileAccessibility.violations).toEqual([]);
  await designScreenshot(page, 'home-390');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await designScreenshot(page, 'home-1440');
  await expect(page.locator('[aria-labelledby="hero-title"] img').first()).toBeVisible();
  const broken = await page.evaluate(() =>
    [...document.images]
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.src),
  );
  expect(broken).toEqual([]);
});

test('published detail and member portal templates work with isolated test records', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  expect(databaseUrl.pathname).toBe('/gieo_test');
  const requireDatabase = createRequire(resolve('packages/database/package.json'));
  const requireApi = createRequire(resolve('apps/api/package.json'));
  const { PrismaClient } = requireDatabase('@prisma/client');
  const argon2 = requireDatabase('argon2');
  const { SecurityService } = requireApi(
    resolve('apps/api/dist/common/services/security.service.js'),
  );
  const security = new SecurityService();
  const prisma = new PrismaClient();
  const suffix = randomUUID();
  const email = `design-${suffix}@test.local`;
  const password = randomUUID();
  const token = security.token();
  let userId: string | undefined;
  let memberId: string | undefined;
  let projectId: string | undefined;
  let postId: string | undefined;
  let eventId: string | undefined;
  try {
    const user = await prisma.user.create({
      data: {
        email,
        fullName: 'Thành viên kiểm thử giao diện',
        passwordHash: await argon2.hash(password),
        emailVerifiedAt: new Date(),
        roles: { create: { role: { connect: { code: 'MEMBER' } } } },
      },
    });
    userId = user.id;
    const member = await prisma.member.create({
      data: {
        userId,
        memberCode: `TEST-${suffix}`,
        status: 'ACTIVE',
        joinedAt: new Date(),
        publicProfile: true,
        publicBio: 'Hồ sơ chỉ phục vụ kiểm thử tự động trong database gieo_test.',
        verificationTokenHash: security.hashToken(token),
        verificationTokenCiphertext: security.encrypt(token),
      },
    });
    memberId = member.id;
    const project = await prisma.project.create({
      data: {
        code: `DESIGN-${suffix}`,
        slug: `design-${suffix}`,
        translationKey: `design-${suffix}`,
        name: 'Dự án kiểm thử giao diện',
        summary: 'Dữ liệu chỉ phục vụ kiểm thử tự động, không phải dự án chính thức của GIEO.',
        content:
          'Nội dung kiểm thử khả năng đọc của trang chi tiết.\n\nĐoạn văn thứ hai dùng kiểm tra khoảng cách và bố cục responsive.',
        publishStatus: 'PUBLISHED',
        status: 'ACTIVE',
        roleOfGieo: 'Dữ liệu kiểm thử',
        coverImageUrl: '/images/bat-trang.webp',
      },
    });
    projectId = project.id;
    const post = await prisma.post.create({
      data: {
        slug: `design-${suffix}`,
        translationKey: `design-${suffix}`,
        title: 'Bài viết kiểm thử giao diện',
        sapo: 'Nội dung chỉ có trong cơ sở dữ liệu kiểm thử.',
        content: 'Đoạn nội dung kiểm thử.\n\nKiểm tra khả năng đọc trên màn hình nhỏ.',
        authorId: userId,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        coverImageUrl: '/images/dong-son.webp',
      },
    });
    postId = post.id;
    const event = await prisma.event.create({
      data: {
        slug: `design-${suffix}`,
        translationKey: `design-${suffix}`,
        title: 'Sự kiện kiểm thử giao diện',
        summary: 'Không phải thông báo sự kiện chính thức. Dữ liệu chỉ dùng cho kiểm thử.',
        content: 'Kiểm tra bố cục thông tin sự kiện và biểu mẫu đăng ký.',
        publishStatus: 'PUBLISHED',
        coverImageUrl: '/images/hoi-an.webp',
      },
    });
    eventId = event.id;
    const routes = [
      `/projects/${project.slug}`,
      `/news/${post.slug}`,
      `/events/${event.slug}`,
      `/members/${member.memberCode}`,
      `/verify/member-card/${token}`,
    ];
    for (const [index, route] of routes.entries()) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByText('Hành trình sẽ sớm tiếp tục.')).toHaveCount(0);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await expectNoHorizontalOverflow(page, `detail ${index} at ${width}`);
        if (width === 390 || width === 1440)
          await designScreenshot(page, `detail-${index}-${width}`);
      }
    }
    await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page).toHaveURL(/\/portal$/);
    const portalRoutes = [
      '',
      '/profile',
      '/member-card',
      '/projects',
      '/events',
      '/contributions',
      '/community-hours',
      '/certificates',
      '/library',
      '/notifications',
      '/network',
      '/ideas',
      '/security',
    ];
    for (const route of portalRoutes) {
      await page.goto('/portal' + route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByText('Hành trình sẽ sớm tiếp tục.')).toHaveCount(0);
      for (const width of [320, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await expectNoHorizontalOverflow(page, `portal${route} at ${width}`);
        if ([390, 1440].includes(width) && ['', '/profile', '/member-card'].includes(route))
          await designScreenshot(page, `portal-${route.slice(1) || 'overview'}-${width}`);
      }
    }
  } finally {
    if (postId) await prisma.post.delete({ where: { id: postId } });
    if (eventId) await prisma.event.delete({ where: { id: eventId } });
    if (projectId) await prisma.project.delete({ where: { id: projectId } });
    if (memberId) await prisma.member.delete({ where: { id: memberId } });
    if (userId) await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  }
});
