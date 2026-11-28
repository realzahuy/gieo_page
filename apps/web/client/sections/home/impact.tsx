import type { CSSProperties } from 'react';
import type { HomeStats, Section } from '@/client/types/content';
import { Section as Band, SectionHeader } from '@/client/components/layout/section';
import { Eyebrow } from '@/client/components/ui/eyebrow';
import { JourneyTimeline, type JourneyStep } from '../shared/journey-timeline';

const metrics: Array<{ key: keyof HomeStats; label: string }> = [
  { key: 'members', label: 'Thành viên đã duyệt' },
  { key: 'projects', label: 'Dự án công bố' },
  { key: 'completedEvents', label: 'Sự kiện hoàn thành' },
  { key: 'chapters', label: 'Chapter hoạt động' },
  { key: 'approvedHours', label: 'Giờ đóng góp đã xác nhận' },
];

/**
 * Impact + Heritage Journey. Verified figures are shown only once they exist; roadmap
 * targets are presented separately and labelled as goals, never as achievements.
 */
export function HomeImpact({
  section,
  index,
  stats,
  journey,
}: {
  section: Section;
  index: number;
  stats: HomeStats;
  journey: JourneyStep[];
}) {
  const hasFigures = metrics.some(({ key }) => Number(stats[key]) > 0);
  return (
    <Band tone="night" id={section.key} labelledBy={`${section.key}-title`}>
      <div className="shell">
        <SectionHeader
          index={index}
          eyebrow={section.eyebrow}
          title={section.title ?? ''}
          titleId={`${section.key}-title`}
          lead={section.content.note}
          action={
            section.ctaHref && section.ctaLabel
              ? { href: section.ctaHref, label: section.ctaLabel }
              : null
          }
        />

        {hasFigures ? (
          <dl className="border-line on-dark:border-white/15 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] border-t">
            {metrics.map(({ key, label }, i) => (
              <div
                key={key}
                className="border-line on-dark:border-white/15 flex flex-col-reverse justify-end gap-2 border-b py-8 pr-4"
                data-reveal
                style={{ '--i': i } as CSSProperties}
              >
                <dt className="text-small text-ink-muted on-dark:text-frost/75">{label}</dt>
                <dd className="text-brand-800 on-dark:text-gold text-[clamp(2.5rem,1.8rem+2.6vw,4.5rem)] leading-none font-bold tracking-[-0.03em] tabular-nums">
                  {Number(stats[key]).toLocaleString('vi-VN')}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p
            className="rounded-card border-gold bg-brand-50 text-ink-soft on-dark:bg-white/5 on-dark:text-frost/85 max-w-[60ch] border-l-3 px-8 py-6"
            data-reveal
          >
            Chưa có số liệu đã xác nhận để công bố. Các chỉ số sẽ hiển thị tại đây ngay khi có kết
            quả đầu tiên.
          </p>
        )}

        {journey.length ? (
          <div className="mt-[clamp(2rem,1.5rem+2vw,3rem)]">
            <Eyebrow reveal="fade" className="mb-5">
              Lộ trình mục tiêu
            </Eyebrow>
            <JourneyTimeline steps={journey} label="Lộ trình mục tiêu của GIEO" />
          </div>
        ) : null}
      </div>
    </Band>
  );
}
