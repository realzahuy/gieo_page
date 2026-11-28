import { expect, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

export async function expectNoHorizontalOverflow(page: Page, label: string) {
  const size = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(size.content, label).toBeLessThanOrEqual(size.viewport + 1);
}
export async function designScreenshot(page: Page, name: string) {
  await mkdir('.artifacts/design', { recursive: true });
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager';
    await Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));
    await document.fonts.ready;
  });
  await page.screenshot({
    path: `.artifacts/design/${name}.png`,
    fullPage: true,
    animations: 'disabled',
  });
}
