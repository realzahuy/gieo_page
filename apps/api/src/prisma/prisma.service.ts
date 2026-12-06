import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { createPrismaAdapter, PrismaClient } from '@gieo/database';
import { environment } from '../config/environment.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ adapter: createPrismaAdapter(environment.databaseUrl), log: ['warn', 'error'] });
  }

  onModuleDestroy() {
    return this.$disconnect();
  }
}
