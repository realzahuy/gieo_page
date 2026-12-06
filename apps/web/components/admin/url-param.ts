/**
 * Mirrors admin UI state (the record being edited, the open editor) in the address bar, so the
 * URL says what is open and a reload or shared link opens it again. Replaces the entry: closing
 * a form does not need the Back button.
 */
export function setUrlParam(key: string, value: string | null) {
  const params = new URLSearchParams(window.location.search);
  if (value === null) params.delete(key);
  else params.set(key, value);
  const search = params.toString();
  window.history.replaceState(null, '', window.location.pathname + (search ? '?' + search : ''));
  // The cover put up while a reload reopens the content editor (see lib/admin-theme.ts).
  if (!params.has('editor')) delete document.documentElement.dataset['adminRestoring'];
}

export function getUrlParam(key: string) {
  return new URLSearchParams(window.location.search).get(key);
}
