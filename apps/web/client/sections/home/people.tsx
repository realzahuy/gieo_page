import type { PublicMember, Section } from '@/client/types/content';
import { MemberCard } from '@/client/components/cards/member-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { LinkButton } from '@/client/components/ui/button';

/** People & community: public profiles that members have consented to share. */
export function HomePeople({
  section,
  index,
  items,
}: {
  section: Section;
  index: number;
  items: PublicMember[];
}) {
  return (
    <Band tone="white" id={section.key} labelledBy={`${section.key}-title`}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={`${section.key}-title`}
          action={
            section.ctaHref && section.ctaLabel
              ? { href: section.ctaHref, label: section.ctaLabel }
              : null
          }
        />
        {items.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10 lg:[&>:nth-child(even)]:mt-12">
            {items.map((member, i) => (
              <MemberCard key={member.memberCode} member={member} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState
            image="terraces"
            reverse
            kicker="Mạng lưới đang hình thành"
            title="Gương mặt GIEO xuất hiện khi hồ sơ được duyệt và đồng ý công khai"
            description={section.content.emptyMessage}
            action={
              <LinkButton href={section.ctaHref ?? '/members'} variant="secondary">
                Khám phá cộng đồng
              </LinkButton>
            }
          />
        )}
      </div>
    </Band>
  );
}
