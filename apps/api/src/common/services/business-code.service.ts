import { Injectable } from '@nestjs/common';
import type { Prisma } from '@gieo/database';

@Injectable()
export class BusinessCodeService {
  async next(transaction: Prisma.TransactionClient, kind: 'member' | 'certificate' | 'contact') {
    const year = new Date().getUTCFullYear();
    const key = `${kind}-${year}`;
    const rows = await transaction.$queryRaw<Array<{ value: bigint }>>`
      INSERT INTO "BusinessCounter" ("key", "value", "updatedAt")
      VALUES (${key}, 1, NOW())
      ON CONFLICT ("key") DO UPDATE SET "value" = "BusinessCounter"."value" + 1, "updatedAt" = NOW()
      RETURNING "value"
    `;
    const value = Number(rows[0]?.value ?? 0);
    const serial = value.toString().padStart(6, '0');
    if (kind === 'member') return `GIEO-${year}-${serial}`;
    if (kind === 'certificate') return `GIEO-CERT-${year}-${serial}`;
    return `GIEO-CONTACT-${year}-${serial}`;
  }
}
