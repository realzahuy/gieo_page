import type { PageProps, PublicMember } from '@/client/types/content';
import { MemberCard } from '@/client/components/cards/member-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';

/** People & community: public profiles that members have consented to share. */
export function HomePeople({
  id,
  section,
  items,
}: {
  id: string;
  section: PageProps<'home'>['members'];
  items: PublicMember[];
}) {
  return (
    <Band id={id} labelledBy={`${id}-title`}>
      <div className="shell">
        <SectionHeader
          eyebrow={section.eyebrow}
          title={section.title}
          titleId={`${id}-title`}
          action={section.link ?? null}
          actionAlign="end"
        />
        {items.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-10 lg:[&>:nth-child(even)]:mt-12">
            {items.map((member, i) => (
              <MemberCard key={member.memberCode} member={member} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState title="Chưa có hồ sơ công khai." />
        )}
      </div>
    </Band>
  );
}
