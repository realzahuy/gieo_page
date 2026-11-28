import { Global, Module } from '@nestjs/common';
import { AuthGuard, OptionalAuthGuard } from './guards/auth.guard';
import { PermissionGuard } from './guards/permission.guard';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { AuditService } from './services/audit.service';
import { AuthContextService } from './services/auth-context.service';
import { BusinessCodeService } from './services/business-code.service';
import { MailerService } from './services/mailer.service';
import { PolicyService } from './services/policy.service';
import { SecurityService } from './services/security.service';

const providers = [
  SecurityService,
  AuthContextService,
  PolicyService,
  AuditService,
  BusinessCodeService,
  MailerService,
  AuthGuard,
  OptionalAuthGuard,
  PermissionGuard,
  RateLimitGuard,
];

@Global()
@Module({ providers, exports: providers })
export class CommonModule {}
