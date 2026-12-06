'use client';

import { Download } from 'lucide-react';
import { apiOrigin } from '@/lib/api';
import { optionLabel } from './labels';
import { Loading, Notice, Panel } from './ui';
import { useAdminData } from './use-admin-data';

type Count = { _count: number } & Record<string, string | number>;

export function ReportsAdmin() {
  const { data, loading, error } = useAdminData<{
    memberCount: number;
    projectStatuses: Count[];
    eventCount: number;
  }>('/admin/reports');
  if (loading) return <Loading rows={3} />;
  const sum = (rows: Count[]) => rows.reduce((total, row) => total + row._count, 0);
  return (
    <div className="grid gap-4">
      <Notice>{error}</Notice>
      {data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Thành viên', data.memberCount],
              ['Dự án', sum(data.projectStatuses)],
              ['Sự kiện', data.eventCount],
            ].map(([label, value]) => (
              <Panel key={label} className="grid gap-4 p-5">
                <span className="text-small text-ink-soft font-medium">{label}</span>
                <span className="text-[2.25rem] leading-none font-bold tracking-[-0.03em] tabular-nums">
                  {Number(value).toLocaleString('vi-VN')}
                </span>
              </Panel>
            ))}
          </div>
          <Breakdown title="Dự án" rows={data.projectStatuses} field="status" />
          <a
            href={`${apiOrigin}/admin/reports/export/members`}
            className="border-line text-small text-ink hover:border-brand-600 hover:text-brand-800 bg-surface inline-flex min-h-10 w-fit items-center gap-2 rounded-lg border px-4 font-semibold transition-colors duration-300"
          >
            <Download size={16} aria-hidden="true" />
            Xuất thành viên (CSV)
          </a>
        </>
      ) : null}
    </div>
  );
}

function Breakdown({ title, rows, field }: { title: string; rows: Count[]; field: string }) {
  const total = rows.reduce((sum, row) => sum + row._count, 0) || 1;
  return (
    <Panel className="grid content-start gap-3 p-5">
      <h2 className="font-semibold">{title}</h2>
      {rows.length ? (
        <ul className="grid gap-2.5">
          {rows.map((row) => (
            <li key={String(row[field])} className="grid gap-1">
              <span className="text-small flex justify-between gap-3">
                <span className="text-ink-soft">{optionLabel(row[field])}</span>
                <strong className="tabular-nums">{row._count}</strong>
              </span>
              <span className="bg-canvas h-1.5 overflow-hidden rounded-full">
                <span
                  className="bg-brand-400 block h-full rounded-full"
                  style={{ width: `${(row._count / total) * 100}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-small text-ink-muted">Chưa có dữ liệu.</p>
      )}
    </Panel>
  );
}
