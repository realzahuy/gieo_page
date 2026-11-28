import { cn } from '@gieo/ui';

/**
 * Renders CMS plain-text content: blank lines separate paragraphs. Content is rendered as
 * text (never HTML), so editors cannot inject markup into the public site.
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
  const paragraphs = (content ?? '')
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (!paragraphs.length) return null;
  return (
    <div
      className={cn(
        'text-ink-soft max-w-[68ch] space-y-[1.4em] text-[clamp(1.0625rem,1rem+0.25vw,1.1875rem)] leading-[1.85]',
        dropCap &&
          '[&>p:first-child]:first-letter:text-brand-600 [&>p:first-child]:first-letter:float-left [&>p:first-child]:first-letter:mt-[0.08em] [&>p:first-child]:first-letter:mr-[0.12em] [&>p:first-child]:first-letter:text-[3.4em] [&>p:first-child]:first-letter:leading-[0.82] [&>p:first-child]:first-letter:font-bold',
        className,
      )}
    >
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
    </div>
  );
}
