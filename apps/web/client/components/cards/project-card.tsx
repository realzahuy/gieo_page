import Link from 'next/link';
import type { CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@gieo/ui';
import { statusLabel } from '@/lib/format';
import type { Project } from '@/client/types/content';
import { fieldFromLabel } from '@/client/content/fields';
import { Picture } from '../media/picture';
import { Tag } from '../ui/tag';

/** Editorial project card. `feature` enlarges the media for gallery lead positions. */
export function ProjectCard({
  project,
  variant = 'default',
  index,
}: {
  project: Project;
  variant?: 'default' | 'feature' | undefined;
  index?: number | undefined;
}) {
  const field = fieldFromLabel(project.field);
  const feature = variant === 'feature';
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group/card grid content-start gap-5 text-inherit"
      data-reveal
      style={index !== undefined ? ({ '--i': index % 4 } as CSSProperties) : undefined}
    >
      <div className="rounded-card relative overflow-hidden">
        <Picture
          src={project.coverImageUrl}
          fallback={field?.image ?? 'bat-trang'}
          alt=""
          zoom
          sizes={
            feature
              ? '(min-width: 64rem) 58vw, 100vw'
              : '(min-width: 64rem) 30vw, (min-width: 40rem) 50vw, 100vw'
          }
          className={cn('aspect-4/3', feature && 'lg:aspect-16/11')}
        />
        <span className="text-brand-900 absolute top-4 left-4 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold tracking-[0.06em]">
          {project.code}
        </span>
        <span
          className="bg-gold text-brand-900 ease-gentle absolute top-4 right-4 grid size-13 place-items-center rounded-full opacity-0 transition-opacity duration-500 group-hover/card:opacity-100 group-focus-visible/card:opacity-100"
          aria-hidden="true"
        >
          <ArrowUpRight size={22} />
        </span>
      </div>
      <div className="grid gap-3">
        <div className="text-micro text-brand-800 flex flex-wrap items-center justify-between gap-2 font-semibold tracking-[0.04em]">
          <span>{project.field ?? 'Dự án GIEO'}</span>
          <Tag tone={project.status === 'ACTIVE' ? 'green' : 'neutral'}>
            {statusLabel(project.status)}
          </Tag>
        </div>
        <h3
          className={cn(
            'group-hover/card:text-brand-600 transition-colors duration-500',
            feature ? 'text-h3' : 'text-h4',
          )}
        >
          {project.name}
        </h3>
        <p className="text-ink-muted line-clamp-3">{project.summary}</p>
      </div>
    </Link>
  );
}
