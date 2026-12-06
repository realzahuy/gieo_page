import Image from 'next/image';
import { shouldUseOriginalImage } from '@/lib/media-url';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import type { PublicMember } from '@/client/types/content';

export function memberInitials(fullName: string) {
  return fullName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(-2)
    .join('')
    .toLocaleUpperCase('vi');
}

export function memberRole(member: PublicMember) {
  return (
    member.groups[0]?.title ?? member.groups[0]?.group.name ?? member.expertise ?? 'Thành viên GIEO'
  );
}

/** Square portrait card; the public bio rises in slowly on hover/focus. */
export function MemberCard({ member, index }: { member: PublicMember; index?: number }) {
  return (
    <Link
      href={`/members/${member.memberCode}`}
      className="group/card grid content-start gap-4 text-inherit"
      data-reveal
      style={index !== undefined ? ({ '--i': index % 4 } as CSSProperties) : undefined}
    >
      <div className="rounded-card bg-brand-800 relative grid aspect-square place-items-center overflow-hidden bg-[radial-gradient(circle_at_30%_20%,rgb(112_183_126/0.45),transparent_60%)]">
        {member.avatarUrl ? (
          <Image
            src={member.avatarUrl}
            alt=""
            fill
            sizes="(min-width: 64rem) 22vw, (min-width: 40rem) 45vw, 90vw"
            className="ease-gentle object-cover grayscale-[0.35] transition-[scale,filter] duration-[1600ms] group-hover/card:scale-[1.04] group-hover/card:grayscale-0"
            unoptimized={shouldUseOriginalImage(member.avatarUrl)}
          />
        ) : (
          <span
            className="text-frost text-[clamp(2.5rem,2rem+3vw,4.5rem)] font-bold"
            aria-hidden="true"
          >
            {memberInitials(member.fullName)}
          </span>
        )}
        {member.publicBio ? (
          <p className="to-brand-900/90 text-small text-frost ease-gentle absolute inset-x-0 bottom-0 translate-y-full bg-linear-to-b from-transparent to-35% p-5 transition-transform duration-700 group-hover/card:translate-y-0 group-focus-visible/card:translate-y-0">
            <span className="line-clamp-4">{member.publicBio}</span>
          </p>
        ) : null}
      </div>
      <div className="grid gap-1">
        <h3 className="text-h4">{member.fullName}</h3>
        <p className="text-small text-brand-800 on-dark:text-gold font-medium">
          {memberRole(member)}
        </p>
        {member.province ? (
          <p className="text-micro text-ink-muted on-dark:text-frost/75">{member.province}</p>
        ) : null}
      </div>
    </Link>
  );
}
