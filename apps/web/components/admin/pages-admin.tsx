'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, FileText } from 'lucide-react';
import {
  isPageSlug,
  pagePath,
  pagePropsJsonSchema,
  parsePageProps,
  type PageSlug,
} from '@gieo/database/pages';
import { ImageUploadActivity, useImageUploads } from '@/components/image-url-input';
import { api, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { inputClass } from './fields';
import { prune, PropsEditor, useOpenSections, type Errors, type Schema } from './props-editor';
import { Button, DISCARD_CHANGES, Empty, Loading, Notice, PageHeader, Panel, toast } from './ui';
import { useAdminData } from './use-admin-data';

type PageRow = {
  id: string;
  name: string;
  slug: string;
  props: Record<string, unknown>;
  updatedAt: string;
};

/** Zod messages that are not already Vietnamese. */
function friendly(message: string) {
  if (message.startsWith('Too small')) return 'Cần thêm ít nhất 1 mục.';
  if (message.startsWith('Too big')) return 'Vượt số lượng cho phép.';
  if (message.startsWith('Invalid input')) return 'Giá trị không hợp lệ.';
  if (message.startsWith('Unrecognized')) return 'Có trường không hợp lệ.';
  return message;
}

export function PagesAdmin() {
  const { data, loading, error, reload } = useAdminData<{ items: PageRow[] }>(
    '/admin/pages?limit=50',
  );
  const [editing, setEditing] = useState<PageRow | null>(null);

  if (editing && isPageSlug(editing.slug))
    return (
      <PageEditor
        page={editing}
        slug={editing.slug}
        onBack={async () => {
          setEditing(null);
          await reload();
        }}
      />
    );

  const pages = [...(data?.items ?? [])].sort((a, b) => order(a.slug) - order(b.slug));
  return (
    <>
      <PageHeader title="Trang" description="Chọn trang để sửa nội dung." />
      <Notice>{error}</Notice>
      {loading ? (
        <Loading />
      ) : pages.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {pages.map((page) => (
            <li key={page.id}>
              <button
                type="button"
                onClick={() => setEditing(page)}
                className="group/page rounded-tile border-line hover:border-brand-600 ease-gentle bg-surface grid w-full gap-3 border p-5 text-left transition-[border-color,box-shadow,translate] duration-500 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
              >
                <span className="bg-brand-50 text-brand-600 group-hover/page:bg-brand-600 grid size-10 place-items-center rounded-full transition-colors duration-500 group-hover/page:text-white">
                  <FileText size={18} aria-hidden="true" />
                </span>
                <span className="grid gap-0.5">
                  <span className="group-hover/page:text-brand-600 font-semibold transition-colors duration-500">
                    {page.name}
                  </span>
                  <span className="text-micro text-ink-muted font-mono">{pagePath(page.slug)}</span>
                </span>
                <span className="text-micro text-ink-muted">
                  Cập nhật {formatDate(page.updatedAt, true)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Chưa có trang">Chạy seed để tạo trang.</Empty>
      )}
    </>
  );
}

const slugOrder = ['home', 'about', 'projects', 'events', 'news', 'members', 'contact'];
const order = (slug: string) => {
  const index = slugOrder.indexOf(slug);
  return index < 0 ? slugOrder.length : index;
};

function PageEditor({ page, slug, onBack }: { page: PageRow; slug: PageSlug; onBack: () => void }) {
  const schema = useMemo(() => pagePropsJsonSchema(slug) as Schema, [slug]);
  const [name, setName] = useState(page.name);
  const [props, setProps] = useState<Record<string, any>>(page.props);
  const [saved, setSaved] = useState(() => JSON.stringify([page.name, page.props]));
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const { uploading, track, register, settle } = useImageUploads();
  const sections = useOpenSections(['hero', '__content']);
  const dirty = JSON.stringify([name, props]) !== saved;

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function back() {
    if (dirty && !window.confirm(DISCARD_CHANGES)) return;
    onBack();
  }

  async function save() {
    if (uploading || pending) return;
    const cleaned = prune(schema, props);
    const result = parsePageProps(slug, cleaned);
    if (!result.success || !name.trim()) {
      const next: Errors = {};
      if (result.success === false)
        for (const issue of result.issues) next[issue.path] ??= friendly(issue.message);
      setErrors(next);
      sections.openAll(Object.keys(next).map((path) => path.split('.')[0] ?? ''));
      sections.openAll(Object.keys(next).some((path) => !path.includes('.')) ? ['__content'] : []);
      // Bring the first invalid field into view once the sections have opened.
      window.setTimeout(() => {
        const field = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        field?.focus({ preventScroll: true });
      }, 50);
      toast(
        name.trim() ? `Còn ${Object.keys(next).length} lỗi cần sửa` : 'Tên trang không được trống',
        'error',
      );
      return;
    }
    setErrors({});
    setPending(true);
    try {
      const updated = await api<PageRow>(`/admin/pages/${page.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim(), props: result.data }),
      });
      // Images uploaded here but no longer in the saved page are deleted.
      settle(updated);
      setProps(updated.props);
      setName(updated.name);
      setSaved(JSON.stringify([updated.name, updated.props]));
      toast('Đã lưu');
    } catch (reason) {
      toast(reason instanceof ApiError ? reason.message : 'Không lưu được', 'error');
    } finally {
      setPending(false);
    }
  }

  return (
    <ImageUploadActivity.Provider value={{ track, register, locked: pending }}>
      <div className="grid gap-5">
        <div className="bg-canvas/90 sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-3 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <Button variant="ghost" onClick={back} disabled={uploading} className="-ml-2 px-2">
            <ArrowLeft size={18} aria-hidden="true" />
            Trang
          </Button>
          <span className="text-ink-muted hidden sm:inline">/</span>
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{name || page.name}</h1>
          <a
            href={pagePath(slug)}
            target="_blank"
            rel="noreferrer"
            className="text-small text-ink-soft hover:text-brand-800 inline-flex min-h-10 items-center gap-1.5 px-2 font-semibold transition-colors duration-300"
          >
            Xem trang
            <ExternalLink size={15} aria-hidden="true" />
          </a>
          <Button onClick={() => void save()} loading={pending} disabled={!dirty || uploading}>
            {dirty ? 'Lưu' : 'Đã lưu'}
          </Button>
        </div>

        <Panel className="grid gap-1.5 p-4 sm:p-5">
          <label htmlFor="page-name" className="text-micro text-ink-soft font-semibold">
            Tên trang trong Admin
          </label>
          <input
            id="page-name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
          />
        </Panel>

        <fieldset disabled={uploading || pending} className="min-w-0">
          <PropsEditor
            schema={schema}
            value={props}
            onChange={setProps}
            errors={errors}
            open={sections.open}
            onToggle={sections.toggle}
          />
        </fieldset>
      </div>
    </ImageUploadActivity.Provider>
  );
}
