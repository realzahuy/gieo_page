import type { CSSProperties, ElementType } from 'react';

/**
 * Splits a heading into masked words that rise into view in sequence. Screen readers
 * receive the original string through `aria-label`; the split spans are hidden from them.
 */
export function TextReveal({
  as: Tag = 'h2',
  text,
  className,
  delay = 0,
  id,
  trigger = 'scroll',
}: {
  as?: ElementType | undefined;
  text: string;
  className?: string | undefined;
  /** Word offset to start the stagger from (lets headings follow other reveals). */
  delay?: number | undefined;
  id?: string | undefined;
  /** `load` animates immediately with CSS (above the fold); `scroll` waits for visibility. */
  trigger?: 'scroll' | 'load' | undefined;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  const motion = trigger === 'load' ? { 'data-animate': 'words' } : { 'data-reveal': 'words' };
  return (
    <Tag className={className} {...motion} aria-label={text} id={id}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`} aria-hidden="true">
          <span className="-my-[0.2em] inline-block overflow-hidden py-[0.2em] align-top">
            <span
              data-word
              className="inline-block"
              style={{ '--w': index + delay } as CSSProperties}
            >
              {word}
            </span>
          </span>
          {index < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}
