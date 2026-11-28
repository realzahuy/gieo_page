import { Injectable } from '@nestjs/common';
import { MemberStatus } from '@gieo/database';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../types/auth.types';
import { SecurityService } from './security.service';

@Injectable()
export class AuthContextService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly security: SecurityService,
  ) {}

  async resolve(rawToken: string | undefined) {
    if (!rawToken) return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: this.security.hashToken(rawToken) },
      include: {
        user: {
          include: {
            member: true,
            roles: {
              include: { role: { include: { permissions: { include: { permission: true } } } } },
            },
          },
        },
      },
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive)
      return null;
    if (session.user.member?.status === MemberStatus.SUSPENDED) return null;
    const assignments = session.user.roles
      .filter((assignment) => !assignment.validUntil || assignment.validUntil > new Date())
      .map((assignment) => ({
        roleCode: assignment.role.code,
        scopeType: assignment.scopeType,
        scopeId: assignment.scopeId,
        permissions: assignment.role.permissions.map((entry) => entry.permission.code),
      }));
    const user: AuthUser = {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName,
      memberId: session.user.member?.id ?? null,
      memberStatus: session.user.member?.status ?? null,
      permissions: new Set(assignments.flatMap((assignment) => assignment.permissions)),
      assignments,
    };
    if (Date.now() - session.lastSeenAt.getTime() > 300_000) {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { lastSeenAt: new Date() },
      });
    }
    return { user, session: { id: session.id, csrfHash: session.csrfHash } };
  }
}
