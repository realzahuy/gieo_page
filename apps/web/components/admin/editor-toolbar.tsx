'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Editor } from '@tiptap/react';
import { NodeSelection } from '@tiptap/pm/state';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Baseline,
  BetweenHorizontalEnd,
  BetweenHorizontalStart,
  Check,
  BetweenVerticalEnd,
  Bold,
  ChevronDown,
  Columns3,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Rows3,
  Table2,
  Trash2,
  Underline,
  Undo2,
  UnfoldVertical,
} from 'lucide-react';
import { cn } from '@gieo/ui';
import { lineHeights, PARAGRAPH_SPACE } from './paragraph-spacing';

const textColors = [
  '#111827',
  '#4b5563',
  '#9ca3af',
  '#b91c1c',
  '#c2410c',
  '#a16207',
  '#15803d',
  '#0f766e',
  '#1d4ed8',
  '#6d28d9',
  '#be185d',
  '#ffffff',
];
const cellColors = [
  '#fef08a',
  '#fed7aa',
  '#fecaca',
  '#bbf7d0',
  '#a5f3fc',
  '#bfdbfe',
  '#ddd6fe',
  '#fbcfe8',
  '#e5e7eb',
];

/** The editor's tools, kept short: what articles need. The picture has its own button beside it. */
export function Toolbar({ editor, onImage }: { editor: Editor; onImage: () => void }) {
  const chain = () => editor.chain().focus();
  const block = editor.isActive('heading', { level: 2 })
    ? 'h2'
    : editor.isActive('heading', { level: 3 })
      ? 'h3'
      : editor.isActive('heading', { level: 4 })
        ? 'h4'
        : 'p';
  const color = editor.getAttributes('textStyle')['color'] as string | undefined;
  const inTable = editor.isActive('table');
  const { selection } = editor.state;
  const selectedImage =
    selection instanceof NodeSelection && selection.node.type.name === 'image'
      ? selection.node
      : null;

  function setLink() {
    const current = (editor.getAttributes('link')['href'] as string | undefined) ?? '';
    const href = window.prompt('Đường dẫn liên kết', current || 'https://');
    if (href === null) return;
    if (!href.trim() || href.trim() === 'https://')
      chain().extendMarkRange('link').unsetLink().run();
    else chain().extendMarkRange('link').setLink({ href: href.trim() }).run();
  }

  return (
    <div
      role="toolbar"
      aria-label="Định dạng"
      className="border-line bg-surface flex flex-wrap items-center gap-1 border-b px-3 py-2 sm:px-6"
    >
      <Tool label="Hoàn tác" onClick={() => chain().undo().run()} disabled={!editor.can().undo()}>
        <Undo2 />
      </Tool>
      <Tool label="Làm lại" onClick={() => chain().redo().run()} disabled={!editor.can().redo()}>
        <Redo2 />
      </Tool>
      <Divider />
      <select
        aria-label="Kiểu đoạn"
        value={block}
        onChange={(event) => {
          const next = event.target.value;
          if (next === 'p') chain().setParagraph().run();
          else
            chain()
              .setHeading({ level: Number(next.slice(1)) as 2 | 3 | 4 })
              .run();
        }}
        className="border-line bg-surface text-small text-ink h-9 rounded-md border px-2 outline-none"
      >
        <option value="p">Đoạn văn</option>
        <option value="h2">Tiêu đề 1</option>
        <option value="h3">Tiêu đề 2</option>
        <option value="h4">Tiêu đề 3</option>
      </select>
      <Divider />
      <Tool label="Đậm" active={editor.isActive('bold')} onClick={() => chain().toggleBold().run()}>
        <Bold />
      </Tool>
      <Tool
        label="Nghiêng"
        active={editor.isActive('italic')}
        onClick={() => chain().toggleItalic().run()}
      >
        <Italic />
      </Tool>
      <Tool
        label="Gạch chân"
        active={editor.isActive('underline')}
        onClick={() => chain().toggleUnderline().run()}
      >
        <Underline />
      </Tool>
      <ColorMenu
        label="Màu chữ"
        icon={<Baseline />}
        current={color}
        colors={textColors}
        onPick={(value) => chain().setColor(value).run()}
        onClear={() => chain().unsetColor().run()}
      />
      <Tool label="Liên kết" active={editor.isActive('link')} onClick={setLink}>
        <Link2 />
      </Tool>
      <Divider />
      {(
        [
          ['left', 'Căn trái', AlignLeft],
          ['center', 'Căn giữa', AlignCenter],
          ['right', 'Căn phải', AlignRight],
        ] as const
      ).map(([align, label, Icon]) => (
        <Tool
          key={align}
          label={label}
          active={editor.isActive({ textAlign: align })}
          onClick={() => chain().setTextAlign(align).run()}
        >
          <Icon />
        </Tool>
      ))}
      <SpacingMenu editor={editor} />
      <Divider />
      <Tool
        label="Danh sách"
        active={editor.isActive('bulletList')}
        onClick={() => chain().toggleBulletList().run()}
      >
        <List />
      </Tool>
      <Tool
        label="Danh sách số"
        active={editor.isActive('orderedList')}
        onClick={() => chain().toggleOrderedList().run()}
      >
        <ListOrdered />
      </Tool>
      <Divider />
      <Tool label="Chèn ảnh" onClick={onImage}>
        <ImagePlus />
      </Tool>
      {selectedImage ? (
        <select
          aria-label="Bố trí ảnh"
          value={selectedImage.attrs.wrap ?? ''}
          onChange={(event) =>
            editor
              .chain()
              .updateAttributes('image', { wrap: event.target.value || null })
              .setTextSelection(selection.to)
              .focus()
              .run()
          }
          className="border-line bg-surface text-small text-ink h-9 rounded-md border px-2 outline-none"
        >
          <option value="">Ảnh cùng dòng với chữ</option>
          <option value="left">Chữ bên phải ảnh</option>
          <option value="right">Chữ bên trái ảnh</option>
        </select>
      ) : null}
      <Tool
        label="Chèn bảng"
        active={inTable}
        onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      >
        <Table2 />
      </Tool>

      {inTable ? (
        <Group label="Bảng">
          <Tool label="Thêm hàng" onClick={() => chain().addRowAfter().run()}>
            <BetweenHorizontalEnd />
          </Tool>
          <Tool label="Thêm cột" onClick={() => chain().addColumnAfter().run()}>
            <BetweenVerticalEnd />
          </Tool>
          <Tool label="Xóa hàng" onClick={() => chain().deleteRow().run()}>
            <Rows3 />
          </Tool>
          <Tool label="Xóa cột" onClick={() => chain().deleteColumn().run()}>
            <Columns3 />
          </Tool>
          <ColorMenu
            label="Màu ô"
            icon={<Highlighter />}
            current={editor.getAttributes('tableCell')['background'] as string | undefined}
            colors={cellColors}
            onPick={(value) => chain().setCellAttribute('background', value).run()}
            onClear={() => chain().setCellAttribute('background', null).run()}
          />
          <Tool label="Xóa bảng" onClick={() => chain().deleteTable().run()}>
            <Trash2 />
          </Tool>
        </Group>
      ) : null}
    </div>
  );
}

/** Tools that only apply to the selected table, set apart with a label. */
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-brand-50 ml-1 flex flex-wrap items-center gap-1 rounded-lg px-1.5 py-0.5">
      <span className="text-micro text-brand-800 px-1.5 font-semibold">{label}</span>
      {children}
    </div>
  );
}

/** Word's "Line and Paragraph Spacing" menu, for the paragraphs or headings selected. */
function SpacingMenu({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const attrs = editor.getAttributes(editor.isActive('heading') ? 'heading' : 'paragraph') as {
    lineHeight?: string | null;
    spaceBefore?: string | null;
    spaceAfter?: string | null;
  };
  const apply = (spacing: Parameters<typeof editor.commands.setSpacing>[0]) => {
    editor.chain().focus().setSpacing(spacing).run();
    setOpen(false);
  };
  // Paragraphs start with no space before and the article's space after.
  const hasBefore = Boolean(attrs.spaceBefore && attrs.spaceBefore !== '0');
  const hasAfter = attrs.spaceAfter !== '0';
  const item =
    'text-small text-ink-soft hover:bg-brand-50 hover:text-ink flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left';

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        title="Giãn dòng và đoạn"
        aria-label="Giãn dòng và đoạn"
        aria-expanded={open}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((value) => !value)}
        className="text-ink-soft hover:bg-brand-50 hover:text-ink flex h-9 items-center gap-0.5 rounded-md px-1.5 [&>svg:first-child]:size-4.5"
      >
        <UnfoldVertical />
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {open ? (
        <div
          onMouseDown={(event) => event.preventDefault()}
          className="bg-surface border-line absolute top-full left-0 z-10 mt-1 grid w-60 gap-0.5 rounded-lg border p-1.5 shadow-[var(--shadow-lift)]"
        >
          {lineHeights.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => apply({ lineHeight: attrs.lineHeight === value ? null : value })}
              className={item}
            >
              <Check
                size={15}
                aria-hidden="true"
                className={cn('text-brand-700', attrs.lineHeight !== value && 'invisible')}
              />
              {Number(value).toFixed(value === '1.15' ? 2 : 1)}
            </button>
          ))}
          <span aria-hidden="true" className="bg-line my-1 h-px" />
          <button
            type="button"
            onClick={() => apply({ spaceBefore: hasBefore ? null : PARAGRAPH_SPACE })}
            className={item}
          >
            <BetweenHorizontalStart size={15} aria-hidden="true" />
            {hasBefore ? 'Bỏ khoảng trước đoạn' : 'Thêm khoảng trước đoạn'}
          </button>
          <button
            type="button"
            onClick={() => apply({ spaceAfter: hasAfter ? '0' : null })}
            className={item}
          >
            <BetweenHorizontalEnd size={15} aria-hidden="true" />
            {hasAfter ? 'Bỏ khoảng sau đoạn' : 'Thêm khoảng sau đoạn'}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ColorMenu({
  label,
  icon,
  current,
  colors,
  onPick,
  onClear,
}: {
  label: string;
  icon: ReactNode;
  current: string | undefined;
  colors: string[];
  onPick: (color: string) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        title={label}
        aria-label={label}
        aria-expanded={open}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((value) => !value)}
        className="text-ink-soft hover:bg-brand-50 hover:text-ink flex h-9 items-center gap-0.5 rounded-md px-1.5 [&>svg:first-child]:size-4.5"
      >
        {icon}
        <span
          aria-hidden="true"
          className="border-line size-3 rounded-sm border"
          style={{ background: current ?? 'transparent' }}
        />
        <ChevronDown size={12} aria-hidden="true" />
      </button>
      {open ? (
        <div className="bg-surface border-line absolute top-full left-0 z-10 mt-1 grid w-48 gap-2 rounded-lg border p-2.5 shadow-[var(--shadow-lift)]">
          <div className="grid grid-cols-6 gap-1.5">
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                title={color}
                aria-label={color}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onPick(color);
                  setOpen(false);
                }}
                className={cn(
                  'border-line size-6 rounded-md border',
                  current === color && 'ring-brand-600 ring-2 ring-offset-1',
                )}
                style={{ background: color }}
              />
            ))}
          </div>
          <label className="text-micro text-ink-soft flex items-center justify-between gap-2">
            Màu khác
            <input
              type="color"
              value={current && /^#[0-9a-f]{6}$/iu.test(current) ? current : '#000000'}
              onChange={(event) => onPick(event.target.value)}
              className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onClear();
              setOpen(false);
            }}
            className="text-micro text-ink-soft hover:text-ink rounded-md py-1 text-left font-semibold"
          >
            Bỏ màu
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active ?? undefined}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        'text-ink-soft hover:bg-brand-50 hover:text-ink grid size-9 place-items-center rounded-md disabled:opacity-40 [&>svg]:size-4.5',
        active && 'bg-brand-100 text-brand-800',
      )}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span aria-hidden="true" className="bg-line mx-1 h-6 w-px" />;
}
