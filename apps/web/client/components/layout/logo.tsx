import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@gieo/ui';

/**
 * Official GIEO wordmark. Brand rule: always the green artwork; on dark surfaces it sits
 * on a light plate (`plate`) instead of being recoloured.
 */
export function Logo({
  name = 'GIEO',
  plate = false,
  priority = false,
  className,
}: {
  name?: string | undefined;
  plate?: boolean | undefined;
  priority?: boolean | undefined;
  className?: string | undefined;
}) {
  return (
    <Link
      href="/"
      aria-label={`${name} – Trang chủ`}
      className={cn(
        'group/logo inline-flex min-h-11 shrink-0 items-center rounded-lg',
        plate && 'rounded-tile bg-white px-4 py-3',
        className,
      )}
    >
      <Image
        src="/images/gieo-logo.png"
        alt=""
        width={869}
        height={205}
        priority={priority}
        sizes="10rem"
        className="ease-gentle h-auto w-[clamp(5.75rem,5rem+2vw,7.25rem)] transition-transform duration-500 group-hover/logo:scale-[1.03]"
      />
    </Link>
  );
}
