import { Global, Module } from '@nestjs/common';
import { AuthGuard, OptionalAuthGuard } from './guards/auth.guard.js';
import { PermissionGuard } from './guards/permission.guard.js';
import { RateLimitGuard } from './guards/rate-limit.guard.js';
import { AuthContextService } from './services/auth-context.service.js';
import { MailerService } from './services/mailer.service.js';
import { PolicyService } from './services/policy.service.js';
import { SecurityService } from './services/security.service.js';

const providers = [
  SecurityService,
  AuthContextService,
  PolicyService,
  MailerService,
  AuthGuard,
  OptionalAuthGuard,
  PermissionGuard,
  RateLimitGuard,
];

@Global()
@Module({ providers, exports: providers })
export class CommonModule {}
