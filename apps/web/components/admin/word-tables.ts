import { TableCell, TableHeader } from '@tiptap/extension-table';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
/** Widest a table gets, in px: about the editor's page width. */
const MAX_WIDTH = 720;

type WordCell = { background: string | null; gridStart: number; span: number };
type WordTable = { widths: number[]; rows: WordCell[][] };

const kids = (parent: Element, name: string) =>
  [...parent.children].filter((child) => child.namespaceURI === W && child.localName === name);
const kid = (parent: Element | undefined, name: string) =>
  parent ? kids(parent, name)[0] : undefined;
const val = (element: Element | undefined, name = 'val') =>
  element?.getAttributeNS(W, name) ?? null;

/**
 * The body of a .docx (word/document.xml). mammoth keeps only structure, so table widths and
 * colours, and image sizes, crops and flips are read from it directly.
 */
export async function readDocumentXml(buffer: ArrayBuffer) {
  try {
    const { default: JSZip } = await import('jszip');
    const zip = await JSZip.loadAsync(buffer);
    const xml = await zip.file('word/document.xml')?.async('string');
    return xml ? new DOMParser().parseFromString(xml, 'application/xml') : null;
  } catch {
    return null;
  }
}

/** Column widths and cell shading of every table in a .docx, in document order. */
function readWordTables(doc: Document): WordTable[] {
  return [...doc.getElementsByTagNameNS(W, 'tbl')].map((table) => {
    const grid = kid(table, 'tblGrid');
    const twips = grid ? kids(grid, 'gridCol').map((col) => Number(val(col, 'w')) || 0) : [];
    const total = twips.reduce((sum, width) => sum + width, 0) / 15; // 15 twips = 1 px
    const scale = total > MAX_WIDTH ? MAX_WIDTH / total : 1;
    const widths = twips.map((width) => Math.max(24, Math.round((width / 15) * scale)));

    const rows = kids(table, 'tr').map((row) => {
      let gridStart = Number(val(kid(kid(row, 'trPr'), 'gridBefore'))) || 0;
      const cells: WordCell[] = [];
      for (const cell of kids(row, 'tc')) {
        const properties = kid(cell, 'tcPr');
        const span = Number(val(kid(properties, 'gridSpan'))) || 1;
        const merge = kid(properties, 'vMerge');
        // mammoth drops the cells a vertical merge continues into (they become rowspan).
        if (!merge || val(merge) === 'restart') {
          const fill = val(kid(properties, 'shd'), 'fill');
          cells.push({
            background: fill && /^[0-9a-f]{6}$/iu.test(fill) ? '#' + fill.toLowerCase() : null,
            gridStart,
            span,
          });
        }
        gridStart += span;
      }
      return cells;
    });
    return { widths, rows };
  });
}

/** Copies Word's column widths and cell colours onto the tables in mammoth's HTML. */
export function styleWordTables(html: Document, xml: Document) {
  const tables = [...html.querySelectorAll('table')];
  if (!tables.length) return;
  const word = readWordTables(xml);
  tables.forEach((table, index) => {
    const source = word[index];
    const rows = [...table.querySelectorAll(':scope > * > tr, :scope > tr')];
    // Only when the shapes match, so a mismatch never paints the wrong cells.
    if (!source || source.rows.length !== rows.length) return;
    rows.forEach((row, rowIndex) => {
      const cells = [...row.children].filter((cell) => /^T[DH]$/u.test(cell.tagName));
      const styles = source.rows[rowIndex]!;
      if (cells.length !== styles.length) return;
      cells.forEach((cell, cellIndex) => {
        const style = styles[cellIndex]!;
        const widths = source.widths.slice(style.gridStart, style.gridStart + style.span);
        if (widths.length === style.span) cell.setAttribute('colwidth', widths.join(','));
        // Written as text: the style property would turn the hex into rgb().
        if (style.background) cell.setAttribute('style', 'background-color: ' + style.background);
      });
    });
  });
}

/** `background-color: #rrggbb` on a cell, as written by the editor or the API sanitiser. */
const background = {
  background: {
    default: null as string | null,
    parseHTML: (element: HTMLElement) =>
      /background-color:\s*(#[0-9a-f]{6})/iu.exec(element.getAttribute('style') ?? '')?.[1] ?? null,
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes['background']
        ? { style: `background-color: ${String(attributes['background'])}` }
        : {},
  },
};

/** Table cells that keep a background colour. */
export const ColoredCell = TableCell.extend({
  addAttributes() {
    return { ...this.parent?.(), ...background };
  },
});
export const ColoredHeader = TableHeader.extend({
  addAttributes() {
    return { ...this.parent?.(), ...background };
  },
});
