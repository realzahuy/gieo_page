import { cn } from '@gieo/ui';
import type { HomeStats, PageProps } from '@/client/types/content';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';

const metrics: Array<{ key: keyof HomeStats; label: string }> = [
  { key: 'members', label: 'Thành viên' },
  { key: 'projects', label: 'Dự án công bố' },
  { key: 'completedEvents', label: 'Sự kiện hoàn thành' },
];

/**
 * Impact figures as stat cards: figure, then label. Figures still at zero are
 * shown muted so real results stand out.
 */
export function HomeImpact({
  id,
  section,
  stats,
}: {
  id: string;
  section: PageProps<'home'>['stats'];
  stats: HomeStats;
}) {
  const hasFigures = metrics.some(({ key }) => Number(stats[key]) > 0);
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

        {hasFigures ? (
          <dl
            className="grid gap-[clamp(0.75rem,0.5rem+1vw,1.25rem)] sm:grid-cols-2 lg:grid-cols-3"
            data-reveal
          >
            {metrics.map(({ key, label }) => {
              const value = Number(stats[key]);
              return (
                <div
                  key={key}
                  className="rounded-card border-line grid content-start gap-3 border bg-white p-[clamp(1.25rem,1rem+1vw,1.75rem)]"
                >
                  <dt className="text-small text-ink-muted order-last max-w-[18ch] font-medium">
                    {label}
                  </dt>
                  <dd>
                    <span
                      className={cn(
                        'text-[clamp(2.25rem,1.7rem+1.8vw,3.5rem)] leading-none font-bold tracking-[-0.03em] tabular-nums',
                        value > 0 ? 'text-brand-900' : 'text-brand-900/30',
                      )}
                    >
                      {value.toLocaleString('vi-VN')}
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="text-ink-muted" data-reveal>
            Chưa có số liệu.
          </p>
        )}
      </div>
    </Band>
  );
}
