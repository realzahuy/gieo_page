import type { Metadata } from 'next';
import { Section } from '@/client/components/layout/section';
import { MemberHero } from '@/client/features/members/member-identity';
import { getMember } from '@/client/services/public-api';
import { entityMetadata } from '@/client/lib/seo';

type Params = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const member = await getMember((await params).code);
  return entityMetadata({
    title: member.fullName,
    description: member.publicBio ?? `${member.expertise ?? 'Thành viên'} tại cộng đồng GIEO.`,
    path: `/members/${member.memberCode}`,
  });
}

/** Public profile: the banner carries name, role, bio and facts; only a privacy note follows. */
export default async function MemberDetailPage({ params }: Params) {
  const member = await getMember((await params).code);
  return (
    <main id="main-content">
      <MemberHero member={member} />
      <Section spacing="tight">
        <p className="shell text-small text-ink-muted">
          GIEO chỉ công khai thông tin đã được thành viên đồng ý. Email, điện thoại và ngày sinh
          không thuộc hồ sơ công khai.
        </p>
      </Section>
    </main>
  );
}
