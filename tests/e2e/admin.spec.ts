import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createPrismaAdapter, PrismaClient, type Prisma } from '../../packages/database';
import { designScreenshot, expectNoHorizontalOverflow, uploadInlineImage } from './design-helpers';

test('project images use the stored URL in admin and public pages', async ({ page }) => {
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  expect(databaseUrl.pathname).toBe('/gieo_test');
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl.toString()) });
  const slug = 'thumbnail-' + randomUUID();
  let mediaId: string | undefined;
  try {
    await prisma.project.create({
      data: {
        slug,
        name: 'Dự án kiểm tra ảnh đã lưu',
        summary: 'Kiểm tra ảnh bìa trong admin',
        content: '<p>Nội dung kiểm thử</p>',
        category: { connect: { name: 'Di sản văn hóa' } },
      },
    });
    await page.goto('/login');
    await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/projects');
    const search = page.getByRole('searchbox', { name: 'Tìm kiếm', exact: true });
    await search.fill(slug);
    const row = page.getByRole('button').filter({ hasText: slug });
    await expect(row).toBeVisible();
    await expect(row.locator('img')).toHaveCount(0);
    await row.click();
    const image = await uploadInlineImage(page, 'Ảnh đại diện');
    mediaId = image.id;
    await expect(prisma.media.findUnique({ where: { id: image.id } })).resolves.toMatchObject({
      storageId: 'r2',
    });
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const thumbnail = row.locator('img');
    await expect(thumbnail).toHaveAttribute('src', image.url);
    await expect
      .poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);

    await page.goto('/projects/' + slug);
    const photo = page.locator('img[src="' + image.url + '"]');
    await expect(photo).toBeVisible();
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  } finally {
    await prisma.project.deleteMany({ where: { slug } });
    if (mediaId) await prisma.media.deleteMany({ where: { id: mediaId } });
    await prisma.$disconnect();
  }
});

test('admin can log in with email and password and access real CMS data', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/login');
  await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('navigation', { name: 'Quản trị' }).getByRole('link', { name: 'Thành viên', exact: true })).toHaveCount(0);
  await page.goto('/admin/projects');
  await expect(page.getByRole('heading', { name: 'Dự án', level: 1 })).toBeVisible();
  const firstProjectSlug = 'hanh-trinh-di-san-van-hoa-trong-dong';
  await page.getByRole('searchbox', { name: 'Tìm kiếm', exact: true }).fill(firstProjectSlug);
  await page.getByRole('button').filter({ hasText: firstProjectSlug }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('input[name="name"]')).toHaveValue(
    'Hành trình Di sản Cộng đồng – Văn hóa Trống đồng Việt Nam',
  );

  await expect(page.getByRole('combobox', { name: 'Lĩnh vực' })).toHaveValue('Di sản văn hóa');

  const serverErrors: string[] = [];
  page.on('response', (response) => {
    if (response.status() >= 500) serverErrors.push(response.url());
  });
  const moduleTabs: Record<string, string[]> = {
    events: ['Người đăng ký', 'Người tham gia'],
    email: ['Mẫu email'],
    seo: ['Chuyển hướng'],
  };
  const categoryModules = new Map([
    ['projects', { add: 'Thêm dự án', category: 'Di sản văn hóa' }],
    ['events', { add: 'Thêm sự kiện', category: 'Workshop' }],
    ['news', { add: 'Thêm bài viết', category: 'Tin hoạt động' }],
  ]);
  const modules = [
    '',
    'pages',
    'projects',
    'events',
    'attendance',
    'news',
    'network',
    'partners',
    'contact',
    'email',
    'reports',
    'seo',
    'access',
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
    if (module === 'access') await expect(page.getByText('Coming soon', { exact: true })).toBeVisible();
    if (module === 'projects' || module === 'news') {
      const pagination = page.getByRole('navigation', { name: 'Phân trang' });
      await expect(pagination.getByRole('button', { name: '1', exact: true })).toHaveAttribute('aria-current', 'page');
      await pagination.getByRole('button', { name: 'Trang sau' }).click();
      await expect(pagination.getByRole('button', { name: '2', exact: true })).toHaveAttribute('aria-current', 'page');
      await pagination.getByRole('button', { name: 'Trang trước' }).click();
      await expect(pagination.getByRole('button', { name: '1', exact: true })).toHaveAttribute('aria-current', 'page');
    }
    const categoryModule = categoryModules.get(module);
    if (categoryModule) {
      const manage = page.getByRole('button', { name: 'Quản lý thể loại' });
      const add = page.getByRole('button', { name: categoryModule.add, exact: true });
      expect((await manage.boundingBox())!.x).toBeLessThan((await add.boundingBox())!.x);
      await manage.click();
      const dialog = page.getByRole('dialog', { name: 'Quản lý thể loại' });
      await expect(dialog.getByText(categoryModule.category, { exact: true })).toBeVisible();
      await page.setViewportSize({ width: 320, height: 720 });
      await expectNoHorizontalOverflow(page, 'category dialog for ' + module);
      const input = dialog.getByRole('textbox', { name: 'Tên thể loại' });
      const addCategory = dialog.getByRole('button', { name: 'Thêm', exact: true });
      const { inputBox, addBox } = await input.evaluate((element) => {
        const submit = element.closest('form')?.querySelector('button[type="submit"]');
        if (!submit) throw new Error('Missing category submit button');
        const inputRect = element.getBoundingClientRect();
        const submitRect = submit.getBoundingClientRect();
        return {
          inputBox: { height: inputRect.height, y: inputRect.y },
          addBox: { height: submitRect.height, y: submitRect.y },
        };
      });
      expect(addBox.height).toBeCloseTo(inputBox.height, 0);
      expect(addBox.y).toBeCloseTo(inputBox.y, 0);
      await expect(dialog.getByRole('button', { name: /^Sửa / })).toHaveCount(0);
      if (module === 'projects') {
        await dialog.getByRole('button', { name: 'Xóa ' + categoryModule.category, exact: true }).click();
        await dialog.getByRole('button', { name: 'Xóa thể loại', exact: true }).click();
        await expect(dialog.getByRole('alert')).toContainText('Thể loại đang được sử dụng');
        await expect(dialog.getByText(categoryModule.category, { exact: true })).toBeVisible();
        await dialog.getByRole('button', { name: 'Hủy', exact: true }).click();
      }
      const name = 'Thể loại kiểm thử ' + randomUUID().slice(0, 8);
      await input.fill(name);
      await addCategory.click();
      await expect(dialog.getByText(name, { exact: true })).toBeVisible();
      await dialog.getByRole('button', { name: 'Xóa ' + name, exact: true }).click();
      await dialog.getByRole('button', { name: 'Xóa thể loại', exact: true }).click();
      await expect(dialog.getByText(name, { exact: true })).toHaveCount(0);
      await dialog.getByRole('button', { name: 'Đóng', exact: true }).click();
      await expect(manage).toBeFocused();
    }
    for (const label of moduleTabs[module] ?? []) {
      await page.getByRole('button', { name: label, exact: true }).click();
      await page.waitForLoadState('networkidle');
    }
  }
  expect(serverErrors).toEqual([]);
});

test('selects exactly one news category in admin', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/news');
  await page.getByRole('button', { name: 'Thêm bài viết', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Thêm bài viết' });
  await expect(form.locator('input[name="publishedAt"]')).toHaveCount(0);
  const category = form.getByRole('combobox', { name: 'Thể loại' });
  await expect(category).toHaveAttribute('aria-required', 'true');
  await category.click();
  await page.getByRole('option', { name: 'Tin hoạt động', exact: true }).click();
  await expect(category).toHaveValue('Tin hoạt động');
  await category.click();
  await page.getByRole('option', { name: 'Thông báo', exact: true }).click();
  await expect(category).toHaveValue('Thông báo');
});

test('configures featured news by ID and serves its public slug', async ({ page }) => {
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  expect(databaseUrl.pathname).toBe('/gieo_test');
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl.toString()) });
  const suffix = randomUUID();
  let postId: string | undefined;
  const newsPage = await prisma.page.findUniqueOrThrow({ where: { slug: 'news' } });
  try {
    const post = await prisma.news.create({
      data: {
        slug: 'featured-test-' + suffix,
        title: 'Tin nổi bật kiểm thử ' + suffix,
        sapo: 'Tóm tắt tin kiểm thử',
        content: '<p>Nội dung tin kiểm thử</p>',
        category: { connect: { name: 'Tin hoạt động' } },
      },
    });
    postId = post.id;

    await page.goto('/login');
    await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/pages');
    await page.getByRole('button', { name: /\/news\b/ }).click();
    const picker = page.getByRole('combobox', { name: 'Bài viết nổi bật' });
    await picker.fill(post.title);
    await page.getByRole('option', { name: post.title, exact: true }).click();
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Đã lưu', exact: true })).toBeVisible();
    const stored = await prisma.page.findUniqueOrThrow({ where: { id: newsPage.id } });
    expect(stored.props).toMatchObject({ featuredPostId: post.id });

    const publicPage = await page.request.get('/api/v1/public/pages/news');
    expect(publicPage.ok()).toBe(true);
    const { props } = await publicPage.json();
    expect(props.featuredPost).toBe(post.slug);
    expect(props).not.toHaveProperty('featuredPostId');

    await page.goto('/news?q=excluded-' + suffix);
    const lead = page.locator('[data-variant="lead"]');
    await expect(lead).toHaveAttribute('href', '/news/' + post.slug);

    await prisma.news.update({
      where: { id: post.id },
      data: { publishedAt: new Date(Date.now() + 86_400_000) },
    });
    const updatedPublicPage = await page.request.get('/api/v1/public/pages/news');
    expect((await updatedPublicPage.json()).props.featuredPost).toBe(post.slug);
    const publicPost = await page.request.get('/api/v1/public/posts/' + post.slug);
    expect(publicPost.ok()).toBe(true);
  } finally {
    await prisma.page.update({
      where: { id: newsPage.id },
      data: { props: newsPage.props as Prisma.InputJsonValue },
    });
    if (postId) await prisma.news.delete({ where: { id: postId } });
    await prisma.$disconnect();
  }
});

test('manages member groups without chapters', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/network');
  await expect(page.getByRole('button', { name: 'Chapter', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Thêm nhóm', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Thêm nhóm' });
  await expect(form.getByRole('textbox', { name: 'Tên nhóm' })).toBeVisible();
  await expect(form.getByRole('textbox', { name: 'Mô tả' })).toHaveCount(0);
  await expect(form.getByRole('combobox', { name: 'Chapter' })).toHaveCount(0);

  const home = await page.request.get('/api/v1/public/home');
  expect(home.ok()).toBe(true);
  expect((await home.json()).stats).not.toHaveProperty('chapters');
});

test('types beside an uploaded image in the article editor', async ({ page }) => {
  const databaseUrl = new URL(process.env.DATABASE_URL!);
  expect(databaseUrl.pathname).toBe('/gieo_test');
  const prisma = new PrismaClient({ adapter: createPrismaAdapter(databaseUrl.toString()) });
  const suffix = randomUUID();
  const slug = 'image-caret-' + suffix;
  const title = 'Bài kiểm thử con trỏ ảnh ' + suffix;
  let mediaId: string | undefined;
  try {
    await prisma.news.create({
      data: {
        slug,
        title,
        sapo: 'Kiểm thử soạn chữ cạnh ảnh.',
        content: '<p>Dòng dẫn</p><p></p>',
        category: { connect: { name: 'Tin hoạt động' } },
      },
    });

    await page.goto('/login');
    await page.getByLabel('Email').fill(process.env.SEED_ADMIN_EMAIL!);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env.SEED_ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/admin/news');
    await page.getByRole('searchbox', { name: 'Tìm kiếm', exact: true }).fill(slug);
    await page.getByRole('button').filter({ hasText: title }).click();
    await page.getByRole('button', { name: 'Soạn thảo', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Nội dung', exact: true });
    const editor = dialog.locator('.tiptap');
    await editor.locator('p').last().click();
    const chooser = page.waitForEvent('filechooser');
    await dialog.getByRole('button', { name: 'Chèn ảnh', exact: true }).click();
    await (
      await chooser
    ).setFiles({
      name: 'caret-test.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAC0lEQVQImWM4eO8cVsQwtCQApgybQStMGlIAAAAASUVORK5CYII=',
        'base64',
      ),
    });
    const image = editor.locator('[data-resize-wrapper] img');
    await expect(image).toBeVisible();
    const src = await image.getAttribute('src');
    mediaId = src?.match(/^\/api\/v1\/media\/files\/([0-9a-f-]+)$/u)?.[1];
    if (!mediaId) throw new Error('Uploaded image URL is missing.');

    await image.click();
    const handle = editor.locator('[data-resize-handle="bottom-right"]');
    const corner = await handle.boundingBox();
    if (!corner) throw new Error('Resize handle is missing.');
    const x = corner.x + corner.width / 2;
    const y = corner.y + corner.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 144, y + 144, { steps: 6 });
    await page.mouse.up();
    await expect.poll(async () => (await image.boundingBox())?.width ?? 0).toBeGreaterThan(100);

    const bounds = await image.boundingBox();
    if (!bounds) throw new Error('Image has no bounds.');
    await page.mouse.click(bounds.x + bounds.width + 16, bounds.y + bounds.height / 2);
    await page.keyboard.type('Sau anh');
    await image.click();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.type('Truoc anh ');
    const imageParagraph = editor
      .locator('p')
      .filter({ has: page.locator('[data-resize-wrapper] img') });
    await expect(imageParagraph).toHaveText('Truoc anh Sau anh');
    const onSameLine = imageParagraph.evaluate((paragraph) => {
      const picture = paragraph.querySelector('[data-resize-wrapper] img')!.getBoundingClientRect();
      const texts = Array.from(paragraph.childNodes).filter(
        (node) => node.nodeType === Node.TEXT_NODE,
      );
      return (
        texts.length === 2 &&
        texts.every((node, index) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          const text = range.getBoundingClientRect();
          return (
            text.top < picture.bottom &&
            text.bottom > picture.top &&
            (index === 0 ? text.right <= picture.left + 1 : text.left >= picture.right - 1)
          );
        })
      );
    });
    expect(await onSameLine).toBe(true);

    // A wide image leaves no room on its own line. The wrapping options reserve room for text.
    await image.click();
    const resizeCorner = await handle.boundingBox();
    if (!resizeCorner) throw new Error('Resize handle is missing.');
    const paragraphWidth = await imageParagraph.evaluate((paragraph) => paragraph.clientWidth);
    await page.mouse.move(
      resizeCorner.x + resizeCorner.width / 2,
      resizeCorner.y + resizeCorner.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(resizeCorner.x + paragraphWidth, resizeCorner.y + 100, { steps: 8 });
    await page.mouse.up();
    await expect
      .poll(async () => (await image.boundingBox())?.width ?? 0)
      .toBeGreaterThan(paragraphWidth - 2);

    await image.click();
    const layout = dialog.getByRole('combobox', { name: 'Bố trí ảnh', exact: true });
    const frame = editor.locator('[data-resize-container]');
    await expect(layout).toBeVisible({ timeout: 5000 });
    await layout.selectOption('right');
    await expect(frame).toHaveCSS('float', 'right');
    await image.click();
    await layout.selectOption('left');
    await expect(frame).toHaveCSS('float', 'left');
    await expect(editor).toBeFocused();
    const firstWords = 'Chu canh anh ';
    const remainingText =
      'khi go tren nhieu dong. ' + 'Chu canh anh khi go tren nhieu dong. '.repeat(11);
    await page.keyboard.type(firstWords);
    await page.keyboard.insertText(remainingText);
    const wrappedText = firstWords + remainingText;
    await expect(imageParagraph).toContainText('Truoc anh ' + wrappedText + 'Sau anh');
    const wrappedLines = await imageParagraph.evaluate((paragraph) => {
      const picture = paragraph.querySelector('[data-resize-wrapper] img')!.getBoundingClientRect();
      const text = Array.from(paragraph.childNodes).find((node) =>
        node.textContent?.startsWith('Chu canh anh'),
      );
      if (!text) return 0;
      const range = document.createRange();
      range.selectNodeContents(text);
      return Array.from(range.getClientRects()).filter(
        (line) =>
          line.left >= picture.right && line.top < picture.bottom && line.bottom > picture.top,
      ).length;
    });
    expect(wrappedLines).toBeGreaterThan(1);

    await dialog.getByRole('button', { name: 'Xong', exact: true }).click();
    await page.getByRole('button', { name: 'Lưu', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.goto('/news/' + slug);
    const line = page.locator('.rich-content p').filter({ hasText: 'Truoc anh Chu canh anh' });
    await expect(line.locator('img')).toBeVisible();
    await expect(line.locator('img')).toHaveAttribute('data-image-wrap', 'left');
    await expect(line.locator('img')).toHaveCSS('float', 'left');
  } finally {
    await prisma.news.deleteMany({ where: { slug } });
    if (mediaId) await prisma.media.deleteMany({ where: { id: mediaId } });
    await prisma.$disconnect();
  }
});
