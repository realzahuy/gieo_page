import { ApiError } from './api';
import { privateApi } from './server-auth';

export async function portalGet<T>(path: string): Promise<T | null> {
  try {
    return await privateApi<T>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) return null;
    throw error;
  }
}
