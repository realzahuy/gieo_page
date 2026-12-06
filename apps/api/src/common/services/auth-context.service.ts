import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser } from '../types/auth.types.js';
import { SecurityService } from './security.service.js';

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
            roles: {
              include: { role: { include: { permissions: { include: { permission: true } } } } },
            },
          },
        },
      },
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive)
      return null;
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
      permissions: new Set(assignments.flatMap((assignment) => assignment.permissions)),
      assignments,
    };
    return { user, session: { id: session.id, csrfHash: session.csrfHash } };
  }
}
