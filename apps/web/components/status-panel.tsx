import Link from 'next/link';

export function StatusPanel({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="status-panel">
      <div className="status-emblem" aria-hidden="true">
        <span className="status-emblem-dot" />
      </div>
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="page-title">{title}</h1>
      <p className="page-lead">{description}</p>
      <div className="status-actions">
        {children}
        <Link href="/" className="button-link">
          Về trang chủ
        </Link>
      </div>
    </section>
  );
}
