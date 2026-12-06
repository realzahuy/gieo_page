'use client';

import Link from 'next/link';
import { ArrowUpRight, X } from 'lucide-react';
import type { CSSProperties, RefObject } from 'react';
import type { NavigationItem } from '@/client/types/content';
import { useModalDialog } from '@/client/hooks/use-modal-dialog';
import { isActivePath } from '@/client/lib/navigation';
import { Logo } from './logo';

/** Full-screen navigation for tablet and mobile, built on a native modal dialog. */
export function MobileMenu({
  id,
  open,
  onClose,
  returnFocus,
  items,
  pathname,
  siteName,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
  items: NavigationItem[];
  pathname: string;
  siteName: string;
}) {
  const dialog = useModalDialog(open, onClose, returnFocus);

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-label={`Menu ${siteName}`}
      className="group/menu text-frost backdrop:bg-brand-900/40 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 opacity-0 transition-[opacity,overlay,display] transition-discrete duration-300 open:opacity-100 starting:open:opacity-0"
    >
      <div className="bg-brand-900 relative flex min-h-full flex-col gap-8 overflow-x-hidden overflow-y-auto bg-[radial-gradient(circle_at_110%_-10%,rgb(112_183_126/0.28),transparent_45%)] px-(--gutter) pt-6 pb-8">
        <div className="relative flex items-center justify-between">
          {/* Closes the menu even when the logo points at the current page. */}
          <div onClick={onClose}>
            <Logo name={siteName} tone="dark" className="py-2" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng menu"
            className="text-frost ease-gentle grid size-12 place-items-center rounded-full border border-white/20 transition-transform duration-500 hover:rotate-90"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Điều hướng di động" className="relative">
          <ol>
            {items.map((item, index) => (
              <li
                key={item.href}
                style={{ '--i': index } as CSSProperties}
                className="ease-gentle border-b border-white/15 transition-[opacity,translate] delay-[calc(80ms+var(--i)*45ms)] duration-700 group-open/menu:starting:translate-y-5 group-open/menu:starting:opacity-0"
              >
                <Link
                  href={item.href}
                  onClick={onClose}
                  aria-current={isActivePath(pathname, item.href) ? 'page' : undefined}
                  className="group/link grid min-h-15 grid-cols-[1fr_auto] items-center gap-3 py-3"
                >
                  <span className="ease-gentle group-aria-[current=page]/link:text-gold text-[clamp(1.75rem,1.2rem+3vw,2.75rem)] leading-[1.15] font-semibold tracking-[-0.02em] transition-[translate,color] duration-500 group-hover/link:translate-x-1.5">
                    {item.label}
                  </span>
                  <ArrowUpRight
                    size={22}
                    aria-hidden="true"
                    className="text-gold opacity-0 transition-opacity duration-500 group-hover/link:opacity-100 group-aria-[current=page]/link:opacity-100"
                  />
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </dialog>
  );
}
