import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { MemberStatus, TokenType } from '@gieo/database';
import argon2 from 'argon2';
import type { CookieOptions, Response } from 'express';
import { environment } from '../../config/environment';
import { AuthContextService } from '../../common/services/auth-context.service';
import { MailerService } from '../../common/services/mailer.service';
import { SecurityService } from '../../common/services/security.service';
import type { AuthUser } from '../../common/types/auth.types';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  TokenDto,
} from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly security: SecurityService,
    private readonly context: AuthContextService,
    private readonly mailer: MailerService,
  ) {}

  async register(dto: RegisterDto) {
    const setting = await this.prisma.setting.findUnique({ where: { key: 'membership' } });
    const config = setting?.value as
      { registrationOpen?: boolean; privacyPolicyVersion?: string | null } | undefined;
    if (!config?.registrationOpen || !config.privacyPolicyVersion) {
      throw new ForbiddenException({
        code: 'REGISTRATION_CLOSED',
        message: 'Đăng ký sẽ được mở sau khi quy chế và chính sách dữ liệu được phê duyệt.',
      });
    }
    if (!dto.consent)
      throw new BadRequestException({
        code: 'CONSENT_REQUIRED',
        message: 'Bạn cần đồng ý với thông báo xử lý dữ liệu.',
      });
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing)
      return {
        accepted: true,
        message: 'Nếu hồ sơ hợp lệ, hướng dẫn tiếp theo sẽ được gửi qua email.',
      };
    const rawToken = this.security.token();
    const verificationUrl = `${environment.webOrigin}/verify-email?token=${rawToken}`;
    const user = await this.prisma.$transaction(async (transaction) => {
      const created = await transaction.user.create({
        data: {
          email,
          fullName: dto.fullName.trim(),
          phone: dto.phone,
          passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }),
          member: {
            create: {
              status: MemberStatus.PENDING_EMAIL,
              phone: dto.phone,
              province: dto.province,
              organization: dto.organization ?? null,
              expertise: dto.expertise ?? null,
              desiredRole: dto.desiredRole ?? null,
              interests: dto.interests ?? [],
              skills: dto.skills ?? null,
              experience: dto.experience ?? null,
              motivation: dto.motivation ?? null,
              publicProfile: dto.publicProfile ?? false,
            },
          },
        },
        include: { member: true },
      });
      await transaction.consent.create({
        data: {
          userId: created.id,
          memberId: created.member!.id,
          type: 'MEMBERSHIP_DATA',
          policyVersion: config.privacyPolicyVersion!,
          purpose: 'Tiếp nhận, xét duyệt và vận hành hồ sơ thành viên GIEO.',
        },
      });
      await transaction.oneTimeToken.create({
        data: {
          userId: created.id,
          type: TokenType.EMAIL_VERIFICATION,
          tokenHash: this.security.hashToken(rawToken),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      return created;
    });
    await this.mailer.queue(
      'verify-email',
      email,
      { fullName: user.fullName, verificationUrl, expiryHours: '24' },
      ['verificationUrl'],
    );
    return {
      accepted: true,
      message: 'Nếu hồ sơ hợp lệ, hướng dẫn tiếp theo sẽ được gửi qua email.',
    };
  }

  async verifyEmail(dto: TokenDto) {
    const token = await this.prisma.oneTimeToken.findUnique({
      where: { tokenHash: this.security.hashToken(dto.token) },
    });
    if (
      !token ||
      token.type !== TokenType.EMAIL_VERIFICATION ||
      token.consumedAt ||
      token.expiresAt <= new Date()
    ) {
      throw new BadRequestException({
        code: 'TOKEN_INVALID',
        message: 'Liên kết xác thực không hợp lệ hoặc đã hết hạn.',
      });
    }
    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.oneTimeToken.updateMany({
        where: { id: token.id, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      if (!consumed.count)
        throw new ConflictException({ code: 'TOKEN_USED', message: 'Liên kết đã được sử dụng.' });
      await transaction.user.update({
        where: { id: token.userId },
        data: { emailVerifiedAt: new Date() },
      });
      await transaction.member.updateMany({
        where: { userId: token.userId, status: MemberStatus.PENDING_EMAIL },
        data: { status: MemberStatus.PENDING_REVIEW },
      });
    });
    return { verified: true };
  }

  async login(dto: LoginDto, response: Response, ip?: string, userAgent?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      include: { roles: { include: { role: true } } },
    });
    if (!user || !user.isActive || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Thông tin đăng nhập không đúng.',
      });
    }
    if (!user.emailVerifiedAt)
      throw new ForbiddenException({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Vui lòng xác thực email trước khi đăng nhập.',
      });
    const administrative = user.roles.some((assignment) => assignment.role.code !== 'MEMBER');
    return this.createSession(
      user.id,
      response,
      administrative ? 12 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000,
      ip,
      userAgent,
    );
  }

  async createSession(
    userId: string,
    response: Response,
    maxAge: number,
    ip?: string,
    userAgent?: string,
  ) {
    const rawToken = this.security.token();
    const csrfToken = this.security.token();
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: this.security.hashToken(rawToken),
        csrfHash: this.security.hashToken(csrfToken),
        expiresAt: new Date(Date.now() + maxAge),
        ip: ip ?? null,
        userAgent: userAgent ?? null,
      },
    });
    const options: CookieOptions = {
      sameSite: 'strict',
      secure: environment.isProduction,
      path: '/',
      maxAge,
    };
    response.cookie('gieo_session', rawToken, { ...options, httpOnly: true });
    response.cookie('gieo_csrf', csrfToken, { ...options, httpOnly: false });
    const context = await this.context.resolve(rawToken);
    if (!context) throw new UnauthorizedException();
    return { user: this.serializeUser(context.user), csrfToken };
  }

  serializeUser(user: AuthUser) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      memberId: user.memberId,
      memberStatus: user.memberStatus,
      permissions: [...user.permissions].sort(),
      roles: user.assignments.map(({ roleCode, scopeType, scopeId }) => ({
        roleCode,
        scopeType,
        scopeId,
      })),
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
    });
    if (user) {
      const rawToken = this.security.token();
      await this.prisma.$transaction([
        this.prisma.oneTimeToken.updateMany({
          where: { userId: user.id, type: TokenType.PASSWORD_RESET, consumedAt: null },
          data: { consumedAt: new Date() },
        }),
        this.prisma.oneTimeToken.create({
          data: {
            userId: user.id,
            type: TokenType.PASSWORD_RESET,
            tokenHash: this.security.hashToken(rawToken),
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        }),
      ]);
      const resetUrl = `${environment.webOrigin}/forgot-password?token=${rawToken}#reset`;
      await this.mailer.queue('reset-password', user.email, { fullName: user.fullName, resetUrl }, [
        'resetUrl',
      ]);
    }
    return {
      accepted: true,
      message: 'Nếu tài khoản tồn tại, hướng dẫn đặt lại mật khẩu sẽ được gửi qua email.',
    };
  }

  async resetPassword(dto: ResetPasswordDto, response: Response) {
    const token = await this.prisma.oneTimeToken.findUnique({
      where: { tokenHash: this.security.hashToken(dto.token) },
    });
    if (
      !token ||
      token.type !== TokenType.PASSWORD_RESET ||
      token.consumedAt ||
      token.expiresAt <= new Date()
    ) {
      throw new BadRequestException({
        code: 'TOKEN_INVALID',
        message: 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.',
      });
    }
    await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.oneTimeToken.updateMany({
        where: { id: token.id, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      if (!consumed.count)
        throw new ConflictException({ code: 'TOKEN_USED', message: 'Liên kết đã được sử dụng.' });
      await transaction.user.update({
        where: { id: token.userId },
        data: {
          passwordHash: await argon2.hash(dto.password, { type: argon2.argon2id }),
          authzVersion: { increment: 1 },
        },
      });
      await transaction.session.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });
    this.clearSession(response);
    return { reset: true };
  }

  clearSession(response: Response) {
    const options: CookieOptions = {
      sameSite: 'strict',
      secure: environment.isProduction,
      path: '/',
    };
    response.clearCookie('gieo_session', { ...options, httpOnly: true });
    response.clearCookie('gieo_csrf', options);
  }

  async logout(sessionId: string, response: Response) {
    await this.prisma.session.update({ where: { id: sessionId }, data: { revokedAt: new Date() } });
    this.clearSession(response);
    return { loggedOut: true };
  }

  async sessions(user: AuthUser, currentSessionId: string) {
    return this.prisma.session
      .findMany({
        where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
        select: {
          id: true,
          ip: true,
          userAgent: true,
          lastSeenAt: true,
          expiresAt: true,
          createdAt: true,
        },
        orderBy: { lastSeenAt: 'desc' },
      })
      .then((sessions) =>
        sessions.map((session) => ({ ...session, current: session.id === currentSessionId })),
      );
  }

  async revokeSession(user: AuthUser, sessionId: string) {
    const result = await this.prisma.session.updateMany({
      where: { id: sessionId, userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (!result.count)
      throw new BadRequestException({
        code: 'SESSION_NOT_FOUND',
        message: 'Phiên không tồn tại hoặc đã thu hồi.',
      });
    return { revoked: true };
  }

  async changePassword(user: AuthUser, sessionId: string, dto: ChangePasswordDto) {
    const record = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!(await argon2.verify(record.passwordHash, dto.currentPassword))) {
      throw new BadRequestException({
        code: 'PASSWORD_INVALID',
        message: 'Mật khẩu hiện tại không đúng.',
      });
    }
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: await argon2.hash(dto.newPassword, { type: argon2.argon2id }),
          authzVersion: { increment: 1 },
        },
      }),
      this.prisma.session.updateMany({
        where: { userId: user.id, id: { not: sessionId }, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { changed: true };
  }
}
