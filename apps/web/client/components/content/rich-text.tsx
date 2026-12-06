import { cn } from '@gieo/ui';

/** Content saved by the editor is HTML; older content is plain text. */
export function isHtml(content: string) {
  return /^\s*</u.test(content);
}

/**
 * Renders CMS content. HTML comes from the admin editor and is sanitised by the API on save
 * (an allowlist of formatting tags), so it is rendered as is. Plain text (older content):
 * blank lines separate paragraphs, rendered as text.
 */
export function RichText({
  content,
  dropCap = true,
  className,
}: {
  content: string | null | undefined;
  dropCap?: boolean | undefined;
  className?: string | undefined;
}) {
  const text = content ?? '';
  const classes = cn(
    'rich-content text-ink-soft max-w-[68ch] space-y-[1.4em] text-[clamp(1.0625rem,1rem+0.25vw,1.1875rem)] leading-[1.85]',
    dropCap &&
      '[&>p:first-child]:first-letter:text-brand-600 [&>p:first-child]:first-letter:float-left [&>p:first-child]:first-letter:mt-[0.08em] [&>p:first-child]:first-letter:mr-[0.12em] [&>p:first-child]:first-letter:text-[3.4em] [&>p:first-child]:first-letter:leading-[0.82] [&>p:first-child]:first-letter:font-bold',
    className,
  );

  if (isHtml(text)) {
    if (!text.replace(/<[^>]*>/gu, '').trim() && !/<img\b/u.test(text)) return null;
    return <div className={classes} dangerouslySetInnerHTML={{ __html: text }} />;
  }

  const paragraphs = text
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (!paragraphs.length) return null;
  return (
    <div className={classes}>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}
