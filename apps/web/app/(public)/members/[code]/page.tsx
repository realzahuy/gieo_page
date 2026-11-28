import type { Metadata } from 'next';
import { RichText } from '@/client/components/content/rich-text';
import { PageIntro } from '@/client/components/layout/page-intro';
import { memberRole } from '@/client/components/cards/member-card';
import { DetailHeading, DetailLayout, DetailNote } from '@/client/features/detail/detail-layout';
import { MemberIdentity } from '@/client/features/members/member-identity';
import { getMember } from '@/client/services/public-api';
import { entityMetadata } from '@/client/lib/seo';

type Params = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const member = await getMember((await params).code);
  return entityMetadata({
    title: member.user.fullName,
    description: member.publicBio ?? `${member.expertise ?? 'Thành viên'} tại cộng đồng GIEO.`,
    path: `/members/${member.memberCode}`,
  });
}

export default async function MemberDetailPage({ params }: Params) {
  const member = await getMember((await params).code);
  return (
    <main id="main-content">
      <PageIntro
        eyebrow={member.memberCode}
        title={member.user.fullName}
        lead={memberRole(member)}
        breadcrumb={[{ label: 'Thành viên', href: '/members' }, { label: member.user.fullName }]}
        aside={<MemberIdentity member={member} />}
      />
      <DetailLayout>
        <DetailHeading>Giới thiệu</DetailHeading>
        <RichText
          content={member.publicBio ?? 'Thành viên chưa cập nhật phần giới thiệu công khai.'}
          dropCap={false}
        />
        <DetailNote>
          GIEO chỉ công khai thông tin đã được thành viên đồng ý. Email, điện thoại và ngày sinh
          không thuộc hồ sơ công khai.
        </DetailNote>
      </DetailLayout>
    </main>
  );
}
