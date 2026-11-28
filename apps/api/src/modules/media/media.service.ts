import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import sanitizeHtml from 'sanitize-html';
import { environment } from '../../config/environment';
import type { AuthUser } from '../../common/types/auth.types';
import { PrismaService } from '../../prisma/prisma.service';

const types = {
  png: { mime: 'image/png', extension: '.png' },
  jpeg: { mime: 'image/jpeg', extension: '.jpg' },
  webp: { mime: 'image/webp', extension: '.webp' },
  pdf: { mime: 'application/pdf', extension: '.pdf' },
} as const;

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}

  async upload(file: Express.Multer.File, user: AuthUser, metadata: Record<string, string>) {
    if (!user.permissions.has('media.manage'))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền tải media.',
      });
    if (!file?.buffer?.length)
      throw new BadRequestException({ code: 'FILE_REQUIRED', message: 'Vui lòng chọn tệp.' });
    const type = this.detect(file.buffer);
    const id = randomUUID();
    const path = resolve(environment.mediaRoot, `${id}${type.extension}`);
    await mkdir(environment.mediaRoot, { recursive: true });
    await writeFile(path, file.buffer, { flag: 'wx', mode: 0o600 });
    try {
      return await this.prisma.media.create({
        data: {
          id,
          url: `/api/v1/media/files/${id}`,
          originalName: sanitizeHtml(file.originalname, { allowedTags: [] }).slice(0, 240),
          mimeType: type.mime,
          size: file.buffer.length,
          altText: this.clean(metadata.altText),
          caption: this.clean(metadata.caption),
          source: this.clean(metadata.source),
          usageRights: this.clean(metadata.usageRights),
          visibility: 'PRIVATE',
          createdById: user.id,
        },
      });
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }
  }

  async download(id: string, response: Response, user?: AuthUser) {
    const media = await this.prisma.media.findUnique({
      where: { id },
      include: { documents: true },
    });
    if (!media) throw new NotFoundException();
    if (media.visibility !== 'PUBLIC') {
      if (!user)
        throw new UnauthorizedException({
          code: 'UNAUTHENTICATED',
          message: 'Cần đăng nhập để tải tài liệu.',
        });
      const document = await this.prisma.internalDocument.findFirst({
        where: { mediaId: id, isPublished: true, permission: { in: [...user.permissions] } },
      });
      if (media.createdById !== user.id && !user.permissions.has('media.read') && !document)
        throw new ForbiddenException({
          code: 'SCOPE_DENIED',
          message: 'Bạn không có quyền tải tệp này.',
        });
    }
    const extension = Object.values(types).find((type) => type.mime === media.mimeType)?.extension;
    if (!extension) throw new NotFoundException();
    response.type(media.mimeType);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader(
      'Content-Disposition',
      `${media.mimeType === 'application/pdf' || media.mimeType.startsWith('image/') ? 'inline' : 'attachment'}; filename="${media.id}${extension}"`,
    );
    return response.sendFile(`${media.id}${extension}`, { root: environment.mediaRoot });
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
    if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') return types.pdf;
    throw new BadRequestException({
      code: 'FILE_TYPE_DENIED',
      message: 'Chỉ hỗ trợ PNG, JPEG, WebP hoặc PDF hợp lệ.',
    });
  }

  private clean(value: string | undefined) {
    return value ? sanitizeHtml(value, { allowedTags: [] }).slice(0, 2000) : null;
  }
}
