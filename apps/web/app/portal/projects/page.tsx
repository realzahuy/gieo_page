import type { Metadata } from 'next';
import { Badge, EmptyState } from '@gieo/ui';
import { ProjectApplicationForm, TaskStatus } from '@/components/portal/portal-forms';
import { MemberGate, PortalHeading } from '@/components/portal/portal-ui';
import { serverApi } from '@/lib/api';
import { statusLabel } from '@/lib/format';
import { portalGet } from '@/lib/portal';

export const metadata: Metadata = {
  title: 'Dự án của tôi',
  robots: { index: false, follow: false },
};

export default async function PortalProjects() {
  const data = await portalGet<any>('/portal/projects');
  if (!data) return <MemberGate />;
  const publicProjects = await serverApi<any>('/public/projects?limit=24');
  const openProjects = publicProjects.items.filter((project: any) => project.registrationOpen);
  return (
    <>
      <PortalHeading
        eyebrow="HOẠT ĐỘNG / DỰ ÁN"
        title="Dự án của tôi"
        description="Theo dõi nguyện vọng, dự án tham gia và nhiệm vụ được phân công."
      />
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-4 text-xl font-semibold">Nguyện vọng của bạn</h2>
            {data.applications.length ? (
              <div className="space-y-3">
                {data.applications.map((item: any) => (
                  <article className="hairline border bg-white p-5" key={item.id}>
                    <div className="flex justify-between gap-4">
                      <h3 className="font-semibold">{item.project.name}</h3>
                      <Badge>{statusLabel(item.status)}</Badge>
                    </div>
                    <p className="text-muted mt-2 text-sm">{item.motivation}</p>
                    {item.reviewNote ? (
                      <p className="mt-2 text-sm">Phản hồi: {item.reviewNote}</p>
                    ) : null}
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState title="Chưa gửi nguyện vọng" />
            )}
          </section>
          <section>
            <h2 className="mb-4 text-xl font-semibold">Nhiệm vụ</h2>
            {data.tasks.length ? (
              <div className="space-y-3">
                {data.tasks.map((task: any) => (
                  <div
                    className="hairline flex flex-wrap items-center justify-between gap-4 border bg-white p-4"
                    key={task.id}
                  >
                    <div>
                      <p className="font-medium">{task.title}</p>
                      <p className="text-muted text-xs">{task.project.name}</p>
                    </div>
                    <TaskStatus task={task} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="Chưa có nhiệm vụ" />
            )}
          </section>
        </div>
        <aside className="hairline h-fit border bg-white p-6">
          <h2 className="mb-4 text-xl font-semibold">Đăng ký dự án</h2>
          <ProjectApplicationForm projects={openProjects} />
        </aside>
      </div>
    </>
  );
}
