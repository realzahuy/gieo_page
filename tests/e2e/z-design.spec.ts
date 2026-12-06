import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createPrismaAdapter, PrismaClient } from '../../packages/database';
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
  const home = await page.request.get('/api/v1/public/home');
  expect(home.ok()).toBe(true);
  const heroImage = (await home.json()).page.props.hero.image;
  await expect(page.locator('[aria-labelledby="hero-title"] img')).toHaveCount(heroImage ? 1 : 0);
  const broken = await page.evaluate(() =>
    [...document.images]
      .filter((image) => image.complete && image.naturalWidth === 0)
      .map((image) => image.src),
  );
  expect(broken).toEqual([]);
});

test('published detail and standalone member directory work with isolated test records', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  expect(databaseUrl.pathname).toBe('/gieo_test');
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl.toString()) });
  const suffix = randomUUID();
  const email = `design-${suffix}@test.local`;
  let userId: string | undefined;
  let memberId: string | undefined;
  let projectId: string | undefined;
  let postId: string | undefined;
  let eventId: string | undefined;
  const coverImageUrl = '/api/v1/media/files/' + suffix;
  const objectKey = 'site/test-' + suffix + '.png';
  const fixtureUrl = 'http://127.0.0.1:4002/gieo-media-test/' + objectKey;
  try {
    const cover = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAC0lEQVQImWM4eO8cVsQwtCQApgybQStMGlIAAAAASUVORK5CYII=',
      'base64',
    );
    const stored = await page.request.put(fixtureUrl, {
      data: cover,
      headers: { 'Content-Type': 'image/png' },
    });
    expect(stored.ok()).toBe(true);
    await prisma.media.create({
      data: {
        id: suffix,
        url: coverImageUrl,
        storageId: 'r2',
        objectKey,
        mimeType: 'image/png',
        size: cover.length,
      },
    });
    const user = await prisma.user.create({
      data: {
        email,
        fullName: 'Thành viên kiểm thử giao diện',
        passwordHash: 'disabled-test-account',
        isActive: false,
      },
    });
    userId = user.id;
    const member = await prisma.member.create({
      data: {
        memberCode: 'TEST-' + suffix.toUpperCase(),
        fullName: user.fullName,
        joinedAt: new Date(),
        publicProfile: true,
        publicBio: 'Hồ sơ chỉ phục vụ kiểm thử tự động trong database gieo_test.',
      },
    });
    memberId = member.id;
    const project = await prisma.project.create({
      data: {
        slug: `design-${suffix}`,
        name: 'Dự án kiểm thử giao diện',
        summary: 'Dữ liệu chỉ phục vụ kiểm thử tự động, không phải dự án chính thức của GIEO.',
        content:
          'Nội dung kiểm thử khả năng đọc của trang chi tiết.\n\nĐoạn văn thứ hai dùng kiểm tra khoảng cách và bố cục responsive.',
        status: 'ACTIVE',
        coverImageUrl,
      },
    });
    projectId = project.id;
    const category = await prisma.newsCategory.findUniqueOrThrow({
      where: { name: 'Tin hoạt động' },
    });
    const post = await prisma.news.create({
      data: {
        slug: `design-${suffix}`,
        title: 'Bài viết kiểm thử giao diện',
        sapo: 'Nội dung chỉ có trong cơ sở dữ liệu kiểm thử.',
        content: 'Đoạn nội dung kiểm thử.\n\nKiểm tra khả năng đọc trên màn hình nhỏ.',
        categoryId: category.id,
        publishedAt: new Date(),
        coverImageUrl,
      },
    });
    postId = post.id;
    const event = await prisma.event.create({
      data: {
        slug: `design-${suffix}`,
        title: 'Sự kiện kiểm thử giao diện',
        summary: 'Không phải thông báo sự kiện chính thức. Dữ liệu chỉ dùng cho kiểm thử.',
        content: 'Kiểm tra bố cục thông tin sự kiện và biểu mẫu đăng ký.',
        coverImageUrl,
      },
    });
    eventId = event.id;
    const routes = [
      `/projects/${project.slug}`,
      `/news/${post.slug}`,
      `/events/${event.slug}`,
      `/members/${member.memberCode}`,
    ];
    for (const [index, route] of routes.entries()) {
      await page.goto(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByText('Hành trình sẽ sớm tiếp tục.')).toHaveCount(0);
      if (route.startsWith('/events/')) {
        await expect(page).toHaveTitle(/Sự kiện kiểm thử giao diện/);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute(
          'content',
          event.summary,
        );
      }
      if (route.startsWith('/news/')) {
        await expect(page).toHaveTitle(/Bài viết kiểm thử giao diện/);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute(
          'content',
          post.sapo,
        );
      }
      if (route.startsWith('/projects/')) {
        await expect(page).toHaveTitle(/Dự án kiểm thử giao diện/);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute(
          'content',
          project.summary,
        );
        await expect(page.getByText('Nội dung kiểm thử khả năng đọc của trang chi tiết.', { exact: true })).toBeVisible();
        await expect(page.getByRole('link', { name: /Liên hệ (tham gia|hợp tác)/ })).toHaveCount(0);
      }
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await expectNoHorizontalOverflow(page, `detail ${index} at ${width}`);
        if (width === 390 || width === 1440)
          await designScreenshot(page, `detail-${index}-${width}`);
      }
    }
    for (const route of ['/portal', '/portal/member-card', '/verify/member-card/old-card']) {
      const response = await page.goto(route);
      expect(response?.status()).toBe(404);
    }
  } finally {
    if (postId) await prisma.news.delete({ where: { id: postId } });
    if (eventId) await prisma.event.delete({ where: { id: eventId } });
    if (projectId) await prisma.project.delete({ where: { id: projectId } });
    if (memberId) await prisma.member.delete({ where: { id: memberId } });
    if (userId) await prisma.user.delete({ where: { id: userId } });
    await prisma.media.deleteMany({ where: { id: suffix } });
    await page.request.delete(fixtureUrl);
    await prisma.$disconnect();
  }
});
