import { Injectable } from '@nestjs/common';
import type { Prisma } from '@gieo/database';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: {
    actorId?: string;
    action: string;
    resource: string;
    resourceId?: string;
    scope?: string;
    before?: Prisma.InputJsonValue;
    after?: Prisma.InputJsonValue;
    ip?: string;
    userAgent?: string;
    requestId?: string;
  }) {
    await this.prisma.auditLog.create({ data: input });
  }
}
