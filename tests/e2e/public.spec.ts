import AxeBuilder from '@axe-core/playwright';
import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createPrismaAdapter, PrismaClient } from '../../packages/database';

test('public content comes from the seeded CMS and remains responsive', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/GIEO GIÁ TRỊ/);
  await expect(page.getByText('Năm trụ cột, một hành trình chung')).toBeVisible();
  await expect(
    page.getByText(
      'Các dự án sẽ xuất hiện sau khi được công bố.',
    ),
  ).toBeVisible();
  await page.screenshot({ path: '.artifacts/home-desktop.png', fullPage: true });
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Điều hướng di động' })).toBeVisible();
  await page.screenshot({ path: '.artifacts/home-mobile.png', fullPage: true });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test('contact form saves a request and admin can mark it as responded', async ({ page }) => {
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  expect(databaseUrl.pathname).toBe('/gieo_test');
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl.toString()) });
  const email = 'e2e-' + randomUUID() + '@test.local';
  const message = 'Nội dung kiểm thử form liên hệ thật trên PostgreSQL.';
  try {
    await page.goto('/contact');
    await page.getByLabel('Họ tên').fill('Người kiểm thử E2E');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Nội dung chi tiết').fill(message);
    await expect(page.getByLabel('Điện thoại')).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Nhu cầu' })).toHaveCount(0);
    await page.getByRole('checkbox').check();
    const submitted = page.waitForResponse((response) => response.url().endsWith('/public/contacts'));
    await page.getByRole('button', { name: 'Gửi thông tin kết nối' }).click();
    const response = await submitted;
    expect(response.ok()).toBe(true);
    expect(await response.json()).toEqual({
      accepted: true,
      message: 'GIEO đã tiếp nhận thông tin kết nối của bạn.',
    });
    await expect(page.locator('form').getByRole('status')).toBeVisible();
    const saved = await prisma.contact.findFirstOrThrow({ where: { email } });
    expect(saved).toMatchObject({ email, message, status: 'NEW' });

    await page.goto('/login');
    await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/contact');
    await page.getByRole('searchbox', { name: 'Tìm kiếm', exact: true }).fill(email);
    await page.getByRole('button').filter({ hasText: email }).click();
    const detail = page.getByRole('dialog', { name: 'Liên hệ' });
    await expect(detail.getByLabel('Email')).toHaveValue(email);
    await expect(detail.getByLabel('Nội dung')).toHaveValue(message);
    await expect(detail.getByLabel('Nội dung')).not.toBeEditable();
    await detail.getByRole('combobox', { name: 'Trạng thái' }).click();
    await page.getByRole('option', { name: 'Đã phản hồi', exact: true }).click();
    await detail.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(detail).toHaveCount(0);
    await expect(prisma.contact.findUnique({ where: { id: saved.id } })).resolves.toMatchObject({
      status: 'RESPONDED',
    });
  } finally {
    await prisma.contact.deleteMany({ where: { email } });
    await prisma.$disconnect();
  }
});

test('legacy Vietnamese routes redirect to their English equivalents', async ({ page }) => {
  await page.goto('/du-an');
  expect(new URL(page.url()).pathname).toBe('/projects');
  await page.goto('/dang-nhap');
  expect(new URL(page.url()).pathname).toBe('/login');
  await page.goto('/lien-he');
  expect(new URL(page.url()).pathname).toBe('/contact');
});

test('legal registration gate is real and no mock form appears', async ({ page }) => {
  await page.goto('/register');
  await expect(page.getByRole('heading', { name: 'Đăng ký chưa được mở' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Liên hệ GIEO' })).toHaveAttribute('href', '/contact');
  await expect(page.getByRole('button', { name: 'Tạo tài khoản' })).toHaveCount(0);
});

test('header hides login/join clutter and expands search inline', async ({ page }) => {
  await page.goto('/');
  const header = page.locator('header[data-site-header]');
  await expect(header.getByRole('link', { name: 'Đăng nhập' })).toHaveCount(0);
  await expect(header.getByRole('link', { name: 'Tham gia GIEO' })).toHaveCount(0);

  await header.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  const searchInput = header.getByRole('searchbox', { name: 'Tìm kiếm trên GIEO' });
  await expect(searchInput).toBeVisible();
  await expect(searchInput).toBeFocused();
  expect(new URL(page.url()).pathname).toBe('/');
  await page.keyboard.press('Escape');
  await expect(header.getByRole('button', { name: 'Tìm kiếm', exact: true })).toBeFocused();
});
