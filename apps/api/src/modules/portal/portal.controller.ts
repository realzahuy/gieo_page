import { Body, Controller, Delete, Get, Param, Patch, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import type { AuthUser } from '../../common/types/auth.types';
import {
  ContributionDto,
  IdeaDto,
  PrivacyRequestDto,
  ProjectApplicationDto,
  TaskStatusDto,
  UpdateProfileDto,
} from './dto/portal.dto';
import { PortalService } from './portal.service';

@Controller('portal')
@UseGuards(AuthGuard)
export class PortalController {
  constructor(private readonly service: PortalService) {}

  @Get('overview') overview(@CurrentUser() user: AuthUser) {
    return this.service.overview(user);
  }
  @Get('profile') profile(@CurrentUser() user: AuthUser) {
    return this.service.profile(user);
  }
  @Patch('profile') updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.service.updateProfile(user, dto);
  }
  @Get('card') card(@CurrentUser() user: AuthUser) {
    return this.service.card(user);
  }
  @Get('card/pdf') async cardPdf(@CurrentUser() user: AuthUser, @Res() response: Response) {
    const pdf = await this.service.cardPdf(user);
    response
      .type('application/pdf')
      .set('Content-Disposition', 'attachment; filename="gieo-member-card.pdf"')
      .send(pdf);
  }
  @Get('projects') projects(@CurrentUser() user: AuthUser) {
    return this.service.projects(user);
  }
  @Post('projects/:id/applications') applyProject(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: ProjectApplicationDto,
  ) {
    return this.service.applyProject(user, id, dto);
  }
  @Patch('tasks/:id') updateTask(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: TaskStatusDto,
  ) {
    return this.service.updateTask(user, id, dto.status);
  }
  @Get('events') events(@CurrentUser() user: AuthUser) {
    return this.service.events(user);
  }
  @Get('events/registrations/:id/qr') eventQr(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.service.eventQr(user, id);
  }
  @Delete('events/registrations/:id') cancelEvent(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.service.cancelEvent(user, id);
  }
  @Get('contributions') contributions(@CurrentUser() user: AuthUser) {
    return this.service.contributions(user);
  }
  @Post('contributions') createContribution(
    @CurrentUser() user: AuthUser,
    @Body() dto: ContributionDto,
  ) {
    return this.service.createContribution(user, dto);
  }
  @Get('certificates') certificates(@CurrentUser() user: AuthUser) {
    return this.service.certificates(user);
  }
  @Get('certificates/:id/pdf') async certificatePdf(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Res() response: Response,
  ) {
    const pdf = await this.service.certificatePdf(user, id);
    response
      .type('application/pdf')
      .set('Content-Disposition', `attachment; filename="gieo-certificate-${id}.pdf"`)
      .send(pdf);
  }
  @Get('library') library(@CurrentUser() user: AuthUser) {
    return this.service.library(user);
  }
  @Get('notifications') notifications(@CurrentUser() user: AuthUser) {
    return this.service.notifications(user);
  }
  @Patch('notifications/:id/read') readNotification(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.service.readNotification(user, id);
  }
  @Get('network') network(@CurrentUser() user: AuthUser) {
    return this.service.network(user);
  }
  @Get('ideas') ideas(@CurrentUser() user: AuthUser) {
    return this.service.ideas(user);
  }
  @Post('ideas') createIdea(@CurrentUser() user: AuthUser, @Body() dto: IdeaDto) {
    return this.service.createIdea(user, dto);
  }
  @Get('privacy-requests') privacyRequests(@CurrentUser() user: AuthUser) {
    return this.service.privacyRequests(user);
  }
  @Post('privacy-requests') createPrivacyRequest(
    @CurrentUser() user: AuthUser,
    @Body() dto: PrivacyRequestDto,
  ) {
    return this.service.createPrivacyRequest(user, dto);
  }
}
