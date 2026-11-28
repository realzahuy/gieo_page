import { resolve } from 'node:path';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContributionStatus,
  MemberStatus,
  PublishStatus,
  RegistrationStatus,
} from '@gieo/database';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';
import { AuditService } from '../../common/services/audit.service';
import { SecurityService } from '../../common/services/security.service';
import type { AuthUser } from '../../common/types/auth.types';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  ContributionDto,
  IdeaDto,
  PrivacyRequestDto,
  ProjectApplicationDto,
  UpdateProfileDto,
} from './dto/portal.dto';

@Injectable()
export class PortalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly security: SecurityService,
    private readonly audit: AuditService,
  ) {}

  async overview(user: AuthUser) {
    const member = await this.profile(user);
    if (user.memberStatus !== MemberStatus.ACTIVE)
      return {
        member,
        stats: { projects: 0, events: 0, approvedHours: 0, certificates: 0 },
        notifications: [],
      };
    const memberId = this.active(user);
    const [projects, events, certificates, hours, notifications] = await Promise.all([
      this.prisma.projectMember.count({ where: { memberId } }),
      this.prisma.eventRegistration.count({
        where: { memberId, status: { not: RegistrationStatus.CANCELLED } },
      }),
      this.prisma.certificate.count({ where: { memberId, status: 'ACTIVE' } }),
      this.prisma.contribution.aggregate({
        where: { memberId, status: ContributionStatus.APPROVED },
        _sum: { hours: true },
      }),
      this.prisma.notification.findMany({
        where: { userId: user.id },
        take: 5,
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    return {
      member,
      stats: { projects, events, certificates, approvedHours: hours._sum.hours ?? 0 },
      notifications,
    };
  }

  async profile(user: AuthUser) {
    if (!user.memberId)
      throw new NotFoundException({
        code: 'MEMBER_NOT_FOUND',
        message: 'Tài khoản chưa có hồ sơ thành viên.',
      });
    const member = await this.prisma.member.findUnique({
      where: { id: user.memberId },
      include: {
        user: { select: { fullName: true, email: true, emailVerifiedAt: true } },
        groups: { include: { group: { include: { chapter: true } } } },
        consents: { orderBy: { grantedAt: 'desc' } },
      },
    });
    if (!member) throw new NotFoundException();
    return member;
  }

  async updateProfile(user: AuthUser, dto: UpdateProfileDto) {
    if (!user.memberId) throw new NotFoundException();
    const before = await this.prisma.member.findUniqueOrThrow({ where: { id: user.memberId } });
    const result = await this.prisma.$transaction(async (transaction) => {
      if (dto.fullName)
        await transaction.user.update({
          where: { id: user.id },
          data: { fullName: dto.fullName, phone: dto.phone ?? before.phone },
        });
      return transaction.member.update({
        where: { id: user.memberId! },
        data: {
          phone: dto.phone ?? before.phone,
          province: dto.province ?? before.province,
          organization: dto.organization ?? before.organization,
          expertise: dto.expertise ?? before.expertise,
          publicBio: dto.publicBio ?? before.publicBio,
          publicProfile: dto.publicProfile ?? before.publicProfile,
          avatarUrl: dto.avatarUrl ?? before.avatarUrl,
        },
      });
    });
    await this.audit.record({
      actorId: user.id,
      action: 'profile.update',
      resource: 'member',
      resourceId: user.memberId,
      scope: 'SELF',
      after: { publicProfile: result.publicProfile },
    });
    return result;
  }

  async card(user: AuthUser) {
    const memberId = this.active(user);
    const member = await this.prisma.member.findUniqueOrThrow({
      where: { id: memberId },
      include: { user: { select: { fullName: true } }, groups: { include: { group: true } } },
    });
    if (!member.verificationTokenCiphertext)
      throw new NotFoundException({
        code: 'CARD_NOT_AVAILABLE',
        message: 'Thẻ thành viên chưa được cấp.',
      });
    const token = this.security.decrypt(member.verificationTokenCiphertext);
    const qr = await QRCode.toDataURL(
      `${process.env.WEB_ORIGIN ?? 'http://localhost:3000'}/verify/${token}`,
      { width: 320, margin: 1, color: { dark: '#FFFFFF', light: '#005447' } },
    );
    return {
      code: member.memberCode,
      fullName: member.user.fullName,
      role: member.groups[0]?.title ?? member.groups[0]?.group.name ?? 'Thành viên GIEO',
      joinedAt: member.joinedAt,
      avatarUrl: member.avatarUrl,
      qr,
    };
  }

  async cardPdf(user: AuthUser) {
    const card = await this.card(user);
    return this.pdf((document) => {
      document.fillColor('#005447').rect(0, 0, 520, 300).fill();
      document.fillColor('#FFFFFF').fontSize(26).text('GIEO', 36, 32);
      document.fontSize(11).text('THẺ THÀNH VIÊN', 36, 70);
      document.fontSize(22).text(card.fullName, 36, 116);
      document
        .fontSize(12)
        .text(card.role, 36, 150)
        .text(card.code ?? '', 36, 178);
      document.image(Buffer.from(card.qr.split(',')[1]!, 'base64'), 380, 80, { width: 110 });
    });
  }

  async projects(user: AuthUser) {
    const memberId = this.active(user);
    const [applications, memberships, tasks] = await Promise.all([
      this.prisma.projectApplication.findMany({
        where: { memberId },
        include: { project: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.projectMember.findMany({ where: { memberId }, include: { project: true } }),
      this.prisma.projectTask.findMany({
        where: { memberId },
        include: { project: { select: { name: true, slug: true } } },
        orderBy: { dueAt: 'asc' },
      }),
    ]);
    return { applications, memberships, tasks };
  }

  async applyProject(user: AuthUser, projectId: string, dto: ProjectApplicationDto) {
    const memberId = this.active(user);
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, publishStatus: PublishStatus.PUBLISHED, registrationOpen: true },
    });
    if (!project)
      throw new NotFoundException({ code: 'PROJECT_NOT_OPEN', message: 'Dự án không mở đăng ký.' });
    return this.prisma.projectApplication.create({
      data: { projectId, memberId, motivation: dto.motivation },
    });
  }

  async updateTask(user: AuthUser, taskId: string, status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED') {
    const memberId = this.active(user);
    const result = await this.prisma.projectTask.updateMany({
      where: { id: taskId, memberId },
      data: { status, completedAt: status === 'COMPLETED' ? new Date() : null },
    });
    if (!result.count)
      throw new NotFoundException({ code: 'TASK_NOT_FOUND', message: 'Nhiệm vụ không tồn tại.' });
    return { updated: true };
  }

  async events(user: AuthUser) {
    const memberId = this.active(user);
    return this.prisma.eventRegistration.findMany({
      where: { memberId },
      omit: { tokenHash: true, tokenCiphertext: true },
      include: { event: true, checkins: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async eventQr(user: AuthUser, registrationId: string) {
    const memberId = this.active(user);
    const registration = await this.prisma.eventRegistration.findFirst({
      where: { id: registrationId, memberId },
      include: { event: true },
    });
    if (!registration?.tokenCiphertext)
      throw new NotFoundException({
        code: 'REGISTRATION_NOT_FOUND',
        message: 'Đăng ký không tồn tại.',
      });
    const token = this.security.decrypt(registration.tokenCiphertext);
    const qr = await QRCode.toDataURL(token, { width: 320, margin: 1 });
    return { qr, code: registration.id, event: registration.event, status: registration.status };
  }

  async cancelEvent(user: AuthUser, registrationId: string) {
    const memberId = this.active(user);
    return this.prisma.$transaction(async (transaction) => {
      const registration = await transaction.eventRegistration.findFirst({
        where: { id: registrationId, memberId },
      });
      if (!registration) throw new NotFoundException();
      if (registration.status === RegistrationStatus.CANCELLED) return { cancelled: true };
      await transaction.$queryRaw`SELECT "id" FROM "Event" WHERE "id" = ${registration.eventId}::uuid FOR UPDATE`;
      await transaction.eventRegistration.update({
        where: { id: registration.id },
        data: { status: RegistrationStatus.CANCELLED },
      });
      const event = await transaction.event.findUniqueOrThrow({
        where: { id: registration.eventId },
      });
      if (registration.status === RegistrationStatus.CONFIRMED && event.capacity !== null) {
        const count = await transaction.eventRegistration.count({
          where: { eventId: event.id, status: RegistrationStatus.CONFIRMED },
        });
        if (count < event.capacity) {
          const next = await transaction.eventRegistration.findFirst({
            where: { eventId: event.id, status: RegistrationStatus.WAITLIST },
            orderBy: { createdAt: 'asc' },
          });
          if (next)
            await transaction.eventRegistration.update({
              where: { id: next.id },
              data: { status: RegistrationStatus.CONFIRMED },
            });
        }
      }
      return { cancelled: true };
    });
  }

  async contributions(user: AuthUser) {
    const memberId = this.active(user);
    const [items, hours] = await Promise.all([
      this.prisma.contribution.findMany({
        where: { memberId },
        include: { project: true, event: true, confirmedBy: { select: { fullName: true } } },
        orderBy: { occurredAt: 'desc' },
      }),
      this.prisma.contribution.aggregate({
        where: { memberId, status: ContributionStatus.APPROVED },
        _sum: { hours: true },
      }),
    ]);
    return { items, approvedHours: hours._sum.hours ?? 0 };
  }

  async createContribution(user: AuthUser, dto: ContributionDto) {
    const memberId = this.active(user);
    const occurredAt = new Date(dto.occurredAt);
    if (Number.isNaN(occurredAt.getTime()) || occurredAt > new Date(Date.now() + 86_400_000))
      throw new BadRequestException({
        code: 'DATE_INVALID',
        message: 'Ngày đóng góp không hợp lệ.',
      });
    return this.prisma.contribution.create({
      data: {
        memberId,
        projectId: dto.projectId || null,
        eventId: dto.eventId || null,
        type: dto.type,
        title: dto.title,
        description: dto.description,
        hours: dto.hours,
        evidenceUrl: dto.evidenceUrl || null,
        occurredAt,
      },
    });
  }

  async certificates(user: AuthUser) {
    const memberId = this.active(user);
    return this.prisma.certificate.findMany({
      where: { memberId },
      omit: { tokenHash: true, tokenCiphertext: true },
      include: { event: true, template: true },
      orderBy: { issuedAt: 'desc' },
    });
  }

  async certificatePdf(user: AuthUser, certificateId: string) {
    const memberId = this.active(user);
    const certificate = await this.prisma.certificate.findFirst({
      where: { id: certificateId, memberId },
      include: { member: { include: { user: true } }, template: true, event: true },
    });
    if (!certificate)
      throw new NotFoundException({
        code: 'CERTIFICATE_NOT_FOUND',
        message: 'Chứng nhận không tồn tại.',
      });
    return this.pdf((document) => {
      document.fontSize(28).fillColor('#005447').text('GIEO', { align: 'center' });
      document
        .moveDown(2)
        .fontSize(22)
        .fillColor('#152B25')
        .text('CHỨNG NHẬN', { align: 'center' });
      document.moveDown().fontSize(16).text(certificate.title, { align: 'center' });
      document.moveDown(2).fontSize(13).text('Chứng nhận cho', { align: 'center' });
      document.moveDown().fontSize(24).text(certificate.member.user.fullName, { align: 'center' });
      document.moveDown(2).fontSize(12).text(certificate.content, { align: 'center', width: 480 });
      document.moveDown(2).fontSize(10).text(`Mã: ${certificate.code}`, { align: 'center' });
      document.text(`Ngày cấp: ${certificate.issuedAt.toISOString().slice(0, 10)}`, {
        align: 'center',
      });
      if (certificate.status === 'REVOKED')
        document
          .moveDown(2)
          .fontSize(18)
          .fillColor('#A43232')
          .text('ĐÃ THU HỒI', { align: 'center' });
    });
  }

  async library(user: AuthUser) {
    this.active(user);
    return this.prisma.internalDocument.findMany({
      where: { isPublished: true, permission: { in: [...user.permissions] } },
      include: { media: { select: { id: true, originalName: true, mimeType: true, size: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async notifications(user: AuthUser) {
    this.active(user);
    return this.prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async readNotification(user: AuthUser, id: string) {
    this.active(user);
    const result = await this.prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { readAt: new Date() },
    });
    if (!result.count) throw new NotFoundException();
    return { read: true };
  }

  async network(user: AuthUser) {
    const memberId = this.active(user);
    return this.prisma.memberGroupMembership.findMany({
      where: { memberId },
      include: { group: { include: { chapter: true } }, member: { select: { memberCode: true } } },
    });
  }

  async ideas(user: AuthUser) {
    const memberId = this.active(user);
    return this.prisma.idea.findMany({ where: { memberId }, orderBy: { createdAt: 'desc' } });
  }

  async createIdea(user: AuthUser, dto: IdeaDto) {
    const memberId = this.active(user);
    return this.prisma.idea.create({
      data: { memberId, title: dto.title, description: dto.description },
    });
  }

  async privacyRequests(user: AuthUser) {
    return this.prisma.privacyRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPrivacyRequest(user: AuthUser, dto: PrivacyRequestDto) {
    return this.prisma.privacyRequest.create({
      data: { userId: user.id, type: dto.type, note: dto.note ?? null },
    });
  }

  private active(user: AuthUser) {
    if (!user.memberId || user.memberStatus !== MemberStatus.ACTIVE) {
      throw new ForbiddenException({
        code: 'MEMBER_NOT_ACTIVE',
        message: 'Chức năng này chỉ dành cho thành viên đã được phê duyệt.',
      });
    }
    return user.memberId;
  }

  private pdf(draw: (document: PDFKit.PDFDocument) => void) {
    const document = new PDFDocument({
      size: 'A4',
      margin: 56,
      info: { Title: 'GIEO', Author: 'GIEO' },
    });
    document.registerFont(
      'Regular',
      resolve(process.cwd(), '../../assets/fonts/BeVietnamPro-Regular.ttf'),
    );
    document.registerFont(
      'SemiBold',
      resolve(process.cwd(), '../../assets/fonts/BeVietnamPro-SemiBold.ttf'),
    );
    document.font('Regular');
    const chunks: Buffer[] = [];
    document.on('data', (chunk: Buffer) => chunks.push(chunk));
    const completed = new Promise<Buffer>((resolve) =>
      document.on('end', () => resolve(Buffer.concat(chunks))),
    );
    draw(document);
    document.end();
    return completed;
  }
}
