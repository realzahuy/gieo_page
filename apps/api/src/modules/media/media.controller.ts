import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { AuthGuard, OptionalAuthGuard } from '../../common/guards/auth.guard.js';
import type { AuthUser } from '../../common/types/auth.types.js';
import { MediaService } from './media.service.js';

const uploadOptions = {
  storage: memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
};

@Controller('media')
export class MediaController {
  constructor(private readonly service: MediaService) {}

  @Post('images')
  @UseGuards(AuthGuard)
  @UseInterceptors(FileInterceptor('file', uploadOptions))
  uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
    @Body('purpose') purpose: unknown,
  ) {
    return this.service.uploadImage(file, user, purpose);
  }

  @Post('images/:id/discard')
  @UseGuards(AuthGuard)
  discard(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body('token') token: unknown,
  ) {
    return this.service.discard(id, user, token);
  }

  @Get('files/:id')
  @UseGuards(OptionalAuthGuard)
  download(@Param('id') id: string, @Res() response: Response, @CurrentUser() user?: AuthUser) {
    return this.service.download(id, response, user);
  }
}
