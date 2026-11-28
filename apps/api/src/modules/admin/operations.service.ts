import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApplicationStatus,
  ContributionStatus,
  MemberStatus,
  PublishStatus,
  ScopeType,
} from '@gieo/database';
import { AuditService } from '../../common/services/audit.service';
import { BusinessCodeService } from '../../common/services/business-code.service';
import { MailerService } from '../../common/services/mailer.service';
import { PolicyService } from '../../common/services/policy.service';
import { SecurityService } from '../../common/services/security.service';
import type { AuthUser } from '../../common/types/auth.types';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  ApplicationReviewDto,
  AssignRoleDto,
  CertificateIssueDto,
  CheckinDto,
  ContributionReviewDto,
  MemberReviewDto,
} from './dto/operations.dto';

@Injectable()
export class OperationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly policy: PolicyService,
    private readonly audit: AuditService,
    private readonly codes: BusinessCodeService,
    private readonly security: SecurityService,
    private readonly mailer: MailerService,
  ) {}

  async dashboard(user: AuthUser) {
    this.authorize(user, 'system.dashboard');
    const [membersPending, projects, events, postsPending, contactsNew, contributionsPending] =
      await Promise.all([
        this.prisma.member.count({ where: { status: MemberStatus.PENDING_REVIEW } }),
        this.prisma.project.count(),
        this.prisma.event.count(),
        this.prisma.post.count({ where: { status: PublishStatus.REVIEW } }),
        this.prisma.contact.count({ where: { status: 'NEW' } }),
        this.prisma.contribution.count({ where: { status: ContributionStatus.PENDING } }),
      ]);
    return { membersPending, projects, events, postsPending, contactsNew, contributionsPending };
  }

  async members(user: AuthUser, query: Record<string, string>) {
    this.authorize(user, 'member.read');
    const page = Math.max(1, Number(query['page']) || 1);
    const limit = Math.min(100, Math.max(1, Number(query['limit']) || 25));
    const chapterIds = this.policy.scopedIds(user, 'member.read', ScopeType.CHAPTER);
    if (chapterIds?.length === 0)
      return { items: [], pagination: { page, limit, total: 0, totalPages: 0 } };
    const search = (query['q'] ?? '').trim();
    const where = {
      ...(query['status'] ? { status: query['status'] as MemberStatus } : {}),
      ...(chapterIds ? { groups: { some: { group: { chapterId: { in: chapterIds } } } } } : {}),
      ...(search
        ? {
            OR: [
              { memberCode: { contains: search, mode: 'insensitive' as const } },
              { user: { fullName: { contains: search, mode: 'insensitive' as const } } },
              { user: { email: { contains: search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.member.findMany({
        where,
        include: {
          user: { select: { fullName: true, email: true, emailVerifiedAt: true } },
          groups: { include: { group: { include: { chapter: true } } } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.member.count({ where }),
    ]);
    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  }

  private assertMemberScope(
    user: AuthUser,
    member: { groups: Array<{ group: { chapterId: string | null } }> },
    permission: string,
  ) {
    const chapterIds = this.policy.scopedIds(user, permission, ScopeType.CHAPTER);
    if (chapterIds === null) return;
    const memberChapters = member.groups
      .map((entry) => entry.group.chapterId)
      .filter((id): id is string => Boolean(id));
    if (!memberChapters.some((id) => chapterIds.includes(id)))
      throw new ForbiddenException({
        code: 'SCOPE_DENIED',
        message: 'Thành viên nằm ngoài chapter được giao.',
      });
  }

  async reviewMember(id: string, user: AuthUser, dto: MemberReviewDto) {
    const member = await this.prisma.member.findUnique({
      where: { id },
      include: { user: true, groups: { include: { group: true } } },
    });
    if (!member) throw new NotFoundException();
    const permission =
      dto.status === MemberStatus.ACTIVE || dto.status === MemberStatus.SUSPENDED
        ? 'member.approve'
        : 'member.review';
    this.authorize(user, permission);
    this.assertMemberScope(user, member, permission);
    const rawToken =
      dto.status === MemberStatus.ACTIVE && !member.verificationTokenHash
        ? this.security.token()
        : null;
    const result = await this.prisma.$transaction(async (transaction) => {
      const memberCode =
        dto.status === MemberStatus.ACTIVE
          ? (member.memberCode ?? (await this.codes.next(transaction, 'member')))
          : member.memberCode;
      const updated = await transaction.member.update({
        where: { id },
        data: {
          status: dto.status,
          memberCode,
          reviewNote: dto.note ?? null,
          approvedAt: dto.status === MemberStatus.ACTIVE ? new Date() : member.approvedAt,
          approvedById: dto.status === MemberStatus.ACTIVE ? user.id : member.approvedById,
          joinedAt:
            dto.status === MemberStatus.ACTIVE ? (member.joinedAt ?? new Date()) : member.joinedAt,
          verificationTokenHash: rawToken
            ? this.security.hashToken(rawToken)
            : member.verificationTokenHash,
          verificationTokenCiphertext: rawToken
            ? this.security.encrypt(rawToken)
            : member.verificationTokenCiphertext,
        },
      });
      if (dto.status === MemberStatus.ACTIVE) {
        const role = await transaction.role.findUniqueOrThrow({ where: { code: 'MEMBER' } });
        await transaction.userRole.upsert({
          where: {
            userId_roleId_scopeType_scopeId: {
              userId: member.userId,
              roleId: role.id,
              scopeType: ScopeType.SELF,
              scopeId: member.id,
            },
          },
          update: {},
          create: {
            userId: member.userId,
            roleId: role.id,
            scopeType: ScopeType.SELF,
            scopeId: member.id,
          },
        });
      }
      await transaction.user.update({
        where: { id: member.userId },
        data: { authzVersion: { increment: 1 } },
      });
      await transaction.notification.create({
        data: {
          userId: member.userId,
          title: 'Cập nhật hồ sơ thành viên',
          body: `Hồ sơ của bạn hiện ở trạng thái ${dto.status}. ${dto.note ?? ''}`,
          href: '/portal',
        },
      });
      return updated;
    });
    await this.audit.record({
      actorId: user.id,
      action: `member.${dto.status.toLowerCase()}`,
      resource: 'member',
      resourceId: id,
      after: { note: dto.note ?? null },
    });
    await this.mailer.queue('member-status', member.user.email, {
      fullName: member.user.fullName,
      status: dto.status,
      note: dto.note ?? '',
    });
    return result;
  }

  async reviewApplication(id: string, user: AuthUser, dto: ApplicationReviewDto) {
    this.authorize(user, 'project.application.review');
    const application = await this.prisma.projectApplication.findUnique({
      where: { id },
      include: { member: true, project: true },
    });
    if (!application) throw new NotFoundException();
    this.policy.assertScope(
      user,
      'project.application.review',
      ScopeType.PROJECT,
      application.projectId,
    );
    const result = await this.prisma.$transaction(async (transaction) => {
      const updated = await transaction.projectApplication.update({
        where: { id },
        data: {
          status: dto.status,
          reviewNote: dto.note ?? null,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
      });
      if (dto.status === ApplicationStatus.APPROVED) {
        await transaction.projectMember.upsert({
          where: {
            projectId_memberId: {
              projectId: application.projectId,
              memberId: application.memberId,
            },
          },
          update: {},
          create: {
            projectId: application.projectId,
            memberId: application.memberId,
            role: 'Thành viên dự án',
            isPublic: false,
          },
        });
      }
      await transaction.notification.create({
        data: {
          userId: application.member.userId,
          title: `Nguyện vọng tham gia ${application.project.name}`,
          body: `Trạng thái: ${dto.status}. ${dto.note ?? ''}`,
          href: '/portal/projects',
        },
      });
      return updated;
    });
    await this.audit.record({
      actorId: user.id,
      action: 'project.application.review',
      resource: 'project-application',
      resourceId: id,
      scope: application.projectId,
    });
    return result;
  }

  async checkin(eventId: string, user: AuthUser, dto: CheckinDto) {
    this.authorize(user, 'event.checkin');
    this.policy.assertScope(user, 'event.checkin', ScopeType.EVENT, eventId);
    if (dto.manual && !dto.reason)
      throw new BadRequestException({
        code: 'REASON_REQUIRED',
        message: 'Xử lý thủ công phải có lý do.',
      });
    const registration = await this.prisma.eventRegistration.findFirst({
      where: { tokenHash: this.security.hashToken(dto.token), eventId },
    });
    if (!registration || registration.status === 'CANCELLED')
      throw new NotFoundException({
        code: 'QR_INVALID',
        message: 'QR không hợp lệ cho sự kiện này.',
      });
    const checkin = await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.eventCheckIn.create({
        data: {
          registrationId: registration.id,
          type: dto.type,
          scannedById: user.id,
          manual: dto.manual ?? false,
          reason: dto.reason ?? null,
        },
      });
      if (dto.type === 'IN')
        await transaction.eventRegistration.update({
          where: { id: registration.id },
          data: { status: 'ATTENDED' },
        });
      return created;
    });
    await this.audit.record({
      actorId: user.id,
      action: `event.checkin.${dto.type.toLowerCase()}`,
      resource: 'event-registration',
      resourceId: registration.id,
      scope: eventId,
    });
    return { ...checkin, fullName: registration.fullName };
  }

  async contributions(user: AuthUser) {
    this.authorize(user, 'contribution.read');
    const projectIds = this.policy.scopedIds(user, 'contribution.read', ScopeType.PROJECT);
    const eventIds = this.policy.scopedIds(user, 'contribution.read', ScopeType.EVENT);
    let where = {};
    if (projectIds !== null && eventIds !== null) {
      const conditions = [
        projectIds?.length ? { projectId: { in: projectIds } } : null,
        eventIds?.length ? { eventId: { in: eventIds } } : null,
      ].filter(Boolean);
      if (!conditions.length) return [];
      where = { OR: conditions };
    }
    return this.prisma.contribution.findMany({
      where,
      include: {
        member: { include: { user: { select: { fullName: true, email: true } } } },
        project: true,
        event: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async reviewContribution(id: string, user: AuthUser, dto: ContributionReviewDto) {
    this.authorize(user, 'contribution.review');
    const contribution = await this.prisma.contribution.findUnique({
      where: { id },
      include: { member: true },
    });
    if (!contribution) throw new NotFoundException();
    if (contribution.projectId)
      this.policy.assertScope(
        user,
        'contribution.review',
        ScopeType.PROJECT,
        contribution.projectId,
      );
    else if (contribution.eventId)
      this.policy.assertScope(user, 'contribution.review', ScopeType.EVENT, contribution.eventId);
    else if (this.policy.scopedIds(user, 'contribution.review', ScopeType.PROJECT) !== null)
      throw new ForbiddenException({
        code: 'GLOBAL_SCOPE_REQUIRED',
        message: 'Cần quyền toàn cục để duyệt đóng góp ngoài dự án.',
      });
    const result = await this.prisma.contribution.update({
      where: { id },
      data: {
        status: dto.status,
        confirmedById: user.id,
        confirmedAt: new Date(),
        reviewNote: dto.note ?? null,
      },
    });
    await this.prisma.notification.create({
      data: {
        userId: contribution.member.userId,
        title: 'Cập nhật ghi nhận đóng góp',
        body: `${contribution.title}: ${dto.status}. ${dto.note ?? ''}`,
        href: '/portal/contributions',
      },
    });
    await this.audit.record({
      actorId: user.id,
      action: `contribution.${dto.status.toLowerCase()}`,
      resource: 'contribution',
      resourceId: id,
      after: { note: dto.note ?? null },
    });
    return result;
  }

  async certificates(user: AuthUser) {
    this.authorize(user, 'certificate.read');
    return this.prisma.certificate.findMany({
      omit: { tokenHash: true, tokenCiphertext: true },
      include: {
        member: { include: { user: { select: { fullName: true, email: true } } } },
        template: true,
        event: true,
      },
      orderBy: { issuedAt: 'desc' },
      take: 200,
    });
  }

  async issueCertificate(user: AuthUser, dto: CertificateIssueDto) {
    this.authorize(user, 'certificate.issue');
    if (dto.eventId)
      this.policy.assertScope(user, 'certificate.issue', ScopeType.EVENT, dto.eventId);
    else if (this.policy.scopedIds(user, 'certificate.issue', ScopeType.EVENT) !== null)
      throw new ForbiddenException({
        code: 'GLOBAL_SCOPE_REQUIRED',
        message: 'Cần quyền toàn cục để cấp chứng nhận ngoài sự kiện.',
      });
    const [member, template] = await Promise.all([
      this.prisma.member.findFirst({
        where: { id: dto.memberId, status: MemberStatus.ACTIVE },
        include: { user: true },
      }),
      this.prisma.certificateTemplate.findFirst({ where: { id: dto.templateId, isActive: true } }),
    ]);
    if (!member || !template)
      throw new BadRequestException({
        code: 'CERTIFICATE_INPUT_INVALID',
        message: 'Thành viên hoặc mẫu chứng nhận không hợp lệ.',
      });
    const rawToken = this.security.token();
    const certificate = await this.prisma.$transaction(async (transaction) => {
      const code = await this.codes.next(transaction, 'certificate');
      const created = await transaction.certificate.create({
        data: {
          code,
          tokenHash: this.security.hashToken(rawToken),
          tokenCiphertext: this.security.encrypt(rawToken),
          templateId: template.id,
          memberId: member.id,
          eventId: dto.eventId ?? null,
          title: dto.title,
          content: dto.content,
          issuedById: user.id,
        },
      });
      await transaction.notification.create({
        data: {
          userId: member.userId,
          title: 'Bạn có chứng nhận mới',
          body: dto.title,
          href: '/portal/certificates',
        },
      });
      return created;
    });
    await this.audit.record({
      actorId: user.id,
      action: 'certificate.issue',
      resource: 'certificate',
      resourceId: certificate.id,
      scope: dto.eventId ?? 'GLOBAL',
    });
    return certificate;
  }

  async revokeCertificate(id: string, user: AuthUser, reason: string) {
    this.authorize(user, 'certificate.revoke');
    const certificate = await this.prisma.certificate.update({
      where: { id },
      data: { status: 'REVOKED', revokedAt: new Date(), revokeReason: reason },
    });
    await this.audit.record({
      actorId: user.id,
      action: 'certificate.revoke',
      resource: 'certificate',
      resourceId: id,
      after: { reason },
    });
    return certificate;
  }

  async access(user: AuthUser) {
    this.authorize(user, 'access.read');
    const [roles, users] = await Promise.all([
      this.prisma.role.findMany({
        include: { permissions: { include: { permission: true } } },
        orderBy: { code: 'asc' },
      }),
      this.prisma.user.findMany({
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          member: { select: { id: true, memberCode: true } },
          roles: { include: { role: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
    ]);
    return { roles, users };
  }

  async assignRole(user: AuthUser, dto: AssignRoleDto) {
    this.authorize(user, 'access.manage');
    const [target, role] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: dto.userId }, include: { member: true } }),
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
        : (dto.scopeId ?? (dto.scopeType === ScopeType.SELF ? target.member?.id : ''));
    if (!scopeId)
      throw new BadRequestException({
        code: 'SCOPE_REQUIRED',
        message: 'Phạm vi phân quyền không hợp lệ.',
      });
    if (dto.scopeType === ScopeType.PROJECT)
      await this.prisma.project.findUniqueOrThrow({ where: { id: scopeId } });
    if (dto.scopeType === ScopeType.EVENT)
      await this.prisma.event.findUniqueOrThrow({ where: { id: scopeId } });
    if (dto.scopeType === ScopeType.CHAPTER)
      await this.prisma.chapter.findUniqueOrThrow({ where: { id: scopeId } });
    const validUntil = dto.validUntil ? new Date(dto.validUntil) : null;
    if (validUntil && validUntil <= new Date())
      throw new BadRequestException({
        code: 'DATE_INVALID',
        message: 'Hạn quyền phải ở tương lai.',
      });
    const assignment = await this.prisma.userRole.upsert({
      where: {
        userId_roleId_scopeType_scopeId: {
          userId: target.id,
          roleId: role.id,
          scopeType: dto.scopeType,
          scopeId,
        },
      },
      update: { validUntil },
      create: { userId: target.id, roleId: role.id, scopeType: dto.scopeType, scopeId, validUntil },
    });
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: target.id },
        data: { authzVersion: { increment: 1 } },
      }),
      this.prisma.session.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    await this.audit.record({
      actorId: user.id,
      action: 'access.assign',
      resource: 'user-role',
      resourceId: assignment.id,
      after: { targetUserId: target.id, role: role.code, scope: dto.scopeType, scopeId },
    });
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
      this.prisma.user.update({
        where: { id: assignment.userId },
        data: { authzVersion: { increment: 1 } },
      }),
      this.prisma.session.updateMany({
        where: { userId: assignment.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    await this.audit.record({
      actorId: user.id,
      action: 'access.revoke',
      resource: 'user-role',
      resourceId: id,
    });
    return { revoked: true };
  }

  async auditLogs(user: AuthUser) {
    this.authorize(user, 'audit.read');
    return this.prisma.auditLog.findMany({
      include: { actor: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async email(user: AuthUser) {
    this.authorize(user, 'email.read');
    const [templates, logs] = await Promise.all([
      this.prisma.emailTemplate.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.emailLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
    ]);
    return { templates, logs };
  }

  async reports(user: AuthUser) {
    this.authorize(user, 'report.read');
    const [memberStatuses, projectStatuses, eventStatuses, hours] = await Promise.all([
      this.prisma.member.groupBy({ by: ['status'], _count: true }),
      this.prisma.project.groupBy({ by: ['status'], _count: true }),
      this.prisma.event.groupBy({ by: ['publishStatus'], _count: true }),
      this.prisma.contribution.aggregate({
        where: { status: ContributionStatus.APPROVED },
        _sum: { hours: true },
      }),
    ]);
    return { memberStatuses, projectStatuses, eventStatuses, approvedHours: hours._sum.hours ?? 0 };
  }

  async exportMembers(user: AuthUser) {
    this.authorize(user, 'report.export');
    this.authorize(user, 'member.export');
    const chapterIds = this.policy.scopedIds(user, 'member.export', ScopeType.CHAPTER);
    if (chapterIds?.length === 0) return 'memberCode,fullName,email,status,province\n';
    const members = await this.prisma.member.findMany({
      where: chapterIds ? { groups: { some: { group: { chapterId: { in: chapterIds } } } } } : {},
      include: { user: { select: { fullName: true, email: true } } },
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
      [member.memberCode, member.user.fullName, member.user.email, member.status, member.province]
        .map(escape)
        .join(','),
    );
    return '\uFEFFmemberCode,fullName,email,status,province\n' + rows.join('\n');
  }

  private authorize(user: AuthUser, permission: string) {
    if (!user.permissions.has(permission))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền thực hiện thao tác này.',
      });
  }
}
