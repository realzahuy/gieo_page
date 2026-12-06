'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ImageIcon, Plus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { CategoryManager } from './category-manager';
import { optionLabel, optionTone } from './labels';
import { ResourceForm, type ResourceSchema } from './resource-form';
import { getUrlParam, setUrlParam } from './url-param';
import { EDITOR_PARAM, preloadContentEditor } from './content-editor';
import { cn } from '@gieo/ui';
import {
  AnimatedHeight,
  Badge,
  Button,
  Empty,
  Loading,
  Notice,
  Pagination,
  SearchBox,
  toast,
} from './ui';

const DEFAULT_ADMIN_LIMIT = 30;
/** `?edit=<id>` while a record is open, `?edit=new` while a new one is being created. */
const EDIT_PARAM = 'edit';
const NEW_VALUE = 'new';
const titleKeys = ['name', 'title', 'label', 'subject', 'fullName', 'fromPath', 'code', 'key'];
/* Image fields shown as a thumbnail before the title, when the resource has one. */
const imageKeys = ['coverImageUrl', 'avatarUrl', 'imageUrl', 'logoUrl'];
const subtitleKeys = ['code', 'slug', 'email', 'toPath', 'href', 'key'];
const statusKeys = ['status', 'visibility', 'location', 'type'];
const flagKeys: Array<[key: string, on: string, off?: string]> = [
  ['isPublished', 'Công khai', 'Ẩn'],
  ['isActive', 'Đang dùng', 'Tắt'],
  ['isVisible', 'Hiện', 'Ẩn'],
];

/* Fixed column widths shared by the header row and every list row, so labels line up. */
const rowBase = 'grid gap-x-6 gap-y-1.5 px-4 sm:items-center sm:px-5';
/* Columns a list shows besides its title: a leading "Ảnh" when items carry an image, then
   "Trạng thái" and "Cập nhật" unless the resource leaves them out. */
type Columns = { image: boolean; status: boolean; date: boolean };
const noStatus = new Set(['events', 'posts', 'partners']);
const noDate = new Set(['partners']);
/* Written out in full: Tailwind only builds class names it finds whole in the source. */
const gridColumns: Record<string, string> = {
  'image,status,date':
    'grid-cols-[4rem_minmax(0,1fr)] max-sm:gap-x-3.5 sm:grid-cols-[4rem_minmax(0,1fr)_14rem_7rem]',
  'image,date':
    'grid-cols-[4rem_minmax(0,1fr)] max-sm:gap-x-3.5 sm:grid-cols-[4rem_minmax(0,1fr)_7rem]',
  'image,status':
    'grid-cols-[4rem_minmax(0,1fr)] max-sm:gap-x-3.5 sm:grid-cols-[4rem_minmax(0,1fr)_14rem]',
  image: 'grid-cols-[4rem_minmax(0,1fr)] max-sm:gap-x-3.5',
  'status,date': 'sm:grid-cols-[minmax(0,1fr)_14rem_7rem]',
  date: 'sm:grid-cols-[minmax(0,1fr)_7rem]',
  status: 'sm:grid-cols-[minmax(0,1fr)_14rem]',
  '': '',
};
const rowGrid = (columns: Columns) =>
  cn(
    rowBase,
    gridColumns[(['image', 'status', 'date'] as const).filter((key) => columns[key]).join(',')],
  );
/* Fixed-width columns: anything longer is cut with "…" instead of widening the column. */
const statusColumn = 'min-w-0 overflow-hidden';
const dateColumn = 'min-w-0 truncate';

/**
 * Generic list + editor for a resource of the API registry (`/admin/schema/:resource`).
 * `title` is the singular noun used in buttons ("Thêm dự án").
 */
export function ResourceAdmin({
  resource,
  title,
  categoryResource,
}: {
  resource: string;
  title: string;
  categoryResource?: string;
}) {
  const isContentList = ['events', 'projects', 'posts'].includes(resource);
  const [schema, setSchema] = useState<ResourceSchema | null>(null);
  const [items, setItems] = useState<any[]>([]);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [creating, setCreating] = useState(false);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ q: query, page: String(page) });
      if (!isContentList) params.set('limit', String(DEFAULT_ADMIN_LIMIT));
      const list = await api<{ items: any[]; pagination: { totalPages: number } }>(
        '/admin/' + resource + '?' + params,
        { signal },
      );
      if (signal.aborted) return;
      const lastPage = Math.max(1, list.pagination.totalPages);
      if (page > lastPage) {
        setItems([]);
        setPage(lastPage);
        return;
      }
      setItems(list.items);
      setPages(lastPage);
    } catch (reason) {
      if (!signal.aborted)
        setError(reason instanceof ApiError ? reason.message : 'Không tải được dữ liệu.');
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [resource, query, page, isContentList]);

  useEffect(() => {
    void load();
    return () => request.current?.abort();
  }, [load]);

  // The form's fields load once, on their own: an open form never waits for the list.
  useEffect(() => {
    const controller = new AbortController();
    api<ResourceSchema>('/admin/schema/' + resource, { signal: controller.signal })
      .then(setSchema)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted)
          setError(reason instanceof ApiError ? reason.message : 'Không tải được dữ liệu.');
      });
    return () => controller.abort();
  }, [resource]);

  async function edit(id: string) {
    try {
      setEditing(await api(`/admin/${resource}/${encodeURIComponent(id)}`));
      setUrlParam(EDIT_PARAM, id);
    } catch (reason) {
      closeForm();
      toast(reason instanceof ApiError ? reason.message : 'Không mở được', 'error');
    }
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
    setUrlParam(EDIT_PARAM, null);
    // The content editor lives inside the form, so it closes with it.
    setUrlParam(EDITOR_PARAM, null);
  }

  // A reload or shared link (?edit=<id>, ?edit=new) opens that form again. The record and the
  // editor's code load at once, alongside the list, instead of one after the other.
  useEffect(() => {
    const target = getUrlParam(EDIT_PARAM);
    if (!target) return setUrlParam(EDITOR_PARAM, null);
    if (getUrlParam(EDITOR_PARAM)) preloadContentEditor();
    if (target !== NEW_VALUE) void edit(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Once the schema is known: a new record, and dropping an editor the form cannot open.
  const checked = useRef(false);
  useEffect(() => {
    if (!schema || checked.current) return;
    checked.current = true;
    const target = getUrlParam(EDIT_PARAM);
    // Only forms with an editable "Nội dung" can reopen the content editor.
    if (schema.readOnly || !schema.fields.some((field) => field.key === 'content'))
      setUrlParam(EDITOR_PARAM, null);
    if (target === NEW_VALUE) {
      if (!schema.noCreate && !schema.readOnly) setCreating(true);
      else closeForm();
    }
  }, [schema]);

  const canCreate = schema && !schema.noCreate && !schema.readOnly;
  const withImage = items.some((item) => imageKeys.some((key) => key in item));
  const columns: Columns = {
    image: withImage,
    status: !noStatus.has(resource),
    date: !noDate.has(resource),
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox
          onSearch={(value) => {
            setPage(1);
            setQuery(value);
          }}
        />
        {categoryResource || canCreate ? (
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {categoryResource ? <CategoryManager resource={categoryResource} /> : null}
            {canCreate ? (
              <Button
                onClick={() => {
                  setCreating(true);
                  setUrlParam(EDIT_PARAM, NEW_VALUE);
                }}
              >
                <Plus size={17} aria-hidden="true" />
                Thêm {title.toLowerCase()}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      <Notice>{error}</Notice>
      {loading && !items.length ? (
        <Loading />
      ) : items.length ? (
        <AnimatedHeight>
          <div
            aria-busy={loading || undefined}
            className={cn(
              'rounded-tile border-line bg-surface overflow-hidden border transition-opacity duration-300',
              loading && 'opacity-60',
            )}
          >
            <div
              aria-hidden="true"
              className={`${rowGrid(columns)} bg-canvas text-micro text-ink-soft border-line border-b py-3 font-semibold max-sm:hidden`}
            >
              {columns.image ? <span>Ảnh</span> : null}
              <span>{isContentList ? 'Tiêu đề' : 'Tên'}</span>
              {columns.status ? <span className={statusColumn}>Trạng thái</span> : null}
              {columns.date ? <span className={dateColumn}>Cập nhật</span> : null}
            </div>
            {/* Keyed by the loaded rows: each new page fades in instead of swapping instantly. */}
            <ul
              key={`${items[0]?.[schema?.idField ?? 'id']}-${items.length}`}
              className="divide-line divide-y motion-safe:animate-[admin-fade_400ms_ease-out]"
            >
              {items.map((item) => (
                <li key={item[schema?.idField ?? 'id']}>
                  <Row
                    item={item}
                    columns={columns}
                    onOpen={() => void edit(String(item[schema?.idField ?? 'id']))}
                  />
                </li>
              ))}
            </ul>
          </div>
        </AnimatedHeight>
      ) : (
        <Empty title={query ? 'Không có kết quả' : 'Chưa có dữ liệu'} />
      )}
      <Pagination page={page} pages={pages} onChange={setPage} disabled={loading} />
      {schema && (creating || editing) ? (
        <ResourceForm
          resource={resource}
          title={title}
          schema={schema}
          item={editing ?? undefined}
          onClose={closeForm}
          onSaved={async () => {
            closeForm();
            await load();
          }}
        />
      ) : null}
    </div>
  );
}

function Row({
  item,
  columns,
  onOpen,
}: {
  item: any;
  columns: Columns;
  onOpen: () => void;
}) {
  const titleKey = titleKeys.find((key) => item[key]);
  const heading = titleKey ? String(item[titleKey]) : item.id;
  const subtitle = subtitleKeys.find((key) => key !== titleKey && item[key]);
  const status = statusKeys.find((key) => typeof item[key] === 'string');
  const date = item.updatedAt ?? item.createdAt;
  const imageKey = imageKeys.find((key) => item[key]);
  const image = imageKey ? String(item[imageKey]) : undefined;
  const withImage = columns.image;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${rowGrid(columns)} group/row hover:bg-brand-50/70 w-full py-3.5 text-left transition-colors duration-300`}
    >
      {withImage ? (
        <span
          className={cn(
            'bg-canvas border-line text-ink-muted relative grid aspect-4/3 w-16 place-items-center self-center overflow-hidden rounded-md border',
            // On phones the title, status and date stack beside the image.
            columns.status && columns.date
              ? 'max-sm:row-span-3'
              : columns.status || columns.date
                ? 'max-sm:row-span-2'
                : '',
          )}
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails come from any host
            <img src={image} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <ImageIcon size={18} aria-hidden="true" />
          )}
        </span>
      ) : null}
      <span className="grid min-w-0">
        <span className="group-hover/row:text-brand-800 truncate font-semibold transition-colors duration-300">
          {heading}
        </span>
        {subtitle ? (
          <span className="text-micro text-ink-muted truncate font-mono">
            {String(item[subtitle])}
          </span>
        ) : null}
      </span>
      {columns.status ? (
        <span
          className={cn(
            statusColumn,
            'flex flex-wrap items-center gap-1.5 sm:flex-nowrap',
            withImage && 'max-sm:col-start-2',
          )}
        >
          {flagKeys.map(([key, on, off]) =>
            typeof item[key] === 'boolean' && (item[key] || off) ? (
              <Badge key={key} tone={item[key] ? 'green' : 'grey'}>
                {item[key] ? on : off}
              </Badge>
            ) : null,
          )}
          {status ? (
            <Badge tone={optionTone(item[status])}>{optionLabel(item[status])}</Badge>
          ) : null}
        </span>
      ) : null}
      {columns.date ? (
        <span
          className={cn(dateColumn, 'text-micro text-ink-muted', withImage && 'max-sm:col-start-2')}
        >
          {date ? (
            <>
              <span className="sm:hidden">Cập nhật </span>
              {formatDate(date)}
            </>
          ) : null}
        </span>
      ) : null}
    </button>
  );
}
