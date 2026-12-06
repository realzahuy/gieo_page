import type { Metadata } from 'next';
import { MemberCard } from '@/client/components/cards/member-card';
import { ListingView } from '@/client/features/listing/listing-view';
import { MemberTiers, type MemberTier } from '@/client/features/members/member-tiers';
import { getPage, listMembers } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';
import { queryString, type SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('members'), '/members');
}

/** Tiers of the members pyramid, top to bottom, by member group code. */
const tierSeeds = [
  { code: 'ADVISORY', label: 'Hội đồng Cố vấn', limit: 6 },
  { code: 'EXECUTIVE_BOARD', label: 'Ban Điều hành', limit: 12 },
  { code: 'COMMUNITY_MEMBER', label: 'Thành viên & tình nguyện viên', limit: 24 },
];

export default async function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = queryString(await searchParams);
  // Unfiltered first page: the pyramid. Filters and later pages keep the plain grid.
  const pyramid =
    [...params.keys()].every((key) => key === 'page') && (params.get('page') ?? '1') === '1';
  const [page, data, tiers] = await Promise.all([
    getPage('members'),
    listMembers(params),
    pyramid ? loadTiers() : Promise.resolve([]),
  ]);
  const showTiers = tiers.some((tier) => tier.members.length);
  return (
    <ListingView
      page={page}
      basePath="/members"
      layout={showTiers ? 'custom' : 'people'}
      params={params}
      pagination={showTiers ? { ...data.pagination, page: 1, totalPages: 1 } : data.pagination}
      emptyTitle="Chưa có hồ sơ công khai."
      groups={[
        {
          name: 'group',
          label: 'Nhóm',
          options: data.groups.map((group) => ({ value: group.code, label: group.name })),
        },
      ]}
    >
      {showTiers ? (
        <MemberTiers tiers={tiers} />
      ) : (
        data.items.map((member, index) => (
          <MemberCard key={member.memberCode} member={member} index={index} />
        ))
      )}
    </ListingView>
  );
}

async function loadTiers(): Promise<MemberTier[]> {
  return Promise.all(
    tierSeeds.map(async ({ code, label, limit }) => {
      const result = await listMembers(new URLSearchParams({ group: code, limit: String(limit) }));
      return { code, label, members: result.items, total: result.pagination.total };
    }),
  );
}
