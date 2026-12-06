import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { AccountsService } from './accounts.service.js';
import { OperationsService } from './operations.service.js';
import { SiteSettingsService } from './site-settings.service.js';

@Module({
  imports: [MediaModule],
  controllers: [AdminController],
  providers: [AdminService, OperationsService, SiteSettingsService, AccountsService],
})
export class AdminModule {}
