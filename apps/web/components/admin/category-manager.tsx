'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ListFilter, Plus, Trash2, X } from 'lucide-react';
import { useModalDialog } from '@/client/hooks/use-modal-dialog';
import { api, ApiError } from '@/lib/api';
import type { Category } from '@/lib/types';
import { TextField } from './fields';
import { Button, IconButton, Loading, Notice } from './ui';

type CategoryPage = { items: Category[]; pagination: { totalPages: number } };
type CategoryCatalog = { items: Category[]; readOnly: boolean };

function sortCategories(items: Category[]) {
  return items.sort((first, second) => first.name.localeCompare(second.name, 'vi'));
}

async function loadCatalog(resource: string, signal: AbortSignal): Promise<CategoryCatalog> {
  const loadPage = (page: number) =>
    api<CategoryPage>(`/admin/${resource}?page=${page}&limit=100`, { signal });
  const [first, schema] = await Promise.all([
    loadPage(1),
    api<{ readOnly?: boolean }>(`/admin/schema/${resource}`, { signal }),
  ]);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.pagination.totalPages - 1) }, (_, index) =>
      loadPage(index + 2),
    ),
  );
  return {
    items: sortCategories([first, ...rest].flatMap(({ items }) => items)),
    readOnly: schema.readOnly === true,
  };
}

export function CategoryManager({ resource }: { resource: string }) {
  const [open, setOpen] = useState(false);
  const [catalog, setCatalog] = useState<CategoryCatalog | null>(null);
  const [name, setName] = useState('');
  const [removing, setRemoving] = useState<Category | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const cancelRemoval = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  const dialog = useModalDialog(open, close, trigger);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    loadCatalog(resource, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCatalog(result);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(reason instanceof ApiError ? reason.message : 'Không tải được thể loại.');
      });
    return () => controller.abort();
  }, [open, resource]);

  useEffect(() => {
    if (removing) cancelRemoval.current?.focus();
  }, [removing]);

  function show() {
    setCatalog(null);
    setName('');
    setRemoving(null);
    setError('');
    setOpen(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || removing || !name.trim()) return;
    setPending(true);
    setError('');
    try {
      const item = await api<Category>('/admin/' + resource, {
        method: 'POST',
        body: JSON.stringify({ name: name.trim() }),
      });
      setCatalog((current) =>
        current
          ? {
              ...current,
              items: sortCategories([...current.items.filter(({ id }) => id !== item.id), item]),
            }
          : current,
      );
      setName('');
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không lưu được thể loại.');
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (!removing || pending) return;
    setPending(true);
    setError('');
    try {
      await api(`/admin/${resource}/${removing.id}`, { method: 'DELETE' });
      setCatalog((current) =>
        current
          ? { ...current, items: current.items.filter(({ id }) => id !== removing.id) }
          : current,
      );
      setRemoving(null);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không xóa được thể loại.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button ref={trigger} variant="secondary" aria-haspopup="dialog" onClick={show}>
        <ListFilter size={17} aria-hidden="true" />
        Quản lý thể loại
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
        className="rounded-card border-line bg-surface text-ink backdrop:bg-brand-950/50 fixed inset-0 m-auto max-h-[min(90svh,42rem)] w-[min(100%-2rem,32rem)] max-w-none overflow-hidden border p-0 shadow-[var(--shadow-float)] open:flex open:animate-[admin-pop_250ms_var(--ease-gentle)] open:flex-col"
      >
        <header className="border-line flex shrink-0 items-center justify-between gap-3 border-b px-5 py-3">
          <h2 id={titleId} className="text-lg font-bold">
            Quản lý thể loại
          </h2>
          <IconButton label="Đóng" onClick={close} disabled={pending}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </header>
        <div className="scrollbar-brand grid min-h-0 gap-4 overflow-y-auto p-5">
          {removing ? null : <Notice>{error}</Notice>}
          {!catalog && !error ? <Loading rows={3} /> : null}
          {catalog ? (
            <>
              {catalog.readOnly ? null : (
                <form onSubmit={save} className="flex items-end gap-2">
                  <TextField
                    label="Tên thể loại"
                    value={name}
                    onChange={setName}
                    disabled={pending || !!removing}
                    required
                    className="min-w-0 flex-1 [&_input]:h-11"
                  />
                  <Button
                    type="submit"
                    className="h-11 shrink-0"
                    disabled={!name.trim() || !!removing}
                    loading={pending && !removing}
                  >
                    <Plus size={16} aria-hidden="true" />
                    Thêm
                  </Button>
                </form>
              )}
              {catalog.items.length ? (
                <ul
                  aria-label="Thể loại hiện có"
                  className="rounded-tile border-line divide-line divide-y border"
                >
                  {catalog.items.map((item) => (
                    <li key={item.id}>
                      <div className="flex min-w-0 items-center gap-2 px-3 py-1.5">
                        <span className="text-small min-w-0 flex-1 font-medium break-words">
                          {item.name}
                        </span>
                        {catalog.readOnly ? null : (
                          <IconButton
                            label={'Xóa ' + item.name}
                            className="hover:bg-danger-soft hover:text-danger"
                            disabled={pending || !!removing}
                            onClick={() => {
                              setError('');
                              setRemoving(item);
                            }}
                          >
                            <Trash2 size={16} aria-hidden="true" />
                          </IconButton>
                        )}
                      </div>
                      {removing?.id === item.id ? (
                        <section
                          className="bg-danger-soft mx-3 mb-3 grid gap-2 rounded-lg p-3"
                          aria-label="Xác nhận xóa thể loại"
                        >
                          <p className="text-small text-ink break-words">
                            Xóa “{item.name}”? Thể loại phải trống mới xóa được.
                          </p>
                          <Notice>{error}</Notice>
                          <div className="flex flex-wrap justify-end gap-2">
                            <Button
                              ref={cancelRemoval}
                              variant="ghost"
                              disabled={pending}
                              onClick={() => {
                                setError('');
                                setRemoving(null);
                              }}
                            >
                              Hủy
                            </Button>
                            <Button
                              variant="danger"
                              loading={pending}
                              onClick={() => void remove()}
                            >
                              Xóa thể loại
                            </Button>
                          </div>
                        </section>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-small text-ink-muted py-2">Chưa có thể loại.</p>
              )}
            </>
          ) : null}
        </div>
      </dialog>
    </>
  );
}
