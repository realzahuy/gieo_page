import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../../common/types/auth.types.js';
import { stripTags } from '../../common/utils/strip-tags.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';

const contactKeys = ['address', 'hotline', 'email', 'website', 'fanpage', 'tiktok', 'youtube'];
const colorKeys = [
  'primary',
  'primaryDark',
  'sprout',
  'surface',
  'white',
  'ink',
  'muted',
  'border',
];
/** Links in the footer: a page of the site, a web address or an email. */
const LINK = /^(\/(?!\/)|https?:\/\/|mailto:)/u;

const invalid = (message: string) =>
  new BadRequestException({ code: 'SITE_SETTING_INVALID', message });

/** Plain text, trimmed; `max` characters at most. */
function text(value: unknown, label: string, max: number, required = true) {
  const result = typeof value === 'string' ? stripTags(value).trim() : '';
  if (required && !result) throw invalid(`${label} không được để trống.`);
  if (result.length > max) throw invalid(`${label} quá dài.`);
  return result;
}

/** An uploaded image (/api/v1/media/files/…) or a web address; empty means none. */
function image(value: unknown, label: string) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !/^(\/(?!\/)|https:\/\/)/u.test(value) || value.length > 500)
    throw invalid(`${label} không hợp lệ.`);
  return value;
}

/** The website's settings (one row), edited under Admin › Cài đặt. */
@Injectable()
export class SiteSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
  ) {}

  async get(user: AuthUser) {
    this.authorize(user, 'settings.read');
    const site = await this.prisma.siteSetting.findUnique({ where: { id: 1 } });
    if (!site)
      throw new NotFoundException({ code: 'SITE_NOT_SET', message: 'Chưa có cài đặt website.' });
    return site;
  }

  async update(user: AuthUser, body: Record<string, unknown>) {
    this.authorize(user, 'settings.manage');
    const before = await this.get(user);
    const after = await this.prisma.siteSetting.update({
      where: { id: 1 },
      data: this.parse(body),
    });
    // A replaced or cleared logo is deleted from storage.
    await this.media.releaseRemoved(before, after);
    return after;
  }

  private parse(body: Record<string, unknown>) {
    const contact = (body['contact'] ?? {}) as Record<string, unknown>;
    const theme = (body['theme'] ?? {}) as Record<string, unknown>;
    const footer = (body['footer'] ?? {}) as { columns?: unknown };

    if (!Array.isArray(footer.columns) || footer.columns.length > 6)
      throw invalid('Footer có tối đa 6 cột.');
    const columns = footer.columns.map((column: { title?: unknown; links?: unknown }) => {
      if (!Array.isArray(column?.links) || column.links.length > 12)
        throw invalid('Mỗi cột footer có tối đa 12 liên kết.');
      return {
        title: text(column.title, 'Tiêu đề cột', 60),
        links: column.links.map((link: { label?: unknown; href?: unknown }) => {
          const href = text(link?.href, 'Đường dẫn', 500);
          if (!LINK.test(href))
            throw invalid('Đường dẫn phải bắt đầu bằng /, http(s):// hoặc mailto:.');
          return { label: text(link?.label, 'Tên liên kết', 80), href };
        }),
      };
    });

    if (colorKeys.some((key) => !/^#[0-9A-Fa-f]{6}$/u.test(String(theme[key]))))
      throw invalid('Màu phải dùng mã hex 6 ký tự, ví dụ #0A6B33.');
    const number = (key: string, min: number, max: number) => {
      const value = Number(theme[key]);
      if (!Number.isInteger(value) || value < min || value > max)
        throw invalid(`Giá trị ${key} phải từ ${min} đến ${max}.`);
      return value;
    };

    return {
      name: text(body['name'], 'Tên website', 160),
      shortName: text(body['shortName'], 'Tên ngắn', 40),
      slogan: text(body['slogan'], 'Khẩu hiệu', 200, false),
      description: text(body['description'], 'Mô tả', 300, false),
      logoLight: image(body['logoLight'], 'Logo nền sáng'),
      logoDark: image(body['logoDark'], 'Logo nền tối'),
      contact: Object.fromEntries(
        contactKeys.map((key) => [key, text(contact[key], key, 300, false) || null]),
      ),
      footer: { columns },
      theme: {
        ...Object.fromEntries(colorKeys.map((key) => [key, String(theme[key])])),
        controlRadius: number('controlRadius', 0, 12),
        cardRadius: number('cardRadius', 0, 24),
        contentWidth: number('contentWidth', 960, 1600),
      },
    };
  }

  private authorize(user: AuthUser, permission: string) {
    if (!user.permissions.has(permission))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền tại module này.',
      });
  }
}
