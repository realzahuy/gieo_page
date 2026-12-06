import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { MediaStorage } from './media-storage';

@Module({
  controllers: [MediaController],
  providers: [MediaService, MediaStorage],
  // Admin releases images that a save removed from a record.
  exports: [MediaService],
})
export class MediaModule {}
