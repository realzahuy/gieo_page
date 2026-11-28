import type { Metadata } from 'next';
import { ProjectCard } from '@/client/components/cards/project-card';
import { fields, projectStatuses } from '@/client/content/fields';
import { ListingView } from '@/client/features/listing/listing-view';
import { getLayout, getPage, listProjects } from '@/client/services/public-api';
import { cmsMetadata } from '@/client/lib/seo';
import { queryString, type SearchParams } from '@/lib/query';

export async function generateMetadata(): Promise<Metadata> {
  return cmsMetadata(await getPage('projects'), '/projects');
}

export default async function ProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = queryString(await searchParams);
  const [page, data, layout] = await Promise.all([
    getPage('projects'),
    listProjects(params),
    getLayout(),
  ]);
  return (
    <ListingView
      page={page}
      basePath="/projects"
      params={params}
      pagination={data.pagination}
      registrationOpen={layout.settings.membership?.registrationOpen === true}
      emptyTitle="Chưa có dự án phù hợp"
      search={{ placeholder: 'Tìm theo tên hoặc mô tả dự án' }}
      groups={[
        {
          name: 'field',
          label: 'Lĩnh vực',
          options: fields.map(({ value, label }) => ({ value, label })),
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
