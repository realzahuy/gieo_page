'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ImageIcon, LoaderCircle, Upload } from 'lucide-react';
import { cn } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';

export type UploadedImage = { id: string; url: string; discardToken: string };

export const ImageUploadActivity = createContext<{
  track: (delta: number) => void;
  /** Remembers an upload so it can be deleted if it is never saved. */
  register?: ((image: UploadedImage) => void) | undefined;
  locked: boolean;
}>({
  track: () => {},
  locked: false,
});

/** Uploads an image for content; it stays only if the form that uploaded it is saved. */
export async function uploadContentImage(file: Blob, name: string, signal?: AbortSignal) {
  const body = new FormData();
  body.set('purpose', 'content');
  body.set('file', file, name);
  return api<UploadedImage>('/media/images', { method: 'POST', body, signal: signal ?? null });
}

/**
 * Upload state for one form. Images uploaded while it is open are deleted again unless the
 * saved data uses them: `settle(saved)` after a save, and on cancel or leaving the page.
 */
export function useImageUploads() {
  const [count, setCount] = useState(0);
  const pending = useRef(new Map<string, UploadedImage>());
  const track = useCallback((delta: number) => setCount((current) => current + delta), []);
  const register = useCallback((image: UploadedImage) => {
    pending.current.set(image.url, image);
  }, []);

  /** Deletes every upload `saved` does not use (all of them with no argument), then forgets them. */
  const settle = useCallback((saved?: unknown, keepalive = false) => {
    const json = saved === undefined ? '' : JSON.stringify(saved);
    for (const image of pending.current.values()) {
      if (json.includes(image.url)) continue;
      void api(`/media/images/${image.id}/discard`, {
        method: 'POST',
        body: JSON.stringify({ token: image.discardToken }),
        keepalive,
      }).catch(() => {});
    }
    pending.current.clear();
  }, []);

  useEffect(() => {
    // Closing the tab: a page kept in the back/forward cache may come back, so keep its uploads.
    const onHide = (event: PageTransitionEvent) => {
      if (!event.persisted) settle(undefined, true);
    };
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      settle();
    };
  }, [settle]);

  return { uploading: count > 0, track, register, settle };
}

export function ImageUrlInput({
  id,
  label,
  name,
  value,
  onChange,
  disabled,
  required,
  invalid,
  inputClassName,
}: {
  id: string;
  label: string;
  name?: string | undefined;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean | undefined;
  required?: boolean | undefined;
  invalid?: boolean | undefined;
  inputClassName: string;
}) {
  const { track, register, locked } = useContext(ImageUploadActivity);
  const picker = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const change = useRef(onChange);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const errorId = id + '-upload-error';
  const blocked = disabled || locked || uploading;
  const preview = /^(\/|https?:\/\/)/u.test(value) ? value : '';

  useEffect(() => {
    change.current = onChange;
  }, [onChange]);

  useEffect(() => () => request.current?.abort(), []);

  async function upload(file: File) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setUploading(true);
    setError('');
    track(1);
    try {
      const image = await uploadContentImage(file, file.name, controller.signal);
      register?.(image);
      if (!controller.signal.aborted) change.current(image.url);
    } catch (reason) {
      if (!controller.signal.aborted)
        setError(
          reason instanceof ApiError ? reason.message : 'Không tải được ảnh. Vui lòng thử lại.',
        );
    } finally {
      request.current = null;
      track(-1);
      if (!controller.signal.aborted) setUploading(false);
    }
  }

  return (
    <div className="grid gap-1.5">
      <div className="flex min-w-0 items-center gap-2">
        <span className="border-line bg-canvas grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg border">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- previews may require the user's session
            <img src={preview} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon size={18} className="text-ink-muted" aria-hidden="true" />
          )}
        </span>
        <input
          id={id}
          name={name}
          value={value}
          placeholder="URL ảnh"
          aria-invalid={invalid || undefined}
          aria-describedby={error ? errorId : undefined}
          required={required}
          disabled={blocked}
          onChange={(event) => {
            setError('');
            onChange(event.target.value);
          }}
          className={cn(inputClassName, 'min-w-0 flex-1')}
        />
        <input
          ref={picker}
          type="file"
          hidden
          aria-label={'Tệp ảnh: ' + label}
          accept="image/png,image/jpeg,image/webp"
          disabled={blocked}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void upload(file);
          }}
        />
        <button
          type="button"
          aria-label={'Tải ảnh lên: ' + label}
          aria-busy={uploading || undefined}
          disabled={blocked}
          onClick={() => picker.current?.click()}
          className="border-line bg-surface text-small text-ink hover:border-brand-600 hover:text-brand-800 inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border px-3 font-semibold disabled:opacity-50"
        >
          {uploading ? (
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Upload size={16} aria-hidden="true" />
          )}
          <span className="max-sm:sr-only">{uploading ? 'Đang tải…' : 'Tải ảnh'}</span>
        </button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
