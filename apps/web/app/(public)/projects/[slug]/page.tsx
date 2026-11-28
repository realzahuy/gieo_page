import type { Metadata } from 'next';
import { EventCard } from '@/client/components/cards/event-card';
import { PostCard } from '@/client/components/cards/post-card';
import { RichText } from '@/client/components/content/rich-text';
import { CardGrid } from '@/client/components/layout/card-grid';
import { PageIntro } from '@/client/components/layout/page-intro';
import { Picture } from '@/client/components/media/picture';
import { Section, SectionHeader } from '@/client/components/layout/section';
import { LinkButton } from '@/client/components/ui/button';
import { Tag } from '@/client/components/ui/tag';
import { fieldFromLabel } from '@/client/content/fields';
import {
  DetailHeading,
  DetailLayout,
  FactList,
  InfoPanel,
  PanelActions,
} from '@/client/features/detail/detail-layout';
import { Milestones } from '@/client/features/projects/milestones';
import { getProject } from '@/client/services/public-api';
import { entityMetadata } from '@/client/lib/seo';
import { formatDate, statusLabel } from '@/lib/format';

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const project = await getProject((await params).slug);
  return entityMetadata({
    title: project.seoTitle ?? project.name,
    description: project.seoDescription ?? project.summary,
    path: `/projects/${project.slug}`,
    image: project.coverImageUrl,
  });
}

export default async function ProjectDetailPage({ params }: Params) {
  const project = await getProject((await params).slug);
  const field = fieldFromLabel(project.field);
  const period =
    project.startsAt || project.endsAt
      ? `${formatDate(project.startsAt)} – ${formatDate(project.endsAt)}`
      : 'Chưa công bố';
  const related = [
    ...project.events.map((event) => ({ kind: 'event' as const, event })),
    ...project.posts.map(({ post }) => ({ kind: 'post' as const, post })),
  ];

  return (
    <main id="main-content">
      <PageIntro
        eyebrow={project.code}
        title={project.name}
        lead={project.summary}
        breadcrumb={[{ label: 'Dự án', href: '/projects' }, { label: project.name }]}
        meta={
          <>
            {project.field ? <Tag tone="light">{project.field}</Tag> : null}
            <Tag tone="outline">{statusLabel(project.status)}</Tag>
            {project.registrationOpen ? <Tag tone="gold">Đang mở đăng ký</Tag> : null}
          </>
        }
      />

      <DetailLayout
        aside={
          <InfoPanel title="Thông tin dự án">
            <FactList
              items={[
                ['Mã dự án', project.code],
                ['Lĩnh vực', project.field ?? 'Chưa phân loại'],
                ['Vai trò của GIEO', project.roleOfGieo ?? 'Chờ xác nhận'],
                ['Thời gian', period],
                ['Trạng thái', statusLabel(project.status)],
              ]}
            />
            <PanelActions>
              {project.registrationOpen ? (
                <LinkButton href="/portal/projects">Đăng ký tham gia</LinkButton>
              ) : null}
              <LinkButton
                href={`/contact?need=project&project=${encodeURIComponent(project.slug)}`}
                variant={project.registrationOpen ? 'secondary' : 'primary'}
              >
                Liên hệ hợp tác
              </LinkButton>
            </PanelActions>
          </InfoPanel>
        }
      >
        <Picture
          src={project.coverImageUrl}
          fallback={field?.image ?? 'bat-trang'}
          alt={project.coverImageUrl ? project.name : undefined}
          priority
          sizes="(min-width: 64rem) 60vw, 100vw"
          className="rounded-card aspect-16/9"
        />
        <DetailHeading>Tổng quan</DetailHeading>
        <RichText content={project.content} />
        <DetailHeading>Mục tiêu và tiến độ được xác nhận</DetailHeading>
        <Milestones items={project.milestones} />
      </DetailLayout>

      {related.length ? (
        <Section tone="paper">
          <div className="shell">
            <SectionHeader eyebrow="Liên quan" title="Hoạt động của dự án" />
            <CardGrid min="lg">
              {related.map((item, index) =>
                item.kind === 'event' ? (
                  <EventCard key={item.event.id} event={item.event} index={index} />
                ) : (
                  <PostCard key={item.post.id} post={item.post} index={index} />
                ),
              )}
            </CardGrid>
          </div>
        </Section>
      ) : null}
    </main>
  );
}
