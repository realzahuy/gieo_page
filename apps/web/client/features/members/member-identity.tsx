import Image from 'next/image';
import { shouldUseOriginalImage } from '@/lib/media-url';
import type { CSSProperties } from 'react';
import type { MemberDetail } from '@/client/types/content';
import { memberInitials, memberRole } from '@/client/components/cards/member-card';
import { Breadcrumb } from '@/client/components/layout/breadcrumb';
import { Eyebrow } from '@/client/components/ui/eyebrow';
import { formatDate } from '@/lib/format';

/**
 * Profile banner sized to fit one screen: name, role, public bio and facts on the left, a
 * 4:5 portrait on the right whose height follows the viewport, so the whole banner is
 * visible at once without empty bands above or below the text.
 */
export function MemberHero({ member }: { member: MemberDetail }) {
  const facts = [
    ['Chuyên môn', member.expertise],
    ['Địa phương', member.province],
    ['Tham gia', member.joinedAt ? formatDate(member.joinedAt) : null],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <section className="tone-dark text-frost relative isolate overflow-hidden bg-[radial-gradient(circle_at_85%_15%,rgb(112_183_126/0.22),transparent_45%),linear-gradient(160deg,var(--color-brand-800),var(--color-brand-900))] pt-[calc(var(--header-offset)+1rem)] pb-[clamp(2rem,1.5rem+2vw,3rem)]">
      <div className="shell grid gap-[clamp(1.25rem,1rem+1vw,2rem)]">
        <Breadcrumb
          items={[{ label: 'Thành viên', href: '/members' }, { label: member.fullName }]}
        />
        <div className="grid items-center gap-x-[clamp(2rem,1rem+4vw,5rem)] gap-y-8 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="grid justify-items-start gap-4">
            <Eyebrow animate="fade">{member.groups[0]?.group.name ?? 'Thành viên GIEO'}</Eyebrow>
            <h1 className="text-h1" data-animate style={{ '--i': 1 } as CSSProperties}>
              {member.fullName}
            </h1>
            <p
              className="text-lead text-gold-soft font-medium"
              data-animate
              style={{ '--i': 2 } as CSSProperties}
            >
              {memberRole(member)}
            </p>
            {member.publicBio ? (
              <p
                className="text-frost/80 max-w-[56ch]"
                data-animate
                style={{ '--i': 3 } as CSSProperties}
              >
                {member.publicBio}
              </p>
            ) : null}
            {facts.length ? (
              <dl
                className="mt-2 flex w-full flex-wrap gap-x-[clamp(1.5rem,1rem+2vw,3rem)] gap-y-4 border-t border-white/15 pt-5"
                data-animate
                style={{ '--i': 4 } as CSSProperties}
              >
                {facts.map(([label, value]) => (
                  <div key={label} className="grid gap-0.5">
                    <dt className="text-micro text-frost/65">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
          <div
            className="rounded-card bg-brand-800 text-frost relative grid aspect-4/5 h-[clamp(18rem,calc(100svh-var(--header-offset)-9rem),30rem)] max-w-full place-items-center justify-self-center overflow-hidden text-[clamp(3rem,2.5rem+3vw,5rem)] font-bold md:justify-self-end"
            data-animate="fade"
          >
            {member.avatarUrl ? (
              <Image
                src={member.avatarUrl}
                alt={member.fullName}
                fill
                priority
                sizes="(min-width: 48rem) 24rem, 90vw"
                className="object-cover"
                unoptimized={shouldUseOriginalImage(member.avatarUrl)}
              />
            ) : (
              <span aria-hidden="true">{memberInitials(member.fullName)}</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
