import type { ReactNode } from 'react';

export function WorkspaceHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <div className="workspace-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {description ? <p className="description">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
export function WorkspaceMetric({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="workspace-metric">
      <span>{label}</span>
      <p>{value}</p>
    </div>
  );
}
