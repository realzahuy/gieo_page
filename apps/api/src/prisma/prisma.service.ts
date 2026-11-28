import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@gieo/database';
import { environment } from '../config/environment';

@Injectable()
export class PrismaService extends PrismaClient {
  constructor() {
    super({ datasources: { db: { url: environment.databaseUrl } }, log: ['warn', 'error'] });
  }
}
