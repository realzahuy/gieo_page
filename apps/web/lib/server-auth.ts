import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ApiError, serverApi } from './api';

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  memberId: string | null;
  memberStatus: string | null;
  permissions: string[];
  roles: Array<{ roleCode: string; scopeType: string; scopeId: string }>;
};

export async function currentSession() {
  const store = await cookies();
  const cookieHeader = store
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join('; ');
  if (!cookieHeader) redirect('/login');
  try {
    const result = await serverApi<{ user: SessionUser; csrfToken: string }>(
      '/auth/me',
      cookieHeader,
    );
    return { ...result, cookieHeader };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login');
    throw error;
  }
}

export async function privateApi<T>(path: string) {
  const session = await currentSession();
  return serverApi<T>(path, session.cookieHeader);
}
