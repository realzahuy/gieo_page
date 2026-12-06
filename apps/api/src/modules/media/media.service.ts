import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { isPagePublic } from '@gieo/database';
import type { Response } from 'express';
import type { AuthUser } from '../../common/types/auth.types.js';
import { environment } from '../../config/environment.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaStorage } from './media-storage.js';

const types = {
  png: { mime: 'image/png', extension: '.png' },
  jpeg: { mime: 'image/jpeg', extension: '.jpg' },
  webp: { mime: 'image/webp', extension: '.webp' },
} as const;

/** Media link stored in content: `/api/v1/media/files/<uuid>`. */
const MEDIA_URL =
  /\/api\/v1\/media\/files\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/giu;

/** Ids of every media link anywhere inside a record (fields, rich text, JSON props). */
function mediaIds(value: unknown) {
  return new Set(
    [...JSON.stringify(value ?? null).matchAll(MEDIA_URL)].map((match) => match[1]!.toLowerCase()),
  );
}

const contentUploadPermissions = [
  'media.manage',
  'page.edit',
  'post.edit',
  'project.edit',
  'event.edit',
  'partner.manage',
  'settings.manage',
];

function canUploadContentImages(user: AuthUser) {
  return contentUploadPermissions.some((permission) => user.permissions.has(permission));
}

/** Lets the user who uploaded an image delete it again before any record keeps it. */
function discardToken(mediaId: string, userId: string) {
  return createHmac('sha256', environment.sessionSecret)
    .update('media-discard:' + mediaId.toLowerCase() + ':' + userId)
    .digest('base64url');
}

const sitePrefix = 'site/';
const contentPrefix = 'content-images/';
const avatarPrefix = 'avatars/';

function hasVisibleImage(value: unknown, url: string): boolean {
  if (Array.isArray(value)) return value.some((item) => hasVisibleImage(item, url));
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return (
    entry.hidden !== true &&
    (entry.image === url || Object.values(entry).some((item) => hasVisibleImage(item, url)))
  );
}

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: MediaStorage,
  ) {}

  async uploadImage(file: Express.Multer.File, user: AuthUser, purpose: unknown) {
    if (purpose !== 'content')
      throw new BadRequestException({
        code: 'IMAGE_PURPOSE_INVALID',
        message: 'Mục đích tải ảnh không hợp lệ.',
      });
    if (!canUploadContentImages(user))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền tải ảnh ở mục này.',
      });

    if (!file?.buffer?.length)
      throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'Vui lòng chọn tệp.' });
    const type = this.detect(file.buffer);
    const id = randomUUID();
    const storageId = this.storage.defaultId;
    const objectKey = contentPrefix + id + type.extension;
    const store = this.storage.get(storageId);
    await store.put(objectKey, file.buffer, type.mime);
    try {
      const media = await this.prisma.media.create({
        data: {
          id,
          url: `/api/v1/media/files/${id}`,
          storageId,
          objectKey,
          mimeType: type.mime,
          size: file.buffer.length,
        },
      });
      return { ...media, discardToken: discardToken(id, user.id) };
    } catch (error) {
      await store.delete(objectKey).catch((cleanupError: unknown) => {
        this.logger.error('Could not clean up uploaded media ' + id, cleanupError);
      });
      throw error;
    }
  }

  /**
   * An upload that never got saved (the form was cancelled, the image replaced before saving
   * or the tab closed) is deleted by the uploader. The token from the upload proves it: no one
   * else can delete an image they did not upload, even one used elsewhere.
   */
  async discard(id: string, user: AuthUser, token: unknown) {
    const expected = Buffer.from(discardToken(id, user.id));
    const given = Buffer.from(typeof token === 'string' ? token : '');
    if (given.length !== expected.length || !timingSafeEqual(given, expected))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Không thể xóa ảnh này.',
      });
    await this.remove(id);
    return { ok: true };
  }

  async download(id: string, response: Response, user?: AuthUser) {
    const media = await this.prisma.media.findUnique({
      where: { id },
    });
    if (!media?.objectKey) throw new NotFoundException();
    const avatar = media.objectKey.startsWith(avatarPrefix);
    // Existing files under site/ are public; uploaded images need a published use.
    const alwaysPublic = !avatar && media.objectKey.startsWith(sitePrefix);
    const canReadPrivate =
      user &&
      (user.permissions.has('media.read') ||
        (media.objectKey.startsWith(contentPrefix) && canUploadContentImages(user)));
    if (!alwaysPublic && !canReadPrivate && !(await this.isPublishedImage(media))) {
      if (!user)
        throw new UnauthorizedException({
          code: 'UNAUTHENTICATED',
          message: 'Cần đăng nhập để xem tệp này.',
        });
      throw new ForbiddenException({
        code: 'SCOPE_DENIED',
        message: 'Bạn không có quyền xem tệp này.',
      });
    }
    const extension = Object.values(types).find((type) => type.mime === media.mimeType)?.extension;
    if (!extension) throw new NotFoundException();
    const request = response.req;
    const ranges =
      request.get('range')?.startsWith('bytes=') && !request.get('if-range')
        ? request.range(media.size, { combine: true })
        : undefined;
    if (ranges === -1) {
      response.setHeader('Content-Range', 'bytes */' + media.size);
      response.status(416).end();
      return;
    }
    const range = Array.isArray(ranges) && ranges.length === 1 ? ranges[0] : undefined;
    const stream = await this.storage.get(media.storageId).open(media.objectKey, range);
    if (!stream) throw new NotFoundException();

    response.type(media.mimeType);
    response.setHeader('Accept-Ranges', 'bytes');
    response.setHeader('Cache-Control', alwaysPublic ? 'public, max-age=0' : 'private, no-store');
    response.setHeader('Content-Length', range ? range.end - range.start + 1 : media.size);
    if (range) {
      response.status(206);
      response.setHeader(
        'Content-Range',
        'bytes ' + range.start + '-' + range.end + '/' + media.size,
      );
    }
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader(
      'Content-Disposition',
      `${media.mimeType === 'application/pdf' || media.mimeType.startsWith('image/') ? 'inline' : 'attachment'}; filename="${media.id}${extension}"`,
    );
    if (request.method === 'HEAD') {
      stream.destroy();
      response.end();
      return;
    }
    try {
      await pipeline(stream, response);
    } catch (error) {
      if (!response.destroyed) throw error;
      if ((error as NodeJS.ErrnoException).code !== 'ERR_STREAM_PREMATURE_CLOSE') {
        this.logger.error('Could not stream media ' + id, error);
      }
    }
  }

  private async isPublishedImage(media: { objectKey: string | null; url: string }) {
    const { objectKey, url } = media;
    if (objectKey?.startsWith(avatarPrefix)) {
      return Boolean(
        await this.prisma.member.findFirst({
          where: { avatarUrl: url, publicProfile: true, memberCode: { not: null } },
          select: { id: true },
        }),
      );
    }
    if (!objectKey?.startsWith(contentPrefix)) return false;

    const [post, project, event, partner, member, pages, logo] = await Promise.all([
      this.prisma.news.findFirst({
        where: { coverImageUrl: url },
        select: { id: true },
      }),
      this.prisma.project.findFirst({
        where: { coverImageUrl: url },
        select: { id: true },
      }),
      this.prisma.event.findFirst({
        where: { coverImageUrl: url },
        select: { id: true },
      }),
      this.prisma.partner.findFirst({
        where: { logoUrl: url },
        select: { id: true },
      }),
      this.prisma.member.findFirst({
        where: { avatarUrl: url, publicProfile: true, memberCode: { not: null } },
        select: { id: true },
      }),
      this.prisma.page.findMany({
        where: {
          OR: [
            ...['seo', 'hero', 'intro', 'story'].map((section) => ({
              props: { path: [section, 'image'], equals: url },
            })),
            { props: { path: ['pillars', 'items'], array_contains: [{ image: url }] } },
          ],
        },
        select: { slug: true, props: true },
      }),
      this.prisma.siteSetting.findFirst({
        where: { OR: [{ logoLight: url }, { logoDark: url }] },
        select: { id: true },
      }),
    ]);
    return (
      Boolean(post || project || event || partner || member) ||
      pages.some(({ slug, props }) => isPagePublic(slug, props) && hasVisibleImage(props, url)) ||
      Boolean(logo)
    );
  }

  private detect(buffer: Buffer) {
    if (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    )
      return types.png;
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff)
      return types.jpeg;
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    )
      return types.webp;
    throw new BadRequestException({
      code: 'FILE_TYPE_DENIED',
      message: 'Chỉ hỗ trợ ảnh PNG, JPEG hoặc WebP hợp lệ.',
    });
  }

  /**
   * After a record is saved: every uploaded image that was in `before` but is gone from `after`
   * is deleted from Media and from storage. Other records are not checked, so an image link
   * reused elsewhere breaks there too. Failures are logged and never undo the save.
   */
  async releaseRemoved(before: unknown, after: unknown) {
    const kept = mediaIds(after);
    for (const id of mediaIds(before)) {
      if (kept.has(id)) continue;
      try {
        await this.remove(id);
      } catch (error) {
        this.logger.error('Could not remove media ' + id, error);
      }
    }
  }

  private async remove(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });
    // Only images uploaded from forms; site assets (site/…) are shared by the whole website.
    if (!media?.objectKey?.startsWith(contentPrefix)) return;
    await this.prisma.media.delete({ where: { id } });
    await this.storage
      .get(media.storageId)
      .delete(media.objectKey)
      .catch((error: unknown) => {
        this.logger.error('Could not delete stored object ' + media.objectKey, error);
      });
  }
}
