import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import type { AuthUser } from '../../common/types/auth.types';
import { AdminService } from './admin.service';
import { OperationsService } from './operations.service';
import {
  ApplicationReviewDto,
  AssignRoleDto,
  CertificateIssueDto,
  CheckinDto,
  ContributionReviewDto,
  MemberReviewDto,
  RevokeDto,
} from './dto/operations.dto';

@Controller('admin')
@UseGuards(AuthGuard)
export class AdminController {
  constructor(
    private readonly service: AdminService,
    private readonly operations: OperationsService,
  ) {}

  @Get('dashboard') dashboard(@CurrentUser() user: AuthUser) {
    return this.operations.dashboard(user);
  }
  @Get('members') members(@CurrentUser() user: AuthUser, @Query() query: Record<string, string>) {
    return this.operations.members(user, query);
  }
  @Patch('members/:id/review') reviewMember(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: MemberReviewDto,
  ) {
    return this.operations.reviewMember(id, user, dto);
  }
  @Patch('applications/:id/review') reviewApplication(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ApplicationReviewDto,
  ) {
    return this.operations.reviewApplication(id, user, dto);
  }
  @Post('events/:eventId/checkin') checkin(
    @Param('eventId') eventId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CheckinDto,
  ) {
    return this.operations.checkin(eventId, user, dto);
  }
  @Get('contributions') contributions(@CurrentUser() user: AuthUser) {
    return this.operations.contributions(user);
  }
  @Patch('contributions/:id/review') reviewContribution(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: ContributionReviewDto,
  ) {
    return this.operations.reviewContribution(id, user, dto);
  }
  @Get('certificates') certificates(@CurrentUser() user: AuthUser) {
    return this.operations.certificates(user);
  }
  @Post('certificates/issue') issueCertificate(
    @CurrentUser() user: AuthUser,
    @Body() dto: CertificateIssueDto,
  ) {
    return this.operations.issueCertificate(user, dto);
  }
  @Patch('certificates/:id/revoke') revokeCertificate(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: RevokeDto,
  ) {
    return this.operations.revokeCertificate(id, user, dto.reason);
  }
  @Get('access') access(@CurrentUser() user: AuthUser) {
    return this.operations.access(user);
  }
  @Post('access/assign') assignRole(@CurrentUser() user: AuthUser, @Body() dto: AssignRoleDto) {
    return this.operations.assignRole(user, dto);
  }
  @Delete('access/assignments/:id') revokeRole(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.operations.revokeRole(id, user);
  }
  @Get('audit') audit(@CurrentUser() user: AuthUser) {
    return this.operations.auditLogs(user);
  }
  @Get('email') email(@CurrentUser() user: AuthUser) {
    return this.operations.email(user);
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
  @Patch('pages/:pageId/sections/:sectionId') updateSection(
    @Param('pageId') pageId: string,
    @Param('sectionId') sectionId: string,
    @CurrentUser() user: AuthUser,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.updatePageSection(pageId, sectionId, user, body);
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
  @Patch(':resource/:id') update(
    @Param('resource') resource: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: Record<string, unknown>,
  ) {
    return this.service.update(resource, id, user, body);
  }
}
