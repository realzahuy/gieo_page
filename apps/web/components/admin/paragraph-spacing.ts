import { Extension } from '@tiptap/react';

/** Word's line spacing choices. No value keeps the article's default line height. */
export const lineHeights = ['1', '1.15', '1.5', '2', '2.5', '3'] as const;

/** The space Word adds before or after a paragraph. */
export const PARAGRAPH_SPACE = '1em';

type Spacing = {
  lineHeight?: string | null;
  spaceBefore?: string | null;
  spaceAfter?: string | null;
};

declare module '@tiptap/react' {
  interface Commands<ReturnType> {
    paragraphSpacing: {
      /** Sets line height or space before/after on the selected paragraphs and headings. */
      setSpacing: (spacing: Spacing) => ReturnType;
    };
  }
}

const style = (property: string, pattern: RegExp) => ({
  default: null as string | null,
  parseHTML: (element: HTMLElement) => {
    const value = element.style.getPropertyValue(property).replace(/^0px$/u, '0');
    return pattern.test(value) ? value : null;
  },
  renderHTML: (attributes: Record<string, unknown>, key: string) =>
    attributes[key] ? { style: `${property}: ${String(attributes[key])}` } : {},
});

/**
 * Line and paragraph spacing, as in Word's menu: line height, and space before and after each
 * paragraph or heading (`line-height`, `margin-top`, `margin-bottom`).
 */
export const ParagraphSpacing = Extension.create({
  name: 'paragraphSpacing',

  addGlobalAttributes() {
    const lineHeight = style('line-height', /^(1|1\.15|1\.5|2|2\.5|3)$/u);
    const before = style('margin-top', /^(0|1em)$/u);
    const after = style('margin-bottom', /^(0|1em)$/u);
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          lineHeight: { ...lineHeight, renderHTML: (a) => lineHeight.renderHTML(a, 'lineHeight') },
          spaceBefore: { ...before, renderHTML: (a) => before.renderHTML(a, 'spaceBefore') },
          spaceAfter: { ...after, renderHTML: (a) => after.renderHTML(a, 'spaceAfter') },
        },
      },
    ];
  },

  addCommands() {
    return {
      setSpacing:
        (spacing) =>
        ({ commands }) =>
          ['paragraph', 'heading']
            .map((type) => commands.updateAttributes(type, spacing))
            .some(Boolean),
    };
  },
});
