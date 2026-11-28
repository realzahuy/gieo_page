import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PublishStatus } from '@gieo/database';
import sanitizeHtml from 'sanitize-html';
import { AuditService } from '../../common/services/audit.service';
import { PolicyService } from '../../common/services/policy.service';
import type { AuthUser } from '../../common/types/auth.types';
import { PrismaService } from '../../prisma/prisma.service';
import { resourceRegistry, type ResourceDefinition } from './resource-registry';

type Delegate = {
  findMany(args: unknown): Promise<any[]>;
  findUnique(args: unknown): Promise<any>;
  count(args: unknown): Promise<number>;
  create(args: unknown): Promise<any>;
  update(args: unknown): Promise<any>;
  updateMany(args: unknown): Promise<{ count: number }>;
};

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly audit: AuditService,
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
      readOnly: definition.readOnly,
    };
  }

  async list(resource: string, user: AuthUser, query: Record<string, string>) {
    const definition = this.definition(resource);
    this.authorize(user, definition.read);
    const page = Math.max(1, Number(query['page']) || 1);
    const limit = Math.min(100, Math.max(1, Number(query['limit']) || 25));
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
    if (resource === 'posts') data['authorId'] = user.id;
    delete data.version;
    await this.validateSpecialRules(resource, user, { authorId: data['authorId'] }, data);
    const item = await this.delegate(definition).create({ data });
    await this.audit.record({
      actorId: user.id,
      action: `${resource}.create`,
      resource,
      resourceId: String(item[definition.idField ?? 'id']),
    });
    return item;
  }

  async update(resource: string, id: string, user: AuthUser, body: Record<string, unknown>) {
    const definition = this.definition(resource);
    this.authorize(user, definition.write);
    if (definition.readOnly) throw new ForbiddenException();
    if (definition.scope) this.policy.assertScope(user, definition.write, definition.scope, id);
    const delegate = this.delegate(definition);
    const idField = definition.idField ?? 'id';
    const before = await delegate.findUnique({
      where: { [idField]: id },
      include: this.include(definition),
    });
    if (!before) throw new NotFoundException();
    const data = this.sanitize(definition, body, false);
    await this.validateSpecialRules(resource, user, before, data);
    const versioned = definition.fields.some((field) => field.key === 'version');
    if (versioned) {
      if (body['version'] !== before.version)
        throw new ConflictException({
          code: 'VERSION_CONFLICT',
          message: 'Nội dung đã được người khác cập nhật. Vui lòng tải lại.',
        });
      data['version'] = { increment: 1 };
      if (resource === 'posts') {
        await this.prisma.postRevision.create({
          data: {
            postId: id,
            title: before.title,
            sapo: before.sapo,
            content: before.content,
            version: before.version,
            createdById: user.id,
          },
        });
      }
      if (resource === 'pages') {
        const snapshot = { ...before };
        delete snapshot.revisions;
        await this.prisma.pageRevision.create({
          data: {
            pageId: id,
            version: before.version,
            snapshot,
            status: before.status,
            createdById: user.id,
          },
        });
      }
      const result = await delegate.updateMany({ where: { id, version: before.version }, data });
      if (!result.count)
        throw new ConflictException({ code: 'VERSION_CONFLICT', message: 'Nội dung đã thay đổi.' });
    } else {
      await delegate.update({ where: { [idField]: id }, data });
    }
    await this.audit.record({
      actorId: user.id,
      action: `${resource}.update`,
      resource,
      resourceId: id,
      after: this.auditData(data),
    });
    return this.get(resource, id, user);
  }

  private definition(resource: string) {
    const definition = resourceRegistry[resource];
    if (!definition)
      throw new NotFoundException({ code: 'RESOURCE_NOT_FOUND', message: 'Module không tồn tại.' });
    return definition;
  }

  private delegate(definition: ResourceDefinition): Delegate {
    return (this.prisma as unknown as Record<string, Delegate>)[definition.model]!;
  }

  private authorize(user: AuthUser, permission: string) {
    if (!user.permissions.has(permission))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền tại module này.',
      });
  }

  private order(definition: ResourceDefinition) {
    if (['partner', 'category', 'memberGroup'].includes(definition.model))
      return { sortOrder: 'asc' };
    if (definition.model === 'navigationItem') return [{ location: 'asc' }, { sortOrder: 'asc' }];
    if (definition.model === 'setting') return { key: 'asc' };
    if (definition.model === 'emailTemplate') return { code: 'asc' };
    if (definition.model === 'chapter') return { name: 'asc' };
    if (
      definition.model === 'media' ||
      definition.model === 'internalDocument' ||
      definition.model === 'contact' ||
      definition.model === 'idea' ||
      definition.model === 'certificateTemplate' ||
      definition.model === 'seoRedirect'
    )
      return { createdAt: 'desc' };
    return { updatedAt: 'desc' };
  }

  private include(definition: ResourceDefinition): Record<string, unknown> | undefined {
    const includes: Record<string, Record<string, unknown>> = {
      page: {
        sections: { orderBy: { sortOrder: 'asc' } },
        revisions: { take: 10, orderBy: { createdAt: 'desc' } },
      },
      post: {
        revisions: { take: 10, orderBy: { createdAt: 'desc' } },
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
      },
      project: {
        milestones: { orderBy: { sortOrder: 'asc' } },
        metrics: true,
        members: { include: { member: { include: { user: { select: { fullName: true } } } } } },
        partners: { include: { partner: true } },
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
      internalDocument: { media: true },
      contact: { assignedTo: { select: { id: true, fullName: true, email: true } } },
      idea: { member: { include: { user: { select: { fullName: true, email: true } } } } },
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
        if (value.length > 100_000)
          throw new BadRequestException({
            code: 'FIELD_TOO_LONG',
            message: `${field.label} quá dài.`,
          });
        if (field.options && !field.options.includes(value))
          throw new BadRequestException({
            code: 'FIELD_INVALID',
            message: `${field.label} không hợp lệ.`,
          });
        data[field.key] =
          field.key === 'content'
            ? sanitizeHtml(value, {
                allowedTags: [
                  'p',
                  'br',
                  'strong',
                  'em',
                  'ul',
                  'ol',
                  'li',
                  'h2',
                  'h3',
                  'blockquote',
                  'a',
                ],
                allowedAttributes: { a: ['href', 'title', 'rel'] },
                allowedSchemes: ['http', 'https', 'mailto'],
              })
            : value.trim();
      }
    }
    return data;
  }

  private async validateSpecialRules(
    resource: string,
    user: AuthUser,
    before: any,
    data: Record<string, any>,
  ) {
    const next = { ...before, ...data };
    const publicationField =
      resource === 'projects' || resource === 'events' ? 'publishStatus' : 'status';
    const publishPermissions: Record<string, string> = {
      pages: 'page.publish',
      projects: 'project.publish',
      posts: 'post.publish',
      events: 'event.publish',
    };
    if (
      publishPermissions[resource] &&
      next[publicationField] === PublishStatus.PUBLISHED &&
      before[publicationField] !== PublishStatus.PUBLISHED
    ) {
      this.authorize(user, publishPermissions[resource]);
      if (resource === 'projects' && !next.roleOfGieo)
        throw new BadRequestException({
          code: 'PUBLICATION_BLOCKED',
          message: 'Cần xác nhận vai trò của GIEO trước khi xuất bản dự án.',
        });
      if (resource === 'posts') {
        if (!next.sapo || !next.content)
          throw new BadRequestException({
            code: 'PUBLICATION_BLOCKED',
            message: 'Bài viết cần sapo và nội dung hoàn chỉnh.',
          });
        if (before.authorId === user.id)
          throw new ForbiddenException({
            code: 'SELF_APPROVAL_DENIED',
            message: 'Biên tập viên không được tự duyệt bài của mình.',
          });
      }
      if (resource === 'events' && (!next.startsAt || !next.venue || !next.summary))
        throw new BadRequestException({
          code: 'PUBLICATION_BLOCKED',
          message: 'Sự kiện cần lịch, địa điểm và mô tả được xác nhận.',
        });
      if (resource === 'pages' && ['privacy', 'terms', 'rules'].includes(before.key)) {
        const incomplete = before.sections?.some((section: any) => !section.content?.body?.trim());
        if (incomplete)
          throw new BadRequestException({
            code: 'PUBLICATION_BLOCKED',
            message: 'Nội dung pháp lý chưa được hoàn thiện.',
          });
      }
      if (!next.publishedAt && ['pages', 'posts'].includes(resource))
        data['publishedAt'] = next.scheduledFor ?? new Date();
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
    if (
      resource === 'partners' &&
      next.isPublished &&
      (!next.cooperationConfirmed || !next.usageAllowed)
    )
      throw new BadRequestException({
        code: 'PUBLICATION_BLOCKED',
        message: 'Cần xác nhận phối hợp và quyền sử dụng logo.',
      });
    if (
      resource === 'certificate-templates' &&
      next.isActive &&
      (!next.signerName || !next.content)
    )
      throw new BadRequestException({
        code: 'TEMPLATE_INCOMPLETE',
        message: 'Mẫu chứng nhận cần nội dung và người ký được xác nhận.',
      });
    if (
      resource === 'seo-redirects' &&
      (!String(next.fromPath).startsWith('/') ||
        !String(next.toPath).startsWith('/') ||
        next.fromPath === next.toPath)
    )
      throw new BadRequestException({
        code: 'REDIRECT_INVALID',
        message: 'Redirect phải nội bộ và không được tự trỏ về chính nó.',
      });
    if (resource === 'settings' && before.key === 'theme') {
      const colors = [
        'primary',
        'primaryDark',
        'sprout',
        'surface',
        'white',
        'ink',
        'muted',
        'border',
      ];
      if (colors.some((key) => !/^#[0-9A-Fa-f]{6}$/u.test(next.value[key])))
        throw new BadRequestException({
          code: 'THEME_INVALID',
          message: 'Màu theme phải dùng mã hex 6 ký tự.',
        });
      if (
        next.value.controlRadius > 8 ||
        next.value.cardRadius > 16 ||
        next.value.contentWidth < 1200 ||
        next.value.contentWidth > 1280
      )
        throw new BadRequestException({
          code: 'THEME_INVALID',
          message: 'Radius hoặc content width vượt quy chuẩn.',
        });
    }
    if (resource === 'settings' && before.key === 'membership') {
      if (next.value.registrationOpen && !next.value.privacyPolicyVersion)
        throw new BadRequestException({
          code: 'POLICY_REQUIRED',
          message: 'Cần phiên bản chính sách trước khi mở đăng ký.',
        });
      if (next.value.registrationOpen) {
        const legalPages = await this.prisma.page.count({
          where: { key: { in: ['privacy', 'rules'] }, status: PublishStatus.PUBLISHED },
        });
        if (legalPages !== 2)
          throw new BadRequestException({
            code: 'LEGAL_REVIEW_REQUIRED',
            message: 'Chính sách bảo mật và quy chế phải được xuất bản trước.',
          });
      }
    }
    if (resource === 'library') {
      const permission = await this.prisma.permission.count({ where: { code: next.permission } });
      if (!permission)
        throw new BadRequestException({
          code: 'PERMISSION_INVALID',
          message: 'Quyền truy cập tài liệu không tồn tại.',
        });
    }
    if (resource === 'media' && next.visibility === 'PUBLIC' && !next.usageRights)
      throw new BadRequestException({
        code: 'MEDIA_RIGHTS_REQUIRED',
        message: 'Cần ghi nhận quyền sử dụng trước khi công khai media.',
      });
  }

  async updatePageSection(
    pageId: string,
    sectionId: string,
    user: AuthUser,
    body: Record<string, unknown>,
  ) {
    this.authorize(user, 'page.edit');
    const section = await this.prisma.pageSection.findFirst({
      where: { id: sectionId, pageId },
      include: { page: { include: { sections: true } } },
    });
    if (!section) throw new NotFoundException();
    if (body['pageVersion'] !== section.page.version)
      throw new ConflictException({ code: 'VERSION_CONFLICT', message: 'Trang đã thay đổi.' });
    const data: Record<string, any> = {};
    for (const key of ['eyebrow', 'title', 'mediaUrl', 'ctaLabel', 'ctaHref'] as const) {
      if (body[key] !== undefined)
        data[key] =
          typeof body[key] === 'string' ? sanitizeHtml(body[key], { allowedTags: [] }) : null;
    }
    if (body['content'] !== undefined) data['content'] = this.sanitizeJson(body['content']);
    if (body['sortOrder'] !== undefined)
      data['sortOrder'] = Math.max(0, Number(body['sortOrder']) || 0);
    if (body['isVisible'] !== undefined) data['isVisible'] = body['isVisible'] === true;
    await this.prisma.$transaction(async (transaction) => {
      await transaction.pageRevision.create({
        data: {
          pageId,
          version: section.page.version,
          snapshot: section.page,
          status: section.page.status,
          createdById: user.id,
        },
      });
      const updated = await transaction.page.updateMany({
        where: { id: pageId, version: section.page.version },
        data: { version: { increment: 1 } },
      });
      if (!updated.count)
        throw new ConflictException({ code: 'VERSION_CONFLICT', message: 'Trang đã thay đổi.' });
      await transaction.pageSection.update({ where: { id: sectionId }, data });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'page.section.update',
      resource: 'page',
      resourceId: pageId,
    });
    return this.prisma.pageSection.findUnique({ where: { id: sectionId } });
  }

  private sanitizeJson(value: unknown): any {
    if (typeof value === 'string') return sanitizeHtml(value, { allowedTags: [] });
    if (Array.isArray(value)) return value.map((item) => this.sanitizeJson(item));
    if (value && typeof value === 'object')
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.sanitizeJson(item)]),
      );
    return value;
  }

  private auditData(data: Record<string, unknown>) {
    return JSON.parse(JSON.stringify(data));
  }
}
