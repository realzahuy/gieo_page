import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isPageSlug, pagePropsJsonSchema, parsePageProps, Prisma } from '@gieo/database';
import { isUUID } from 'class-validator';
import sanitizeHtml from 'sanitize-html';
import { PolicyService } from '../../common/services/policy.service.js';
import type { AuthUser } from '../../common/types/auth.types.js';
import { stripTags } from '../../common/utils/strip-tags.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MediaService } from '../media/media.service.js';
import { resourceRegistry, type ResourceDefinition } from './resource-registry.js';

/**
 * Article HTML from the admin editor (news, projects, events). The public site renders it as
 * is, so only formatting survives: no scripts or event handlers, and only the styles listed
 * below (alignment, colours, font size, widths), each checked against a pattern.
 */
const align = { 'text-align': [/^(left|right|center|justify)$/] };
/** Paragraphs and headings: alignment, line spacing and space before/after from the editor. */
const block = {
  ...align,
  'line-height': [/^(1|1\.15|1\.5|2|2\.5|3)$/],
  'margin-top': [/^(0|1em)$/],
  'margin-bottom': [/^(0|1em)$/],
};
const px = [/^\d{1,4}(\.\d+)?px$/];
/** Table cells keep their colour; tables and columns keep the widths set in the editor or Word. */
const cell = { ...align, 'background-color': [/^#[0-9a-f]{6}$/i] };
/** Text colour, highlight and size from the editor's toolbar. */
const colour = [/^#[0-9a-f]{3,8}$/i, /^rgba?\(\s*[\d.]+%?\s*(,\s*[\d.]+%?\s*){2,3}\)$/i];
const textStyle = {
  color: colour,
  'background-color': colour,
  'font-size': [/^\d{1,2}(\.\d+)?(px|em|rem)$/],
};
const contentHtml: sanitizeHtml.IOptions = {
  allowedTags: [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'ul',
    'ol',
    'li',
    'h2',
    'h3',
    'h4',
    'blockquote',
    'hr',
    'a',
    'span',
    'mark',
    'sub',
    'sup',
    'img',
    'table',
    'colgroup',
    'col',
    'thead',
    'tbody',
    'tr',
    'th',
    'td',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'rel', 'target'],
    img: ['src', 'alt', 'title', 'width', 'height', 'data-image-wrap'],
    span: ['style'],
    mark: ['style', 'data-color'],
    p: ['style'],
    h2: ['style'],
    h3: ['style'],
    h4: ['style'],
    table: ['style'],
    col: ['style'],
    th: ['colspan', 'rowspan', 'colwidth', 'style'],
    td: ['colspan', 'rowspan', 'colwidth', 'style'],
  },
  allowedStyles: {
    p: block,
    h2: block,
    h3: block,
    h4: block,
    th: cell,
    td: cell,
    span: textStyle,
    mark: { ...textStyle, color: [...colour, /^inherit$/] },
    table: { width: px, 'min-width': px },
    col: { width: px, 'min-width': px },
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
};

type Delegate = {
  findMany(args: unknown): Promise<any[]>;
  findUnique(args: unknown): Promise<any>;
  count(args: unknown): Promise<number>;
  create(args: unknown): Promise<any>;
  deleteMany(args: unknown): Promise<{ count: number }>;
  update(args: unknown): Promise<any>;
};

const categoryResources: Record<string, string> = {
  posts: 'news-categories',
  projects: 'project-categories',
  events: 'event-categories',
};

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly media: MediaService,
  ) {}

  schema(resource: string, user: AuthUser) {
    const definition = this.definition(resource);
    this.authorize(user, definition.read);
    return {
      read: definition.read,
      write: definition.write,
      idField: definition.idField,
      searchFields: definition.searchFields,
      fields: definition.fields,
      noCreate: definition.noCreate,
      readOnly: definition.readOnly || !user.permissions.has(definition.write),
    };
  }

  async list(resource: string, user: AuthUser, query: Record<string, string>) {
    const definition = this.definition(resource);
    this.authorize(user, definition.read);
    const page = Math.max(1, Number(query['page']) || 1);
    const defaultLimit = definition.defaultPageSize ?? 25;
    const limit = Math.min(100, Math.max(1, Number(query['limit']) || defaultLimit));
    const search = (query['q'] ?? '').trim().slice(0, 100);
    let scopeWhere = {};
    if (definition.scope) {
      const ids = this.policy.scopedIds(user, definition.read, definition.scope);
      if (ids?.length === 0)
        return { items: [], pagination: { page, limit, total: 0, totalPages: 0 } };
      if (ids) scopeWhere = { id: { in: ids } };
    }
    const where = {
      ...scopeWhere,
      ...(search
        ? {
            OR: definition.searchFields.map((field) => ({
              [field]: { contains: search, mode: 'insensitive' },
            })),
          }
        : {}),
    };
    const delegate = this.delegate(definition);
    const [items, total] = await Promise.all([
      delegate.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: this.order(definition),
        ...(resource === 'projects' ? { include: { category: { select: { name: true } } } } : {}),
      }),
      delegate.count({ where }),
    ]);
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async get(resource: string, id: string, user: AuthUser) {
    const definition = this.definition(resource);
    this.authorize(user, definition.read);
    if (definition.scope) this.policy.assertScope(user, definition.read, definition.scope, id);
    const item = await this.delegate(definition).findUnique({
      where: { [definition.idField ?? 'id']: id },
      include: this.include(definition),
    });
    if (!item) throw new NotFoundException();
    return item;
  }

  async create(resource: string, user: AuthUser, body: Record<string, unknown>) {
    const definition = this.definition(resource);
    this.authorize(user, definition.write);
    if (definition.noCreate || definition.readOnly)
      throw new ForbiddenException({
        code: 'CREATE_DISABLED',
        message: 'Resource này không hỗ trợ tạo trực tiếp.',
      });
    if (
      definition.scope &&
      this.policy.scopedIds(user, definition.write, definition.scope) !== null
    ) {
      throw new ForbiddenException({
        code: 'GLOBAL_SCOPE_REQUIRED',
        message: 'Chỉ quản trị viên toàn cục được tạo bản ghi mới.',
      });
    }
    const data = this.sanitize(definition, body, true);
    delete data.version;
    await this.validateSpecialRules(resource, {}, data);
    return this.delegate(definition).create({ data });
  }

  async update(resource: string, id: string, user: AuthUser, body: Record<string, unknown>) {
    const definition = this.definition(resource);
    this.authorize(user, definition.write);
    if (definition.readOnly) throw new ForbiddenException();
    if (definition.noUpdate)
      throw new ForbiddenException({
        code: 'UPDATE_DISABLED',
        message: 'Mục này không hỗ trợ chỉnh sửa.',
      });
    if (definition.scope) this.policy.assertScope(user, definition.write, definition.scope, id);
    const delegate = this.delegate(definition);
    const idField = definition.idField ?? 'id';
    const before = await delegate.findUnique({
      where: { [idField]: id },
      include: this.include(definition),
    });
    if (!before) throw new NotFoundException();
    const data = this.sanitize(definition, body, false);
    await this.validateSpecialRules(resource, before, data);
    const where: Record<string, unknown> = { [idField]: id };
    const versioned = definition.fields.some((field) => field.key === 'version');
    if (versioned) {
      if (body['version'] !== before.version)
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Nội dung đã được người khác cập nhật. Vui lòng tải lại.',
        });
      data['version'] = { increment: 1 };
      where.version = before.version;
    }

    try {
      await delegate.update({ where, data });
    } catch (error) {
      if (
        versioned &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Nội dung đã thay đổi. Vui lòng tải lại.',
        });
      }
      throw error;
    }
    const after = await this.get(resource, id, user);
    // A replaced or cleared image is deleted from storage once nothing else uses it.
    await this.media.releaseRemoved(before, after);
    return after;
  }

  async delete(resource: string, id: string, user: AuthUser) {
    const definition = this.definition(resource);
    this.authorize(user, definition.write);
    const relation = definition.deleteIfUnused;
    if (!relation || definition.readOnly)
      throw new ForbiddenException({
        code: 'DELETE_DISABLED',
        message: 'Mục này không hỗ trợ xóa trực tiếp.',
      });

    const inUse = () =>
      new ConflictException({
        code: 'CATEGORY_IN_USE',
        message:
          'Thể loại đang được sử dụng. Hãy đổi thể loại của các nội dung liên quan trước khi xóa.',
      });
    const where = { [definition.idField ?? 'id']: id };

    try {
      await this.prisma.$transaction(async (transaction) => {
        const delegate = this.delegate(definition, transaction);
        const { count } = await delegate.deleteMany({
          where: { ...where, [relation]: { none: {} } },
        });
        if (!count && (await delegate.count({ where }))) throw inUse();
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003')
        throw inUse();
      throw error;
    }
    return { deleted: true };
  }

  private definition(resource: string) {
    const definition = Object.hasOwn(resourceRegistry, resource)
      ? resourceRegistry[resource]
      : undefined;
    if (!definition)
      throw new NotFoundException({ code: 'RESOURCE_NOT_FOUND', message: 'Module không tồn tại.' });
    return definition;
  }

  private delegate(
    definition: ResourceDefinition,
    client: Prisma.TransactionClient = this.prisma,
  ): Delegate {
    return (client as unknown as Record<string, Delegate>)[definition.model]!;
  }

  private authorize(user: AuthUser, permission: string) {
    if (!user.permissions.has(permission))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền tại module này.',
      });
  }

  private order(definition: ResourceDefinition) {
    if (definition.model === 'memberGroup') return { sortOrder: 'asc' };
    if (definition.model === 'partner') return { name: 'asc' };
    if (definition.model === 'emailTemplate') return { code: 'asc' };
    if (definition.model.endsWith('Category')) return { name: 'asc' };
    if (definition.model === 'contact') return { createdAt: 'desc' };
    if (['project', 'news', 'event'].includes(definition.model))
      return [{ updatedAt: 'desc' }, { id: 'asc' }];
    return { updatedAt: 'desc' };
  }

  private include(definition: ResourceDefinition): Record<string, unknown> | undefined {
    const includes: Record<string, Record<string, unknown>> = {
      news: {
        category: true,
      },
      project: {
        category: true,
      },
      event: {
        category: true,
        project: true,
        registrations: {
          take: 100,
          orderBy: { createdAt: 'desc' },
          omit: { tokenHash: true, tokenCiphertext: true },
        },
      },
    };
    return includes[definition.model];
  }

  private sanitize(
    definition: ResourceDefinition,
    body: Record<string, unknown>,
    creating: boolean,
  ) {
    const data: Record<string, any> = {};
    for (const field of definition.fields) {
      if (field.readOnly) continue;
      const value = body[field.key];
      if (value === undefined) {
        if (creating && field.required && field.key !== 'version')
          throw new BadRequestException({
            code: 'FIELD_REQUIRED',
            message: `Thiếu trường ${field.label}.`,
          });
        continue;
      }
      if (value === null || value === '') {
        if (field.required)
          throw new BadRequestException({
            code: 'FIELD_REQUIRED',
            message: `${field.label} không được để trống.`,
          });
        data[field.key] = field.type === 'boolean' ? false : null;
        continue;
      }
      if (field.type === 'boolean') {
        if (typeof value !== 'boolean')
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} phải là boolean.`,
          });
        data[field.key] = value;
      } else if (field.type === 'number') {
        const number = Number(value);
        if (!Number.isFinite(number) || !Number.isInteger(number))
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} phải là số nguyên.`,
          });
        data[field.key] = number;
      } else if (field.type === 'date') {
        if (typeof value !== 'string' && typeof value !== 'number')
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} không đúng định dạng.`,
          });
        const date = new Date(value);
        if (Number.isNaN(date.getTime()))
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} không đúng định dạng.`,
          });
        data[field.key] = date;
      } else if (field.type === 'json') {
        try {
          data[field.key] = typeof value === 'string' ? JSON.parse(value) : value;
        } catch {
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} phải là JSON hợp lệ.`,
          });
        }
      } else {
        if (typeof value !== 'string')
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} phải là chuỗi.`,
          });
        if (value.length > (field.key === 'content' ? 500_000 : 100_000))
          throw new BadRequestException({
            code: 'FIELD_TOO_LONG',
            message: `${field.label} quá dài.`,
          });
        if (field.options && !field.options.includes(value))
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} không hợp lệ.`,
          });
        data[field.key] = field.key === 'content' ? sanitizeHtml(value, contentHtml) : value.trim();
      }
    }
    return data;
  }

  private async validateCategories(resource: string, data: Record<string, unknown>) {
    const invalid = () =>
      new BadRequestException({
        code: 'CATEGORY_INVALID',
        message: 'Danh mục không hợp lệ hoặc không còn tồn tại.',
      });
    if (resource.endsWith('-categories') && data['name'] === '') throw invalid();

    const categoryId = data['categoryId'];
    const categoryResource = categoryResources[resource];
    if (categoryId == null || !categoryResource) return;
    if (typeof categoryId !== 'string' || !isUUID(categoryId)) throw invalid();
    const found = await this.delegate(this.definition(categoryResource)).findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!found) throw invalid();
  }

  private async validateSpecialRules(resource: string, before: any, data: Record<string, any>) {
    await this.validateCategories(resource, data);
    const next = { ...before, ...data };
    if (resource === 'pages' && data['props'] !== undefined) {
      const slug = String(before.slug);
      if (!isPageSlug(slug))
        throw new BadRequestException({
          code: 'PAGE_UNKNOWN',
          message: `Trang "${slug}" không có hợp đồng props.`,
        });
      const parsed = parsePageProps(slug, this.sanitizeJson(data['props']));
      if (!parsed.success)
        throw new BadRequestException({
          code: 'PROPS_INVALID',
          message: `Nội dung chưa hợp lệ (${parsed.issues.length} lỗi).`,
          issues: parsed.issues,
        });
      if ('featuredPostId' in parsed.data && parsed.data.featuredPostId) {
        const post = await this.prisma.news.findUnique({
          where: { id: parsed.data.featuredPostId },
          select: { id: true },
        });
        if (!post)
          throw new BadRequestException({
            code: 'FEATURED_POST_NOT_FOUND',
            message: 'Bài viết nổi bật không còn tồn tại.',
          });
      }
      data['props'] = parsed.data;
    }
    if (
      resource === 'events' &&
      next.startsAt &&
      next.endsAt &&
      new Date(next.startsAt) >= new Date(next.endsAt)
    )
      throw new BadRequestException({
        code: 'DATE_INVALID',
        message: 'Thời điểm kết thúc phải sau thởi điểm bắt đầu.',
      });
  }

  /** JSON Schema of a page's `props`, i.e. the input/output contract of that page. */
  pageContract(slug: string, user: AuthUser) {
    this.authorize(user, 'page.read');
    if (!isPageSlug(slug))
      throw new NotFoundException({ code: 'PAGE_NOT_FOUND', message: 'Trang không tồn tại.' });
    return pagePropsJsonSchema(slug);
  }

  private sanitizeJson(value: unknown): any {
    if (typeof value === 'string') return stripTags(value);
    if (Array.isArray(value)) return value.map((item) => this.sanitizeJson(item));
    if (value && typeof value === 'object')
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.sanitizeJson(item)]),
      );
    return value;
  }
}
