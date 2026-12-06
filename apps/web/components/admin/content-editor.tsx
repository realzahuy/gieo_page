'use client';

import { lazy, Suspense, useState } from 'react';
import { PenLine } from 'lucide-react';
import { RequiredMark } from '@/client/components/forms/required-mark';
import { Spinner } from './ui';
import { getUrlParam, setUrlParam } from './url-param';

export const EDITOR_PARAM = 'editor';
const EDITOR_VALUE = 'content';

const loadEditor = () => import('./content-editor-dialog');
const EditorDialog = lazy(loadEditor);

/** Starts downloading the editor's code early, e.g. while a reload reopens it. */
export function preloadContentEditor() {
  void loadEditor();
}

/** Older content is plain text: blank lines separate paragraphs. */
export function toHtml(value: string) {
  if (!value.trim() || /^\s*</u.test(value)) return value;
  const escape = (text: string) =>
    text.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;');
  return value
    .split(/\r?\n\s*\r?\n/u)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => '<p>' + escape(part).replace(/\r?\n/gu, '<br>') + '</p>')
    .join('');
}

function isBlank(html: string) {
  return !html.replace(/<[^>]*>/gu, '').trim() && !/<img\b/u.test(html);
}

/** "Nội dung" in the admin form: a preview, and a full editor opened beside the label. */
export function ContentField({
  label,
  required,
  value,
  onChange,
  disabled,
}: {
  label: string;
  required?: boolean | undefined;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean | undefined;
}) {
  // `?editor=content` while the editor is open; a reload opens it again.
  const [restored] = useState(
    () => !disabled && typeof window !== 'undefined' && getUrlParam(EDITOR_PARAM) === EDITOR_VALUE,
  );
  const [open, setOpenState] = useState(restored);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    setUrlParam(EDITOR_PARAM, next ? EDITOR_VALUE : null);
  };
  const html = toHtml(value);

  return (
    <div className="grid content-start gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-micro text-ink-soft font-semibold">
          {label}
          {required ? <RequiredMark /> : null}
        </span>
        {disabled ? null : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="text-micro text-brand-700 hover:text-brand-800 inline-flex items-center gap-1.5 font-semibold"
          >
            <PenLine size={14} aria-hidden="true" />
            Soạn thảo
          </button>
        )}
      </div>
      <div
        onClick={disabled ? undefined : () => setOpen(true)}
        className="border-line bg-surface hover:border-line-strong relative max-h-64 min-h-28 cursor-pointer overflow-hidden rounded-lg border px-3.5 py-2.5"
      >
        {isBlank(html) ? (
          <p className="text-small text-ink-muted">Chưa có nội dung</p>
        ) : (
          <>
            <div
              className="rich-content text-small text-ink pointer-events-none space-y-3"
              dangerouslySetInnerHTML={{ __html: html }}
            />
            <span className="from-surface pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-linear-to-t to-transparent" />
          </>
        )}
      </div>
      {open ? (
        <Suspense
          fallback={
            // Opaque, like the editor itself: the form must not show through while it loads.
            <div className="bg-canvas fixed inset-0 z-60 grid place-items-center">
              <Spinner />
            </div>
          }
        >
          <EditorDialog
            title={label}
            instant={restored}
            value={html}
            original={value}
            onChange={onChange}
            onClose={() => setOpen(false)}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
