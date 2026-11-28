/** True when `href` is the current page or one of its ancestors (home only matches itself). */
export function isActivePath(pathname: string, href: string) {
  const path = href.split(/[?#]/)[0] || '/';
  if (path === '/') return pathname === '/';
  return pathname === path || pathname.startsWith(`${path}/`);
}
