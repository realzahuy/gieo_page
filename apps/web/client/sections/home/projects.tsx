import type { PageProps, Project } from '@/client/types/content';
import { ProjectCard } from '@/client/components/cards/project-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';

/** Recently updated projects as a grid of vertical cards, three per row on large screens. */
export function HomeProjects({
  id,
  section,
  items,
}: {
  id: string;
  section: PageProps<'home'>['projects'];
  items: Project[];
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
          <div className="grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((project, i) => (
              <ProjectCard key={project.id} project={project} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState title="Chưa có dự án." />
        )}
      </div>
    </Band>
  );
}
