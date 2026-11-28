import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { environment } from '../../config/environment';
import { AuthContextService } from '../services/auth-context.service';
import { SecurityService } from '../services/security.service';
import type { AuthenticatedRequest } from '../types/auth.types';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly contextService: AuthContextService,
    private readonly security: SecurityService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = request.cookies as Record<string, string | undefined>;
    const result = await this.contextService.resolve(cookies.gieo_session);
    if (!result)
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.',
      });
    request.user = result.user;
    request.authSession = result.session;
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method))
      this.verifyCsrf(request, result.session.csrfHash);
    return true;
  }

  private verifyCsrf(request: Request, csrfHash: string) {
    if (request.headers.origin !== environment.webOrigin) {
      throw new ForbiddenException({
        code: 'ORIGIN_DENIED',
        message: 'Nguồn request không hợp lệ.',
      });
    }
    const token = request.headers['x-csrf-token'];
    if (
      typeof token !== 'string' ||
      !this.security.equal(this.security.hashToken(token), csrfHash)
    ) {
      throw new ForbiddenException({
        code: 'CSRF_DENIED',
        message: 'Mã bảo vệ request không hợp lệ.',
      });
    }
  }
}

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly contextService: AuthContextService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const cookies = request.cookies as Record<string, string | undefined>;
    const result = await this.contextService.resolve(cookies.gieo_session);
    if (result) {
      request.user = result.user;
      request.authSession = result.session;
    }
    return true;
  }
}
