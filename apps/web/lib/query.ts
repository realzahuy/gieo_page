export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function queryString(values: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'string' && value) params.set(key, value);
  }
  return params;
}
