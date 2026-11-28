import { expect, test } from '@playwright/test';
import { designScreenshot, expectNoHorizontalOverflow } from './design-helpers';

test('admin can log in with email and password and access real CMS data', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/login');
  await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/projects');
  await expect(page.getByRole('heading', { name: 'Quản trị dự án' })).toBeVisible();
  await expect(page.getByText('GDA001').first()).toBeVisible();
  await page
    .getByRole('row')
    .filter({ hasText: 'GDA001' })
    .first()
    .getByRole('button', { name: 'Xem / sửa' })
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('input[name="name"]')).toHaveValue(
    'Hành trình Di sản Cộng đồng – Văn hóa Trống đồng Việt Nam',
  );

  await page.getByRole('button', { name: 'Đóng', exact: true }).click();
  const serverErrors: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 500) serverErrors.push(response.url());
  });
  const moduleTabs: Record<string, string[]> = {
    news: ['Chuyên mục'],
    network: ['Chapters'],
    certificates: ['Mẫu chứng nhận'],
    library: ['Media'],
    email: ['Mẫu email'],
    seo: ['Navigation'],
  };
  const modules = [
    '',
    'pages',
    'members',
    'projects',
    'events',
    'news',
    'network',
    'partners',
    'contributions',
    'certificates',
    'library',
    'contact',
    'email',
    'reports',
    'seo',
    'access',
    'audit',
    'settings',
  ];
  for (const module of modules) {
    await page.goto('/admin' + (module ? '/' + module : ''));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      await expectNoHorizontalOverflow(page, 'admin/' + module + ' at ' + width);
      if ([390, 1440].includes(width) && ['', 'projects'].includes(module))
        await designScreenshot(page, 'admin-' + (module || 'dashboard') + '-' + width);
    }
    for (const label of moduleTabs[module] ?? []) {
      await page.getByRole('button', { name: label, exact: true }).click();
      await page.waitForLoadState('networkidle');
    }
  }
  expect(serverErrors).toEqual([]);
});
