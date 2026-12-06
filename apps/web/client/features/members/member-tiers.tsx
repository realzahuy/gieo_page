import type { CSSProperties } from 'react';
import { cn } from '@gieo/ui';
import type { PublicMember } from '@/client/types/content';
import { MemberCard } from '@/client/components/cards/member-card';
import { ArrowLink } from '@/client/components/ui/button';

export type MemberTier = {
  code: string;
  label: string;
  members: PublicMember[];
  /** All public members of the tier, which can exceed the members shown. */
  total: number;
};

/** Portrait width per tier: the top tier gets the largest portraits, the base the smallest. */
const widths = [
  'w-[min(100%,clamp(13rem,10rem+6vw,17rem))]',
  'w-[calc(50%-0.5rem)] sm:w-[clamp(11rem,9rem+4vw,14rem)]',
  'w-[calc(50%-0.5rem)] sm:w-[clamp(9rem,7.5rem+3vw,11.5rem)]',
];

/**
 * Members as a pyramid: advisory board on top, executive board in the middle, members and
 * volunteers at the base. Each tier is a centred row whose portraits shrink as the tier
 * widens, set apart from the next by space. Portraits link to public profiles.
 */
export function MemberTiers({ tiers }: { tiers: MemberTier[] }) {
  const shown = tiers.filter((tier) => tier.members.length);
  return (
    <div className="grid">
      {shown.map((tier, t) => (
        <section
          key={tier.code}
          aria-labelledby={`tier-${tier.code}`}
          className={cn('grid justify-items-center', t > 0 && 'mt-[clamp(3rem,2.5rem+2vw,4.5rem)]')}
        >
          <h2
            id={`tier-${tier.code}`}
            className="text-h3 mb-[clamp(1.25rem,1rem+1vw,2rem)] text-center"
            data-reveal="fade"
          >
            {tier.label}
          </h2>
          <ul className="flex w-full flex-wrap justify-center gap-x-4 gap-y-8">
            {tier.members.map((member, i) => (
              <li
                key={member.memberCode}
                className={cn(widths[Math.min(t, widths.length - 1)])}
                style={{ '--i': i % 4 } as CSSProperties}
              >
                <MemberCard member={member} />
              </li>
            ))}
          </ul>
          {tier.total > tier.members.length ? (
            <ArrowLink href={`/members?group=${tier.code}`} className="mt-8">
              {`Xem tất cả ${tier.total} người`}
            </ArrowLink>
          ) : null}
        </section>
      ))}
    </div>
  );
}
