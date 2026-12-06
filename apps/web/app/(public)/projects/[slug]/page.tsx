import type { Metadata } from 'next';
import { EventCard } from '@/client/components/cards/event-card';
import { CardGrid } from '@/client/components/layout/card-grid';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Section, SectionHeader } from '@/client/components/layout/section';
import { Tag } from '@/client/components/ui/tag';
import { Article } from '@/client/features/news/article';
import { getProject } from '@/client/services/public-api';
import { entityMetadata } from '@/client/lib/seo';
import { formatDate, statusLabel } from '@/lib/format';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const project = await getProject((await params).slug);
  return entityMetadata({
    title: project.name,
    description: project.summary,
    path: `/projects/${project.slug}`,
    image: project.coverImageUrl,
    type: 'article',
  });
}

/** A project reads like a news article: intro, cover, free-form content, then its events. */
export default async function ProjectDetailPage({ params }: Params) {
  const project = await getProject((await params).slug);
  const path = `/projects/${project.slug}`;
  const period =
    project.startsAt || project.endsAt
      ? `${formatDate(project.startsAt)} – ${formatDate(project.endsAt)}`
      : null;

  return (
    <main id="main-content">
      <PageIntro
        eyebrow={project.field ?? 'Dự án GIEO'}
        title={project.name}
        lead={project.summary}
        breadcrumb={[{ label: 'Dự án', href: '/projects' }, { label: project.name }]}
        meta={
          <>
            <Tag tone="light">{statusLabel(project.status)}</Tag>
            {period ? <Tag tone="outline">{period}</Tag> : null}
          </>
        }
      />

      <Article post={{ ...project, title: project.name }} path={path} />

      {project.events.length ? (
        <Section>
          <div className="shell">
            <SectionHeader eyebrow="Liên quan" title="Sự kiện của dự án" />
            <CardGrid min="lg">
              {project.events.map((event, index) => (
                <EventCard key={event.id} event={event} index={index} />
              ))}
            </CardGrid>
          </div>
        </Section>
      ) : null}
    </main>
  );
}
