import type { Metadata } from 'next';
import { ProjectCard } from '@/client/components/cards/project-card';
import { projectStatuses } from '@/client/content/fields';
import { ListingView } from '@/client/features/listing/listing-view';
import { getPage, listProjects } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';
import { queryString, type SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('projects'), '/projects');
}

export default async function ProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = queryString(await searchParams);
  const [page, data] = await Promise.all([getPage('projects'), listProjects(params)]);
  if (data.selectedCategoryId) params.set('field', data.selectedCategoryId);
  return (
    <ListingView
      page={page}
      basePath="/projects"
      params={params}
      pagination={data.pagination}
      emptyTitle="Chưa có dự án."
      search={{ placeholder: 'Tìm theo tên hoặc mô tả dự án' }}
      groups={[
        {
          name: 'field',
          label: 'Lĩnh vực',
          options: data.categories.map(({ id, name }) => ({ value: id, label: name })),
        },
        { name: 'status', label: 'Trạng thái', options: [...projectStatuses] },
      ]}
    >
      {data.items.map((project, index) => (
        <ProjectCard key={project.id} project={project} index={index} />
      ))}
    </ListingView>
  );
}
