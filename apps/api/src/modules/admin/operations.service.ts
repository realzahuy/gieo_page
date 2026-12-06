import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ScopeType } from '@gieo/database';
import { PolicyService } from '../../common/services/policy.service.js';
import { SecurityService } from '../../common/services/security.service.js';
import type { AuthUser } from '../../common/types/auth.types.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AssignRoleDto, CheckinDto } from './dto/operations.dto.js';

/** `page` (from 1) and `limit` (1–100, default 20) of a list request. */
function paging(query: Record<string, string>) {
  const page = Math.max(1, Number(query['page']) || 1);
  const limit = Math.min(100, Math.max(1, Number(query['limit']) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

@Injectable()
export class OperationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly security: SecurityService,
  ) {}

  async dashboard(user: AuthUser) {
    this.authorize(user, 'system.dashboard');
    const [projects, events, contactsNew] = await Promise.all([
      this.prisma.project.count(),
      this.prisma.event.count(),
      this.prisma.contact.count({ where: { status: 'NEW' } }),
    ]);
    return { projects, events, contactsNew };
  }

  async checkin(eventId: string, user: AuthUser, dto: CheckinDto) {
    this.authorize(user, 'event.checkin');
    this.policy.assertScope(user, 'event.checkin', ScopeType.EVENT, eventId);
    const tokenHash = this.security.hashToken(dto.token);
    return this.prisma.$transaction(async (transaction) => {
      const [registration] = await transaction.$queryRaw<Array<{ id: string; fullName: string }>>`
        SELECT "id", "fullName"
        FROM "EventRegistration"
        WHERE "tokenHash" = ${tokenHash} AND "eventId" = ${eventId}::uuid
        FOR UPDATE
      `;
      if (!registration)
        throw new NotFoundException({
          code: 'QR_INVALID',
          message: 'QR không hợp lệ cho sự kiện này.',
        });

      const registrationId = registration.id;
      const previous = await transaction.eventCheckIn.findUnique({ where: { registrationId } });
      const now = new Date();
      if (dto.type === 'IN') {
        if (previous)
          throw new ConflictException({
            code: 'ALREADY_CHECKED_IN',
            message: `${registration.fullName} đã check-in rồi.`,
          });
        await transaction.eventCheckIn.create({ data: { registrationId, checkedInAt: now } });
        await transaction.eventRegistration.update({
          where: { id: registrationId },
          data: { status: 'ATTENDED' },
        });
      } else {
        if (!previous)
          throw new ConflictException({
            code: 'NOT_CHECKED_IN',
            message: `${registration.fullName} chưa check-in.`,
          });
        if (previous.checkedOutAt)
          throw new ConflictException({
            code: 'ALREADY_CHECKED_OUT',
            message: `${registration.fullName} đã check-out rồi.`,
          });
        await transaction.eventCheckIn.update({
          where: { registrationId },
          data: { checkedOutAt: now },
        });
      }
      return { registrationId, type: dto.type, createdAt: now, fullName: registration.fullName };
    });
  }

  /**
   * One page of an event's registrations with their check-in/out times. `mode=attended` keeps
   * those who checked in; any other mode lists every registration, checked in or not, so the
   * registration list stays a complete record.
   */
  async registrations(eventId: string, user: AuthUser, query: Record<string, string>) {
    this.authorize(user, 'event.read');
    this.policy.assertScope(user, 'event.read', ScopeType.EVENT, eventId);
    const page = Math.max(1, Number(query['page']) || 1);
    const limit = Math.min(100, Math.max(1, Number(query['limit']) || 20));
    const search = (query['q'] ?? '').trim().slice(0, 100);
    const checkedIn = { checkin: { isNot: null } };
    const where = {
      eventId,
      ...(query['mode'] === 'attended' ? checkedIn : {}),
      ...(search
        ? {
            OR: (['fullName', 'email', 'phone', 'organization', 'attendeeRole'] as const).map(
              (field) => ({ [field]: { contains: search, mode: 'insensitive' as const } }),
            ),
          }
        : {}),
    };
    const [items, total, registered, attended, checkedOut] = await Promise.all([
      this.prisma.eventRegistration.findMany({
        where,
        omit: { tokenHash: true, tokenCiphertext: true },
        include: {
          checkin: { select: { checkedInAt: true, checkedOutAt: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.eventRegistration.count({ where }),
      this.prisma.eventRegistration.count({ where: { eventId } }),
      this.prisma.eventRegistration.count({ where: { eventId, ...checkedIn } }),
      this.prisma.eventRegistration.count({
        where: { eventId, checkin: { is: { checkedOutAt: { not: null } } } },
      }),
    ]);
    return {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      counts: { registered, attended, checkedOut },
    };
  }

  /** Accounts, newest first, a page at a time; `q` searches name and email. */
  async accessUsers(user: AuthUser, query: Record<string, string>) {
    this.authorize(user, 'access.read');
    const { page, limit, skip } = paging(query);
    const q = query['q']?.trim();
    const where = q
      ? {
          OR: [
            { fullName: { contains: q, mode: 'insensitive' as const } },
            { email: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          roles: {
            select: {
              id: true,
              scopeType: true,
              role: { select: { id: true, code: true, name: true } },
            },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  /** Roles, by name, a page at a time; `q` searches name and code. */
  async accessRoles(user: AuthUser, query: Record<string, string>) {
    this.authorize(user, 'access.read');
    const { page, limit, skip } = paging(query);
    const q = query['q']?.trim();
    const where = q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' as const } },
            { code: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      this.prisma.role.findMany({
        where,
        select: { id: true, code: true, name: true },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.role.count({ where }),
    ]);
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  async assignRole(user: AuthUser, dto: AssignRoleDto) {
    this.authorize(user, 'access.manage');
    const [target, role] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: dto.userId } }),
      this.prisma.role.findUnique({
        where: { code: dto.roleCode },
        include: { permissions: { include: { permission: true } } },
      }),
    ]);
    if (!target || !role)
      throw new BadRequestException({
        code: 'ACCESS_INPUT_INVALID',
        message: 'Tài khoản hoặc vai trò không tồn tại.',
      });
    if (!role.permissions.every((entry) => user.permissions.has(entry.permission.code)))
      throw new ForbiddenException({
        code: 'PRIVILEGE_ESCALATION',
        message: 'Không thể gán vai trò vượt quyền của chính mình.',
      });
    const scopeId =
      dto.scopeType === ScopeType.GLOBAL
        ? ''
        : (dto.scopeId ?? (dto.scopeType === ScopeType.SELF ? target.id : ''));
    if (!scopeId)
      throw new BadRequestException({
        code: 'SCOPE_REQUIRED',
        message: 'Phạm vi phân quyền không hợp lệ.',
      });
    if (dto.scopeType === ScopeType.PROJECT)
      await this.prisma.project.findUniqueOrThrow({ where: { id: scopeId } });
    if (dto.scopeType === ScopeType.EVENT)
      await this.prisma.event.findUniqueOrThrow({ where: { id: scopeId } });
    const validUntil = dto.validUntil ? new Date(dto.validUntil) : null;
    if (validUntil && validUntil <= new Date())
      throw new BadRequestException({
        code: 'DATE_INVALID',
        message: 'Hạn quyền phải ở tương lai.',
      });
    const [assignment] = await this.prisma.$transaction([
      this.prisma.userRole.upsert({
        where: {
          userId_roleId_scopeType_scopeId: {
            userId: target.id,
            roleId: role.id,
            scopeType: dto.scopeType,
            scopeId,
          },
        },
        update: { validUntil },
        create: {
          userId: target.id,
          roleId: role.id,
          scopeType: dto.scopeType,
          scopeId,
          validUntil,
        },
      }),
      this.prisma.session.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return assignment;
  }

  async revokeRole(id: string, user: AuthUser) {
    this.authorize(user, 'access.manage');
    const assignment = await this.prisma.userRole.findUnique({
      where: { id },
      include: { role: true },
    });
    if (!assignment) throw new NotFoundException();
    if (assignment.userId === user.id && assignment.role.code === 'SUPER_ADMIN')
      throw new ForbiddenException({
        code: 'SELF_LOCKOUT_DENIED',
        message: 'Không thể tự thu hồi Super Admin.',
      });
    await this.prisma.$transaction([
      this.prisma.userRole.delete({ where: { id } }),
      this.prisma.session.updateMany({
        where: { userId: assignment.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { revoked: true };
  }

  async reports(user: AuthUser) {
    this.authorize(user, 'report.read');
    const [memberCount, projectStatuses, eventCount] = await Promise.all([
      this.prisma.member.count(),
      this.prisma.project.groupBy({ by: ['status'], _count: true }),
      this.prisma.event.count(),
    ]);
    return { memberCount, projectStatuses, eventCount };
  }

  async exportMembers(user: AuthUser) {
    this.authorize(user, 'report.export');
    this.authorize(user, 'member.export');
    if (!this.policy.hasScope(user, 'member.export', ScopeType.GLOBAL, ''))
      return 'memberCode,fullName,email,province\n';
    const members = await this.prisma.member.findMany({
      orderBy: { memberCode: 'asc' },
      take: 10_000,
    });
    const escape = (value: unknown) => {
      let text =
        typeof value === 'string'
          ? value
          : typeof value === 'number' || typeof value === 'boolean'
            ? String(value)
            : '';
      if (/^[=+\-@\t\r]/u.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const rows = members.map((member) =>
      [member.memberCode, member.fullName, member.email, member.province].map(escape).join(','),
    );
    return '\uFEFFmemberCode,fullName,email,province\n' + rows.join('\n');
  }

  private authorize(user: AuthUser, permission: string) {
    if (!user.permissions.has(permission))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền thực hiện thao tác này.',
      });
  }
}
