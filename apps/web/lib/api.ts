export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Prefer the API service in the current deployment for server-side requests. */
function internalApiOrigin() {
  const binding = process.env.GIEO_API_SERVICE_URL;
  return binding
    ? binding.replace(/\/+$/u, '') + '/api/v1'
    : (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(/\/+$/u, '');
}

/**
 * Browser-facing API base. Vercel Services or the local Next rewrite forwards it to the API
 * on the same public origin, so cookies stay first-party.
 */
export const apiOrigin = '/api/v1';

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = typeof window === 'undefined' ? internalApiOrigin() : apiOrigin;
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type'))
    headers.set('Content-Type', 'application/json');
  if (typeof document !== 'undefined') {
    const csrf = document.cookie
      .split('; ')
      .find((entry) => entry.startsWith('gieo_csrf='))
      ?.split('=')[1];
    if (csrf) headers.set('X-CSRF-Token', decodeURIComponent(csrf));
  }
  const response = await fetch(`${base}${path}`, { ...init, headers, credentials: 'include' });
  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    const detail =
      typeof data === 'object' && data
        ? (data as { code?: string; message?: string | string[] })
        : {};
    throw new ApiError(
      response.status,
      detail.code ?? 'API_ERROR',
      Array.isArray(detail.message)
        ? detail.message.join(', ')
        : (detail.message ?? 'Không thể xử lý yêu cầu.'),
    );
  }
  return data as T;
}

export async function serverApi<T>(path: string, cookieHeader = ''): Promise<T> {
  const response = await fetch(`${internalApiOrigin()}${path}`, {
    cache: 'no-store',
    headers: cookieHeader ? { Cookie: cookieHeader } : {},
  });
  // A crashed or misrouted API answers with an HTML/text page; report its status, not a JSON SyntaxError.
  if (!(response.headers.get('content-type') ?? '').includes('application/json')) {
    const text = await response.text();
    throw new ApiError(
      response.status,
      'API_UNAVAILABLE',
      `API ${path} trả về ${response.status} không phải JSON: ${text.slice(0, 120)}`,
    );
  }
  const data = await response.json();
  if (!response.ok) {
    const detail = data as { code?: string; message?: string };
    throw new ApiError(
      response.status,
      detail.code ?? 'API_ERROR',
      detail.message ?? 'Không thể tải dữ liệu.',
    );
  }
  return data as T;
}
