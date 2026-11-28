import Link from 'next/link';
import type { ButtonHTMLAttributes, ComponentProps } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@gieo/ui';

type Variant = 'primary' | 'secondary' | 'light' | 'outline-light' | 'gold';
type Size = 'md' | 'lg';

/*
 * Plain text buttons with softly rounded corners. Hover: a slow (500ms) colour cross-fade
 * with a slight lift — no icons, no directional wipe.
 */
const base =
  'inline-flex items-center justify-center gap-2 rounded-lg border text-center font-semibold leading-tight whitespace-nowrap transition-[background-color,color,border-color,box-shadow,translate] duration-500 ease-gentle hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-55';

const variants: Record<Variant, string> = {
  primary: 'border-transparent bg-brand-600 text-white hover:bg-brand-800 hover:shadow-lift',
  secondary: 'border-brand-600 bg-transparent text-brand-800 hover:bg-brand-600 hover:text-white',
  light: 'border-transparent bg-white text-brand-900 hover:bg-gold-soft hover:shadow-lift',
  gold: 'border-transparent bg-gold text-brand-900 hover:bg-gold-soft hover:shadow-lift',
  'outline-light':
    'border-white/40 bg-transparent text-frost hover:border-white hover:bg-white hover:text-brand-900',
};

const sizes: Record<Size, string> = {
  md: 'min-h-11 px-5 py-2.5 text-small',
  lg: 'min-h-13 px-7 py-3.5 text-base',
};

const buttonClass = (variant: Variant, size: Size, className?: string) =>
  cn(base, variants[variant], sizes[size], className);

/** Navigational call to action rendered as a link. */
export function LinkButton({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/** Action button with built-in pending state. */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant | undefined;
  size?: Size | undefined;
  loading?: boolean | undefined;
}) {
  return (
    <button
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </button>
  );
}

/** Inline text link; the underline fades in slowly on hover. */
export function ArrowLink({
  tone = 'default',
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { tone?: 'default' | 'light' }) {
  return (
    <Link
      className={cn(
        'group/link text-small inline-flex min-h-11 items-center gap-2 font-semibold',
        tone === 'light' ? 'text-frost' : 'text-brand-800',
        className,
      )}
      {...props}
    >
      <span className="ease-gentle underline decoration-transparent decoration-1 underline-offset-[0.3em] transition-[text-decoration-color] duration-500 group-hover/link:decoration-current">
        {children}
      </span>
      <ArrowUpRight
        className="ease-gentle transition-transform duration-500 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
        size={18}
        aria-hidden="true"
      />
    </Link>
  );
}
