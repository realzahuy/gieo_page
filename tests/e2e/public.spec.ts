import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('public content comes from the seeded CMS and remains responsive', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/GIEO GIÁ TRỊ/);
  await expect(page.getByText('Năm trụ cột, một hành trình chung')).toBeVisible();
  await expect(
    page.getByText(
      'Các dự án sẽ xuất hiện sau khi tên, vai trò, trạng thái và quyền công bố được xác nhận.',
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

test('contact form writes a real request and returns its database code', async ({ page }) => {
  const email = `e2e-${Date.now()}@test.local`;
  await page.goto('/contact');
  await page.getByLabel('Họ tên *').fill('Ngưởi kiểm thử E2E');
  await page.getByLabel('Đơn vị / tổ chức').fill('KIỂM THỬ TỰ ĐỘNG');
  await page.getByLabel('Email *').fill(email);
  await page.getByLabel('Nhu cầu *').selectOption({ label: 'Hợp tác tổ chức' });
  await page
    .getByLabel('Nội dung chi tiết *')
    .fill('Nội dung kiểm thử form liên hệ thật trên PostgreSQL.');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Gửi thông tin kết nối' }).click();
  await expect(page.getByText(/Mã yêu cầu: GIEO-CONTACT-/)).toBeVisible();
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
  await expect(
    page.getByText(
      'Trong thời gian chờ mở đăng ký, bạn vẫn có thể chia sẻ ý tưởng hoặc gửi lời kết nối tới GIEO.',
    ),
  ).toBeVisible();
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
