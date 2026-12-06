import {
  Body,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { isPageSlug } from '@gieo/database';
import { Throttle } from '../../common/decorators/throttle.decorator.js';
import { ContactDto, EventRegistrationDto } from './dto/public.dto.js';
import { PublicService } from './public.service.js';

@Controller('public')
export class PublicController {
  constructor(private readonly service: PublicService) {}

  @Get('layout') layout() {
    return this.service.layout();
  }
  @Get('sitemap') sitemap() {
    return this.service.sitemap();
  }
  @Get('home') home() {
    return this.service.home();
  }
  @Get('pages/:slug') page(@Param('slug') slug: string) {
    if (!isPageSlug(slug))
      throw new NotFoundException({ code: 'PAGE_NOT_FOUND', message: 'Trang không tồn tại.' });
    return this.service.page(slug);
  }
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({
    name: 'field',
    required: false,
    enum: ['heritage', 'education', 'arts', 'environment', 'community'],
  })
  @ApiQuery({ name: 'status', required: false, enum: ['PLANNED', 'ACTIVE', 'COMPLETED', 'PAUSED'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get('projects')
  projects(@Query() query: Record<string, string>) {
    return this.service.projects(query);
  }
  @Get('projects/:slug') project(@Param('slug') slug: string) {
    return this.service.project(slug);
  }
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get('posts')
  posts(@Query() query: Record<string, string>) {
    return this.service.posts(query);
  }
  @Get('posts/:slug') post(@Param('slug') slug: string) {
    return this.service.post(slug);
  }
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'time', required: false, enum: ['upcoming', 'ongoing', 'past'] })
  @ApiQuery({ name: 'type', required: false, type: String })
  @ApiQuery({ name: 'project', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get('events')
  events(@Query() query: Record<string, string>) {
    return this.service.events(query);
  }
  @Get('events/:slug') event(@Param('slug') slug: string) {
    return this.service.event(slug);
  }
  @ApiQuery({ name: 'group', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @Get('members')
  members(@Query() query: Record<string, string>) {
    return this.service.members(query);
  }
  @Get('members/:code') member(@Param('code') code: string) {
    return this.service.member(code);
  }
  @ApiQuery({ name: 'q', required: true, type: String })
  @Get('search')
  search(@Query('q') query = '') {
    return this.service.search(query);
  }
  @Get('registrations/:id/qr') registrationQr(@Param('id') id: string, @Query('token') token = '') {
    return this.service.registrationQr(id, token);
  }

  @Post('contacts')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  contact(@Body() dto: ContactDto) {
    return this.service.contact(dto);
  }

  @Post('events/:slug/register')
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  registerEvent(@Param('slug') slug: string, @Body() dto: EventRegistrationDto) {
    return this.service.registerEvent(slug, dto);
  }
}
