'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@gieo/ui';
import type { NavigationItem } from '@/client/types/content';
import { HeaderSearch } from '@/client/features/search/header-search';
import { isActivePath } from '@/client/lib/navigation';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';

const fade = 'transition-opacity duration-500 ease-gentle';
const faded = 'pointer-events-none opacity-0';

/**
 * Floating white "island" header. It condenses after the first scroll, hides while reading
 * downwards and returns as soon as the visitor scrolls up or tabs into it. Search expands
 * inline from the search button while the navigation fades back.
 */
export function SiteHeader({ items, siteName }: { items: NavigationItem[]; siteName: string }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [condensed, setCondensed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      const y = window.scrollY;
      setCondensed(y > 24);
      if (Math.abs(y - last) > 6) setHidden(y > last && y > 320);
      last = y;
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <>
      <header
        className={cn(
          'ease-gentle pointer-events-none fixed inset-x-0 top-3 z-50 transition-transform duration-700',
          hidden && !searchOpen && '[&:not(:focus-within)]:-translate-y-[calc(100%+1rem)]',
        )}
        data-site-header
      >
        <div
          className={cn(
            'ease-gentle pointer-events-auto relative mx-auto flex w-[min(100%-var(--gutter)*2+1rem,81rem)] items-center gap-4 rounded-full border border-white bg-white py-2 pr-2 pl-6 transition-[min-height,box-shadow] duration-500',
            condensed
              ? 'shadow-lift min-h-[calc(var(--header-h)-0.5rem)]'
              : 'shadow-hairline min-h-(--header-h)',
          )}
        >
          <Logo name={siteName} priority className="mr-auto xl:mr-0" />

          <nav
            className={cn('hidden xl:mx-auto xl:block', fade, searchOpen && faded)}
            aria-label="Điều hướng chính"
            aria-hidden={searchOpen || undefined}
          >
            <ul className="flex items-center gap-1">
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    tabIndex={searchOpen ? -1 : undefined}
                    aria-current={isActivePath(pathname, item.href) ? 'page' : undefined}
                    className="group/nav text-ink-soft hover:text-ink aria-[current=page]:text-brand-800 relative inline-flex min-h-11 items-center px-3.5 text-[1rem] font-medium whitespace-nowrap transition-colors duration-300 aria-[current=page]:font-semibold"
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className="bg-brand-600 ease-gentle absolute inset-x-3.5 bottom-2 h-0.5 origin-center scale-x-0 rounded-full opacity-0 transition-[scale,opacity] duration-500 group-hover/nav:scale-x-100 group-hover/nav:opacity-40 group-aria-[current=page]/nav:scale-x-100 group-aria-[current=page]/nav:opacity-100"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div
            className={cn(
              'flex items-center gap-2',
              fade,
              searchOpen && 'sm:pointer-events-none sm:opacity-0',
            )}
          >
            <button
              ref={searchButton}
              type="button"
              onClick={() => setSearchOpen((value) => !value)}
              aria-expanded={searchOpen}
              aria-label="Tìm kiếm"
              className="border-line text-small text-ink hover:border-line-strong hover:bg-brand-50 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border bg-white px-3.5 font-medium transition-colors duration-300"
            >
              <Search size={18} aria-hidden="true" />
              <span className="hidden min-[87.5rem]:inline" aria-hidden="true">
                Tìm kiếm
              </span>
            </button>
            <button
              ref={menuButton}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label="Mở menu"
              className="bg-brand-900 text-small hover:bg-brand-600 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3.5 font-medium text-white transition-colors duration-300 xl:hidden"
            >
              <Menu size={20} aria-hidden="true" />
              <span className="hidden min-[30rem]:inline" aria-hidden="true">
                Menu
              </span>
            </button>
          </div>

          <HeaderSearch open={searchOpen} onClose={closeSearch} returnFocus={searchButton} />
        </div>
      </header>

      <MobileMenu
        id="mobile-menu"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        returnFocus={menuButton}
        items={items}
        pathname={pathname}
        siteName={siteName}
      />
    </>
  );
}
