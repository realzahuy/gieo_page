import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ScopeType, TokenType } from '@gieo/database';
import argon2 from 'argon2';
import { MailerService } from '../../common/services/mailer.service.js';
import { SecurityService } from '../../common/services/security.service.js';
import type { AuthUser } from '../../common/types/auth.types.js';
import { environment } from '../../config/environment.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateAccountDto } from './dto/operations.dto.js';

/** How long the "set your password" link of a new account stays valid. */
const INVITE_HOURS = 72;

/**
 * Accounts are created by admins only (there is no sign-up). A new account gets a role and an
 * email with a link to set its password; until then nobody can sign in with it.
 */
@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly security: SecurityService,
    private readonly mailer: MailerService,
  ) {}

  async create(user: AuthUser, dto: CreateAccountDto) {
    this.authorize(user);
    const role = await this.prisma.role.findUnique({
      where: { code: dto.roleCode },
      include: { permissions: { include: { permission: true } } },
    });
    if (!role)
      throw new BadRequestException({
        code: 'ACCESS_INPUT_INVALID',
        message: 'Vai trò không tồn tại.',
      });
    if (!role.permissions.every((entry) => user.permissions.has(entry.permission.code)))
      throw new ForbiddenException({
        code: 'PRIVILEGE_ESCALATION',
        message: 'Không thể gán vai trò vượt quyền của chính mình.',
      });
    if (await this.prisma.user.findUnique({ where: { email: dto.email }, select: { id: true } }))
      throw new ConflictException({
        code: 'EMAIL_TAKEN',
        message: 'Email này đã có tài khoản.',
      });

    const account = await this.prisma.user.create({
      data: {
        email: dto.email,
        fullName: dto.fullName,
        // Nobody knows this password: the account is used once its owner sets one.
        passwordHash: await argon2.hash(this.security.token(), { type: argon2.argon2id }),
        // The admin vouches for the address; the password link proves it too.
        emailVerifiedAt: new Date(),
        roles: { create: { roleId: role.id, scopeType: ScopeType.GLOBAL, scopeId: '' } },
      },
      select: { id: true, email: true, fullName: true },
    });
    await this.invite(account);
    return account;
  }

  /** Sends a new "set your password" link; earlier links stop working. */
  async resendInvite(user: AuthUser, id: string) {
    this.authorize(user);
    const account = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, fullName: true },
    });
    if (!account) throw new NotFoundException();
    await this.invite(account);
    return { sent: true };
  }

  /** Locks or unlocks an account; locking signs it out everywhere. */
  async setActive(user: AuthUser, id: string, isActive: boolean) {
    this.authorize(user);
    if (id === user.id && !isActive)
      throw new ForbiddenException({
        code: 'SELF_LOCKOUT_DENIED',
        message: 'Không thể tự khóa tài khoản của mình.',
      });
    const account = await this.prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!account) throw new NotFoundException();
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id }, data: { isActive } }),
      ...(isActive
        ? []
        : [
            this.prisma.session.updateMany({
              where: { userId: id, revokedAt: null },
              data: { revokedAt: new Date() },
            }),
          ]),
    ]);
    return { id, isActive };
  }

  private async invite(account: { id: string; email: string; fullName: string }) {
    const rawToken = this.security.token();
    await this.prisma.$transaction([
      this.prisma.oneTimeToken.updateMany({
        where: { userId: account.id, type: TokenType.PASSWORD_RESET, consumedAt: null },
        data: { consumedAt: new Date() },
      }),
      this.prisma.oneTimeToken.create({
        data: {
          userId: account.id,
          type: TokenType.PASSWORD_RESET,
          tokenHash: this.security.hashToken(rawToken),
          expiresAt: new Date(Date.now() + INVITE_HOURS * 60 * 60 * 1000),
        },
      }),
    ]);
    // The password-reset page sets the first password too.
    const setPasswordUrl = `${environment.webOrigin}/forgot-password?token=${rawToken}#reset`;
    await this.mailer.queue('account-created', account.email, {
      fullName: account.fullName,
      email: account.email,
      setPasswordUrl,
      expiryHours: String(INVITE_HOURS),
    });
  }

  private authorize(user: AuthUser) {
    if (!user.permissions.has('access.manage'))
      throw new ForbiddenException({
        code: 'PERMISSION_DENIED',
        message: 'Bạn không có quyền quản lý tài khoản.',
      });
  }
}
