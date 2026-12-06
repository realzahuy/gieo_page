'use client';

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Search, X, XCircle } from 'lucide-react';
import { cn } from '@gieo/ui';
import { SEARCH_DEBOUNCE_MS } from '@/client/lib/search';

/*
 * Admin primitives in the style of the public Client: canvas background, white tiles with
 * hairline borders, brand green actions, soft 500ms transitions. Copy stays short.
 */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const buttonBase =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 text-small font-semibold whitespace-nowrap transition-[background-color,color,border-color,box-shadow] duration-300 ease-gentle disabled:pointer-events-none disabled:opacity-50';

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'border-transparent bg-brand-600 text-white hover:bg-brand-700',
  secondary: 'border-line bg-surface text-ink hover:border-brand-600 hover:text-brand-800',
  ghost: 'border-transparent bg-transparent text-ink-soft hover:bg-brand-50 hover:text-ink',
  danger: 'border-transparent bg-danger-soft text-danger hover:bg-danger hover:text-white',
};

export function Button({
  variant = 'primary',
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      type={type}
      className={cn(buttonBase, buttonVariants[variant], className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'text-ink-soft hover:bg-brand-50 hover:text-ink grid size-9 shrink-0 place-items-center rounded-full transition-colors duration-300 disabled:pointer-events-none disabled:opacity-40',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Page numbers to show: first, last, current ±1, with `null` marking a gap ("…"). */
function pageItems(page: number, pages: number): Array<number | null> {
  const shown = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 4) [2, 3, 4, 5].forEach((n) => shown.add(n));
  if (page >= pages - 3) [1, 2, 3, 4].forEach((n) => shown.add(pages - n));
  const sorted = [...shown].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const items: Array<number | null> = [];
  sorted.forEach((n, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && n - previous === 2) items.push(n - 1);
    else if (previous !== undefined && n - previous > 2) items.push(null);
    items.push(n);
  });
  return items;
}

const pageButton =
  'grid h-10 min-w-10 place-items-center rounded-lg border px-3 text-small font-semibold tabular-nums transition-colors duration-300 disabled:pointer-events-none disabled:opacity-40';

/** Numbered pagination: ‹ 1 2 3 4 … 20 ›. Hidden when there is a single page. */
export function Pagination({
  page,
  pages,
  onChange,
  disabled = false,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}) {
  if (pages <= 1) return null;
  const idle = 'border-line bg-surface text-ink-soft hover:border-brand-600 hover:text-ink';
  return (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-end gap-2">
      <button
        type="button"
        aria-label="Trang trước"
        className={cn(pageButton, idle, 'px-0')}
        disabled={disabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft size={17} aria-hidden="true" />
      </button>
      {pageItems(page, pages).map((item, index) =>
        item === null ? (
          <span key={`gap-${index}`} className="text-ink-muted px-1" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              pageButton,
              item === page ? 'bg-brand-600 border-transparent text-white' : idle,
            )}
            disabled={disabled && item !== page}
            onClick={() => item !== page && onChange(item)}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Trang sau"
        className={cn(pageButton, idle, 'px-0')}
        disabled={disabled || page >= pages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRight size={17} aria-hidden="true" />
      </button>
    </nav>
  );
}

/**
 * Animates its height when the content grows or shrinks (e.g. a short last page), so the
 * page below eases into place instead of jumping.
 */
export function AnimatedHeight({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>(undefined);
  useEffect(() => {
    const element = inner.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      style={{ height }}
      className="ease-gentle overflow-hidden transition-[height] duration-500 motion-reduce:transition-none"
    >
      <div ref={inner}>{children}</div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'size-4 animate-spin rounded-full border-2 border-current border-r-transparent',
        className,
      )}
      aria-hidden="true"
    />
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        <h1 className="text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] leading-tight font-bold tracking-[-0.02em]">
          {title}
        </h1>
        {description ? <p className="text-small text-ink-muted">{description}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function Panel({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('rounded-tile border-line bg-surface border', className)} {...props} />;
}

const badgeTones = {
  green: 'bg-brand-100 text-brand-800',
  amber: 'bg-gold-soft text-gold-ink',
  red: 'bg-danger-soft text-danger',
  grey: 'bg-canvas text-ink-soft',
};

export function Badge({
  tone = 'grey',
  children,
}: {
  tone?: keyof typeof badgeTones;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'text-micro inline-flex max-w-full min-w-0 items-center rounded-full px-2.5 py-0.5 font-semibold whitespace-nowrap',
        badgeTones[tone],
      )}
    >
      {/* Truncates with "…" when the badge sits in a column narrower than its label. */}
      <span className="truncate">{children}</span>
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Panel className="grid justify-items-center gap-2 px-6 py-14 text-center">
      <p className="font-semibold">{title}</p>
      {children ? <div className="text-small text-ink-muted">{children}</div> : null}
    </Panel>
  );
}

export function Loading({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-2" aria-label="Đang tải" role="status">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-tile bg-line/50 h-14 animate-pulse" />
      ))}
    </div>
  );
}

export function Notice({
  tone = 'error',
  children,
  className,
}: {
  tone?: 'error' | 'success';
  children: ReactNode;
  className?: string | undefined;
}) {
  if (!children) return null;
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'text-small flex items-start gap-2 rounded-lg px-3.5 py-2.5',
        tone === 'error' ? 'bg-danger-soft text-danger' : 'bg-brand-100 text-brand-800',
        className,
      )}
    >
      {tone === 'error' ? (
        <XCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      )}
      <span>{children}</span>
    </p>
  );
}

/** Segmented tabs. Rendered as buttons so each tab is reachable by its name. */
export function Tabs({ tabs }: { tabs: [label: string, content: ReactNode][] }) {
  const [active, setActive] = useState(0);
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="bg-line/60 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1">
        {tabs.map(([label], index) => (
          <button
            key={label}
            type="button"
            onClick={() => setActive(index)}
            aria-pressed={active === index}
            className="text-small text-ink-soft aria-pressed:text-ink aria-pressed:bg-surface rounded-full px-4 py-1.5 font-semibold whitespace-nowrap transition-colors duration-300 aria-pressed:shadow-[var(--shadow-hairline)]"
          >
            {label}
          </button>
        ))}
      </div>
      {tabs[active]?.[1]}
    </div>
  );
}

/** Debounced search field. */
export function SearchBox({
  onSearch,
  placeholder = 'Tìm kiếm',
}: {
  onSearch: (value: string) => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState('');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const change = (next: string) => {
    setValue(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onSearch(next.trim()), SEARCH_DEBOUNCE_MS);
  };
  return (
    <label
      className={cn(
        'border-line focus-within:border-brand-600 bg-surface flex min-h-10 w-full items-center gap-2 rounded-full border px-4 transition-colors duration-300',
        // Same length everywhere in Admin: grows into free space, capped at 42rem.
        'sm:w-auto sm:max-w-2xl sm:min-w-80 sm:flex-1',
      )}
    >
      <Search size={16} className="text-ink-muted shrink-0" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => change(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="text-small placeholder:text-ink-muted min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label="Xóa"
          onClick={() => change('')}
          className="text-ink-muted hover:text-ink"
        >
          <X size={15} aria-hidden="true" />
        </button>
      ) : null}
    </label>
  );
}

/** Side panel for editing one record. Escape or the backdrop closes it. */
export function Drawer({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide = false,
}: {
  title: string;
  subtitle?: string | undefined;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        className="bg-brand-950/30 absolute inset-0 animate-[admin-fade_300ms_ease-out] cursor-default"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'bg-canvas relative flex h-full w-full animate-[admin-slide_400ms_var(--ease-gentle)] flex-col shadow-[var(--shadow-float)]',
          wide ? 'max-w-4xl' : 'max-w-2xl',
        )}
      >
        <header className="border-line bg-surface flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-7">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold">{title}</h2>
            {subtitle ? <p className="text-micro text-ink-muted truncate">{subtitle}</p> : null}
          </div>
          <IconButton label="Đóng" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </header>
        <div className="scrollbar-brand min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {children}
        </div>
        {footer ? (
          <footer className="border-line bg-surface flex flex-wrap items-center justify-end gap-3 border-t px-5 py-3.5 sm:px-7">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}

/* Toasts: `toast('Đã lưu')` from anywhere; <Toaster/> in the shell renders them. */
type ToastItem = { id: number; message: string; tone: 'success' | 'error' };
const TOAST_EVENT = 'gieo-admin-toast';

/**
 * One question for every "leave without saving" case. The browser's own prompt on reload or
 * closing the tab cannot be worded by the page (browsers ignore custom text).
 */
export const DISCARD_CHANGES = 'Bỏ thay đổi chưa lưu?';

export function toast(message: string, tone: ToastItem['tone'] = 'success') {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, tone } }));
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    let id = 0;
    const onToast = (event: Event) => {
      const { message, tone } = (event as CustomEvent<Omit<ToastItem, 'id'>>).detail;
      const item = { id: ++id, message, tone };
      setItems((current) => [...current.slice(-2), item]);
      window.setTimeout(
        () => setItems((current) => current.filter((entry) => entry.id !== item.id)),
        tone === 'error' ? 6000 : 2800,
      );
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[max(1.25rem,env(safe-area-inset-top))] z-[60] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {items.map((item) => (
        <p
          key={item.id}
          className={cn(
            'text-small flex max-w-md animate-[admin-rise_400ms_var(--ease-gentle)] items-center gap-2 rounded-full px-4 py-2.5 font-medium shadow-[var(--shadow-lift)]',
            item.tone === 'error' ? 'bg-danger text-white' : 'bg-brand-950 text-white',
          )}
        >
          {item.tone === 'error' ? (
            <XCircle size={16} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={16} className="text-brand-400" aria-hidden="true" />
          )}
          {item.message}
        </p>
      ))}
    </div>
  );
}

/** Centered confirmation for actions that should not happen by accident. */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  danger = false,
  pending = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  description?: string | undefined;
  confirmLabel: string;
  danger?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancel.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onCancel();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-4">
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={onCancel}
        className="bg-brand-950/40 absolute inset-0 animate-[admin-fade_250ms_ease-out] cursor-default"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="rounded-card border-line bg-surface relative grid w-full max-w-xs animate-[admin-pop_300ms_var(--ease-gentle)] gap-5 border p-6 shadow-[var(--shadow-float)]"
      >
        <div className="grid gap-1.5">
          <h2 id="confirm-title" className="text-lg font-bold">
            {title}
          </h2>
          {description ? <p className="text-small text-ink-muted">{description}</p> : null}
        </div>
        <div className="flex justify-end gap-2">
          <Button ref={cancel} variant="ghost" onClick={onCancel}>
            Hủy
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} loading={pending} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
