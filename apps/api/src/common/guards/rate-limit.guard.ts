import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { RATE_LIMIT_KEY } from '../decorators/throttle.decorator.js';

type Window = { count: number; expiresAt: number };

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly windows = new Map<string, Window>();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const rule = this.reflector.getAllAndOverride<{ limit: number; ttl: number }>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) ?? { limit: 120, ttl: 60_000 };
    const request = context.switchToHttp().getRequest<Request>();
    const now = Date.now();
    this.prune(now);
    const key = `${request.ip}:${request.method}:${request.baseUrl}${request.path}:${rule.limit}`;
    const current = this.windows.get(key);
    if (!current || current.expiresAt <= now) {
      this.windows.set(key, { count: 1, expiresAt: now + rule.ttl });
      return true;
    }
    if (current.count >= rule.limit) {
      throw new HttpException(
        { code: 'RATE_LIMITED', message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    current.count += 1;
    return true;
  }

  private prune(now: number) {
    if (this.windows.size > 10_000) {
      for (const [key, value] of this.windows) if (value.expiresAt <= now) this.windows.delete(key);
      if (this.windows.size > 10_000) this.windows.clear();
    }
  }
}
