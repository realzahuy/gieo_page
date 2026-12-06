import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { AccountsService } from './accounts.service';
import { OperationsService } from './operations.service';
import { SiteSettingsService } from './site-settings.service';

@Module({
  imports: [MediaModule],
  controllers: [AdminController],
  providers: [AdminService, OperationsService, SiteSettingsService, AccountsService],
})
export class AdminModule {}
