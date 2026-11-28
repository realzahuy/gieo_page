'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Search, X } from 'lucide-react';
import type { CSSProperties, RefObject } from 'react';
import type { NavigationItem } from '@/client/types/content';
import { useModalDialog } from '@/client/hooks/use-modal-dialog';
import { isActivePath } from '@/client/lib/navigation';
import { DrumPattern } from '../media/drum-pattern';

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
  const router = useRouter();
  const dialog = useModalDialog(open, onClose, returnFocus);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get('q') ?? '').trim();
    if (!query) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(query)}`);
  }

  return (
    <dialog
      ref={dialog}
      id={id}
      aria-label={`Menu ${siteName}`}
      className="group/menu text-frost backdrop:bg-brand-900/40 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 opacity-0 transition-[opacity,overlay,display] transition-discrete duration-300 open:opacity-100 starting:open:opacity-0"
    >
      <div className="bg-brand-900 relative flex min-h-full flex-col gap-8 overflow-x-hidden overflow-y-auto bg-[radial-gradient(circle_at_110%_-10%,rgb(112_183_126/0.28),transparent_45%)] px-(--gutter) pt-6 pb-8">
        <DrumPattern className="text-gold/15 pointer-events-none absolute -right-[30%] -bottom-[18%] w-[min(120vw,42rem)]" />
        <div className="relative flex items-center justify-between">
          <span className="text-label text-gold uppercase">{siteName} · 2027</span>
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
                key={item.key}
                style={{ '--i': index } as CSSProperties}
                className="ease-gentle border-b border-white/15 transition-[opacity,translate] delay-[calc(80ms+var(--i)*45ms)] duration-700 group-open/menu:starting:translate-y-5 group-open/menu:starting:opacity-0"
              >
                <Link
                  href={item.href}
                  onClick={onClose}
                  aria-current={isActivePath(pathname, item.href) ? 'page' : undefined}
                  className="group/link grid min-h-15 grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-3"
                >
                  <span className="text-micro text-frost/75 tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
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

        <form
          onSubmit={submit}
          role="search"
          className="focus-within:border-gold relative flex items-center gap-3 rounded-full border border-white/20 bg-white/5 py-1.5 pr-1.5 pl-4"
        >
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            name="q"
            placeholder="Tìm dự án, sự kiện, câu chuyện…"
            aria-label="Tìm kiếm"
            enterKeyHint="search"
            className="text-frost placeholder:text-frost/70 min-h-11 min-w-0 flex-1 bg-transparent outline-none"
          />
          <button
            type="submit"
            className="bg-gold text-brand-900 min-h-11 rounded-full px-5 font-semibold"
          >
            Tìm
          </button>
        </form>

        <div className="text-small text-frost/75 relative mt-auto flex flex-wrap items-center justify-between gap-3">
          <p>Gieo giá trị – Nối di sản – Kiến tạo tương lai.</p>
          <Link
            href="/login"
            onClick={onClose}
            className="text-frost inline-flex min-h-11 items-center font-semibold underline underline-offset-[0.3em]"
          >
            Cổng thành viên
          </Link>
        </div>
      </div>
    </dialog>
  );
}
