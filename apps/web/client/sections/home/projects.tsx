import type { Project, Section } from '@/client/types/content';
import { ProjectCard } from '@/client/components/cards/project-card';
import { EmptyState } from '@/client/components/feedback/empty-state';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { LinkButton } from '@/client/components/ui/button';

/** Featured projects as an asymmetric editorial gallery. */
export function HomeProjects({
  section,
  index,
  items,
}: {
  section: Section;
  index: number;
  items: Project[];
}) {
  const [lead, ...rest] = items;
  return (
    <Band tone="paper" id={section.key} labelledBy={`${section.key}-title`}>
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
        {lead ? (
          <div className="grid gap-x-[clamp(1rem,0.6rem+1.4vw,2rem)] gap-y-12 sm:grid-cols-2 lg:grid-cols-12 lg:[&>:not(:first-child)]:col-span-4">
            <div className="sm:col-span-full lg:col-span-8 lg:row-span-2">
              <ProjectCard project={lead} variant="feature" index={0} />
            </div>
            {rest.map((project, i) => (
              <ProjectCard key={project.id} project={project} index={i + 1} />
            ))}
          </div>
        ) : (
          <EmptyState
            image="bat-trang"
            kicker="Đang thẩm định"
            title="Những sáng kiến di sản đang được chuẩn bị công bố"
            description={section.content.emptyMessage}
            action={
              <LinkButton href={section.ctaHref ?? '/projects'} variant="secondary">
                Xem danh mục dự án
              </LinkButton>
            }
          />
        )}
      </div>
    </Band>
  );
}
