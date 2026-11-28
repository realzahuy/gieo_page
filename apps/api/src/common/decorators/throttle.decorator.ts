import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rateLimit';
export const Throttle = (configuration: { default: { limit: number; ttl: number } }) =>
  SetMetadata(RATE_LIMIT_KEY, configuration.default);
