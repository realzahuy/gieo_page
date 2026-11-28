import type { Metadata } from 'next';
import { MemberCard } from '@/client/components/cards/member-card';
import { ListingView } from '@/client/features/listing/listing-view';
import { getLayout, getPage, listMembers } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';
import { queryString, type SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('members'), '/members');
}

export default async function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = queryString(await searchParams);
  const [page, data, layout] = await Promise.all([
    getPage('members'),
    listMembers(params),
    getLayout(),
  ]);
  return (
    <ListingView
      page={page}
      basePath="/members"
      layout="people"
      params={params}
      pagination={data.pagination}
      registrationOpen={layout.settings.membership?.registrationOpen === true}
      emptyTitle="Chưa có hồ sơ công khai"
      groups={[
        {
          name: 'group',
          label: 'Nhóm',
          options: data.groups.map((group) => ({ value: group.code, label: group.name })),
        },
      ]}
    >
      {data.items.map((member, index) => (
        <MemberCard key={member.memberCode} member={member} index={index} />
      ))}
    </ListingView>
  );
}
