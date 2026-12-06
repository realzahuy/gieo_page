import sanitizeHtml from 'sanitize-html';

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&nbsp;': ' ',
};

/**
 * Plain text: drop tags but keep characters as typed. sanitize-html escapes `&` to
 * `&amp;` (and again on every save), while React already escapes text on render,
 * so entities are decoded back. Looping heals values that were escaped several times.
 */
export function stripTags(value: string): string {
  let text = sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} });
  for (let previous = ''; previous !== text;) {
    previous = text;
    text = text.replace(/&(?:amp|lt|gt|quot|#39|#x27|nbsp);/g, (entity) => ENTITIES[entity]!);
  }
  return text;
}
