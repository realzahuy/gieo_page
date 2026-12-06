'use client';

import { useContext, useEffect, useEffectEvent, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TextAlign } from '@tiptap/extension-text-align';
import { TableKit } from '@tiptap/extension-table';
import { TextStyleKit } from '@tiptap/extension-text-style';
import { Highlight } from '@tiptap/extension-highlight';
import { Subscript } from '@tiptap/extension-subscript';
import { Superscript } from '@tiptap/extension-superscript';
import { FileUp, X } from 'lucide-react';
import { cn } from '@gieo/ui';
import {
  ImageUploadActivity,
  uploadContentImage,
  type UploadedImage,
} from '@/components/image-url-input';
import { ApiError } from '@/lib/api';
import { Toolbar } from './editor-toolbar';
import { EditorImage } from './image-tools';
import { ParagraphSpacing } from './paragraph-spacing';
import { Button, DISCARD_CHANGES, IconButton, Spinner } from './ui';
import { ColoredCell, ColoredHeader, readDocumentXml, styleWordTables } from './word-tables';

const imageTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

/** Word headings map one level down: the page title is the only h1. */
const styleMap = [
  "p[style-name='Title'] => h2:fresh",
  "p[style-name='Heading 1'] => h2:fresh",
  "p[style-name='Heading 2'] => h3:fresh",
  "p[style-name='Heading 3'] => h4:fresh",
  "p[style-name='Heading 4'] => h4:fresh",
];

/**
 * .docx → HTML. Images go to the media library (unsupported ones are dropped); tables keep
 * Word's column widths and cell colours.
 */
async function wordToHtml(file: File, uploaded: (image: UploadedImage) => void) {
  const { default: mammoth } = await import('mammoth/mammoth.browser.js');
  const buffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml(
    { arrayBuffer: buffer },
    {
      styleMap,
      convertImage: mammoth.images.imgElement(async (image) => {
        if (!imageTypes.has(image.contentType)) return { src: '' };
        const bytes = await image.readAsArrayBuffer();
        const extension = image.contentType.split('/')[1];
        const media = await uploadContentImage(
          new Blob([bytes], { type: image.contentType }),
          'word.' + extension,
        );
        uploaded(media);
        return { src: media.url };
      }),
    },
  );
  const doc = new DOMParser().parseFromString(result.value, 'text/html');
  doc.querySelectorAll('img:not([src]), img[src=""]').forEach((img) => img.remove());
  const xml = await readDocumentXml(buffer);
  if (xml) styleWordTables(doc, xml);
  return doc.body.innerHTML;
}

export default function ContentEditorDialog({
  title,
  instant = false,
  value,
  original,
  onChange,
  onClose,
}: {
  title: string;
  /** Reopened from the URL: appear at once, so the form underneath never shows through. */
  instant?: boolean;
  value: string;
  /** The field's value when the editor opened (`value` may be converted from plain text). */
  original: string;
  onChange: (value: string) => void;
  onClose: () => void;
}) {
  const { track, register } = useContext(ImageUploadActivity);
  const uploaded = (image: UploadedImage) => register?.(image);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const imagePicker = useRef<HTMLInputElement>(null);
  const wordPicker = useRef<HTMLInputElement>(null);
  // "Xong" keeps the edits; × and Esc put back what the editor opened with.
  const [opened] = useState(original);
  const edited = useRef(false);
  function discard() {
    if (edited.current) {
      if (!window.confirm(DISCARD_CHANGES)) return;
      onChange(opened);
    }
    onClose();
  }
  const onEscape = useEffectEvent(discard);

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyleKit.configure({ backgroundColor: false, fontFamily: false, lineHeight: false }),
      Highlight.configure({ multicolor: true }),
      Subscript,
      Superscript,
      EditorImage,
      ParagraphSpacing,
      TableKit.configure({ table: { resizable: true }, tableCell: false, tableHeader: false }),
      ColoredCell,
      ColoredHeader,
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          'rich-content text-ink-soft min-h-[60vh] space-y-[1.2em] text-[1.0625rem] leading-[1.8] outline-none',
      },
      // Pasted or dropped picture files (a screenshot, an image copied from a page) are
      // uploaded and inserted; anything else is pasted as usual.
      handlePaste: (_view, event) => insertFiles(event.clipboardData?.files),
      handleDrop: (_view, event) => insertFiles((event as DragEvent).dataTransfer?.files),
    },
    onUpdate: ({ editor }) => {
      edited.current = true;
      onChange(editor.isEmpty ? '' : editor.getHTML());
    },
  });

  // Reopened by a reload: the editor is up, so take down the cover hiding the page (see
  // lib/admin-theme.ts). It must go now: the editor sits inside the form drawer's stacking
  // context, below the cover, so it would stay hidden until the cover's timeout.
  useEffect(() => {
    delete document.documentElement.dataset['adminRestoring'];
  }, []);

  // Escape acts on the editor only, not the form drawer underneath (capture runs first).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onEscape();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);

  async function run(label: string, task: () => Promise<void>) {
    setBusy(label);
    setError('');
    track(1);
    try {
      await task();
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : 'Không xử lý được tệp. Vui lòng thử lại.',
      );
    } finally {
      track(-1);
      setBusy('');
    }
  }

  const insertImage = (file: File) =>
    run('Đang tải ảnh…', async () => {
      const image = await uploadContentImage(file, file.name);
      uploaded(image);
      placeImage(image.url);
    });

  function placeImage(src: string) {
    editor?.chain().focus().setImage({ src, alt: '' }).run();
  }

  /** Uploads the picture files among `files`; true when there were any (the paste is handled). */
  function insertFiles(files: FileList | undefined) {
    const images = [...(files ?? [])].filter((file) => imageTypes.has(file.type));
    if (!images.length) return false;
    void run('Đang tải ảnh…', async () => {
      for (const file of images) {
        const image = await uploadContentImage(file, file.name || 'paste.png');
        uploaded(image);
        placeImage(image.url);
      }
    });
    return true;
  }

  const importWord = (file: File) =>
    run('Đang chuyển file Word…', async () => {
      const html = await wordToHtml(file, uploaded);
      editor?.chain().focus().insertContent(html).run();
    });

  // Rendered at the admin root, outside the form drawer: inside it, the drawer's slide-in
  // (a transform) would hold this full-screen view to the drawer, showing the page beside it.
  // The admin root keeps the admin theme's colours.
  const root = document.querySelector('.admin') ?? document.body;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={cn(
        'bg-canvas fixed inset-0 z-60 flex flex-col',
        !instant && 'animate-[admin-fade_200ms_ease-out]',
      )}
    >
      <header className="border-line bg-surface flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
        <h2 className="truncate text-lg font-bold">{title}</h2>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            disabled={Boolean(busy)}
            onClick={() => wordPicker.current?.click()}
          >
            <FileUp size={16} aria-hidden="true" />
            <span className="max-sm:sr-only">Nhập Word</span>
          </Button>
          <Button onClick={onClose} disabled={Boolean(busy)}>
            Xong
          </Button>
          <IconButton label="Bỏ thay đổi và đóng" onClick={discard}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      {editor ? <Toolbar editor={editor} onImage={() => imagePicker.current?.click()} /> : null}

      {busy || error ? (
        <p
          role={error ? 'alert' : 'status'}
          className={cn(
            'text-small flex items-center justify-center gap-2 px-4 py-2',
            error ? 'bg-danger-soft text-danger' : 'bg-brand-50 text-brand-800',
          )}
        >
          {busy ? <Spinner /> : null}
          {busy || error}
        </p>
      ) : null}

      <div className="scrollbar-brand min-h-0 flex-1 overflow-y-auto px-3 py-6 sm:px-6 sm:py-10">
        <div className="border-line bg-surface relative mx-auto max-w-[52rem] rounded-xl border px-5 py-8 shadow-[var(--shadow-hairline)] sm:px-14 sm:py-14">
          {editor ? <EditorContent editor={editor} /> : <Spinner />}
        </div>
      </div>

      <input
        ref={imagePicker}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void insertImage(file);
        }}
      />
      <input
        ref={wordPicker}
        type="file"
        hidden
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) void importWord(file);
        }}
      />
    </div>,
    root,
  );
}
