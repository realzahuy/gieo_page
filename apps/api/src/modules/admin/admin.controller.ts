import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { AuthGuard } from '../../common/guards/auth.guard.js';
import type { AuthUser } from '../../common/types/auth.types.js';
import { AdminService } from './admin.service.js';
import { OperationsService } from './operations.service.js';
import { SiteSettingsService } from './site-settings.service.js';
import {
  AccountStatusDto,
  AssignRoleDto,
  CheckinDto,
  CreateAccountDto,
} from './dto/operations.dto.js';
import { AccountsService } from './accounts.service.js';

@Controller('admin')
@UseGuards(AuthGuard)
export class AdminController {
  constructor(
    private readonly service: AdminService,
    private readonly operations: OperationsService,
    private readonly site: SiteSettingsService,
    private readonly accounts: AccountsService,
  ) {}

  @Get('site-settings') siteSettings(@CurrentUser() user: AuthUser) {
    return this.site.get(user);
  }
  @Patch('site-settings') updateSiteSettings(
    @CurrentUser() user: AuthUser,
    @Body() body: Record<string, unknown>,
  ) {
    return this.site.update(user, body);
  }

  @Get('dashboard') dashboard(@CurrentUser() user: AuthUser) {
    return this.operations.dashboard(user);
  }
  @Get('events/:eventId/registrations') registrations(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Query() query: Record<string, string>,
  ) {
    return this.operations.registrations(eventId, user, query);
  }
  @Post('events/:eventId/checkin') checkin(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CheckinDto,
  ) {
    return this.operations.checkin(eventId, user, dto);
  }
  @Get('access/users') accessUsers(
    @CurrentUser() user: AuthUser,
    @Query() query: Record<string, string>,
  ) {
    return this.operations.accessUsers(user, query);
  }
  @Get('access/roles') accessRoles(
    @CurrentUser() user: AuthUser,
    @Query() query: Record<string, string>,
  ) {
    return this.operations.accessRoles(user, query);
  }
  @Post('access/assign') assignRole(@CurrentUser() user: AuthUser, @Body() dto: AssignRoleDto) {
    return this.operations.assignRole(user, dto);
  }
  @Post('access/users') createAccount(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateAccountDto,
  ) {
    return this.accounts.create(user, dto);
  }
  @Post('access/users/:id/invite') resendInvite(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.accounts.resendInvite(user, id);
  }
  @Patch('access/users/:id/status') setAccountStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: AccountStatusDto,
  ) {
    return this.accounts.setActive(user, id, dto.isActive);
  }
  @Delete('access/assignments/:id') revokeRole(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.operations.revokeRole(id, user);
  }
  @Get('reports') reports(@CurrentUser() user: AuthUser) {
    return this.operations.reports(user);
  }
  @Get('reports/export/members') async exportMembers(
    @CurrentUser() user: AuthUser,
    @Res() response: Response,
  ) {
    const csv = await this.operations.exportMembers(user);
    response
      .type('text/csv; charset=utf-8')
      .set('Content-Disposition', 'attachment; filename="gieo-members.csv"')
      .send(csv);
  }
  @Get('pages/:slug/contract') pageContract(
    @Param('slug') slug: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.pageContract(slug, user);
  }
  @Get('schema/:resource') schema(
    @Param('resource') resource: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.schema(resource, user);
  }
  @Get(':resource') list(
    @Param('resource') resource: string,
    @CurrentUser() user: AuthUser,
    @Query() query: Record<string, string>,
  ) {
    return this.service.list(resource, user, query);
  }
  @Post(':resource') create(
    @Param('resource') resource: string,
    @CurrentUser() user: AuthUser,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.create(resource, user, body);
  }
  @Get(':resource/:id') get(
    @Param('resource') resource: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.get(resource, id, user);
  }
  @Delete(':resource/:id') delete(
    @Param('resource') resource: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.delete(resource, id, user);
  }
  @Patch(':resource/:id') update(
    @Param('resource') resource: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.update(resource, id, user, body);
  }
}
