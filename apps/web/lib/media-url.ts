/** Media API URLs may depend on session or publication state, so load them in the browser. */
export function shouldUseOriginalImage(src: string | null | undefined) {
  return Boolean(src && (!src.startsWith('/') || src.startsWith('/api/v1/media/files/')));
}
