'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';

export function ResourceForm({
  resource,
  schema,
  item,
  onClose,
  onSaved,
}: {
  resource: string;
  schema: any;
  item?: any;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, any>>(() =>
    initialValues(schema.fields, item),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const idField = schema.idField ?? 'id';

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      await api(item ? `/admin/${resource}/${item[idField]}` : `/admin/${resource}`, {
        method: item ? 'PATCH' : 'POST',
        body: JSON.stringify(values),
      });
      await onSaved();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể lưu bản ghi.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35"
      role="dialog"
      aria-modal="true"
      aria-label={item ? 'Chỉnh sửa bản ghi' : 'Thêm bản ghi'}
    >
      <div className="h-full w-full max-w-3xl overflow-y-auto bg-white shadow-xl">
        <header className="hairline sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4">
          <div>
            <p className="eyebrow">{resource}</p>
            <h2 className="mt-2 text-xl font-semibold">
              {item ? 'Chỉnh sửa bản ghi' : 'Thêm bản ghi'}
            </h2>
          </div>
          <button
            className="flex h-10 w-10 items-center justify-center"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </header>
        <form className="grid gap-5 p-6" onSubmit={submit}>
          {schema.fields
            .filter((field: any) => field.key !== 'version')
            .map((field: any) => (
              <Field
                key={field.key}
                field={field}
                value={values[field.key]}
                onChange={(value) => setValues((current) => ({ ...current, [field.key]: value }))}
              />
            ))}
          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="hairline sticky bottom-0 flex justify-end gap-3 border-t bg-white py-4">
            <Button type="button" variant="secondary" onClick={onClose}>
              Hủy
            </Button>
            <Button loading={pending} type="submit">
              Lưu thay đổi
            </Button>
          </div>
        </form>
        {resource === 'pages' && item ? (
          <PageSections
            page={item}
            version={values.version}
            onVersion={(version) => setValues((current) => ({ ...current, version }))}
          />
        ) : null}
      </div>
    </div>
  );
}

function initialValues(fields: any[], item?: any) {
  return Object.fromEntries(
    fields.map((field) => {
      let value = item?.[field.key];
      if (value === undefined || value === null)
        value =
          field.type === 'boolean'
            ? false
            : field.type === 'number' && field.key === 'version'
              ? 1
              : '';
      if (field.type === 'json' && value !== '') value = JSON.stringify(value, null, 2);
      if (field.type === 'date' && value) value = new Date(value).toISOString().slice(0, 16);
      return [field.key, value];
    }),
  );
}

function Field({
  field,
  value,
  onChange,
}: {
  field: any;
  value: any;
  onChange: (value: any) => void;
}) {
  const id = `admin-field-${field.key}`;
  if (field.type === 'boolean')
    return (
      <label className="flex items-center gap-3 text-sm" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="form-label">{field.label}</span>
      </label>
    );
  return (
    <label className="form-field" htmlFor={id}>
      <span className="form-label">
        {field.label}
        {field.required ? ' *' : ''}
      </span>
      {field.type === 'text' || field.type === 'json' ? (
        <textarea
          id={id}
          name={field.key}
          className="form-textarea font-mono text-sm"
          value={value}
          required={field.required}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : field.type === 'select' ? (
        <select
          id={id}
          name={field.key}
          className="form-select"
          value={value}
          required={field.required}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">Chọn giá trị</option>
          {field.options?.map((option: string) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          name={field.key}
          className="form-input"
          type={
            field.type === 'number' ? 'number' : field.type === 'date' ? 'datetime-local' : 'text'
          }
          value={value}
          required={field.required}
          onChange={(event) =>
            onChange(
              field.type === 'number' && event.target.value !== ''
                ? Number(event.target.value)
                : event.target.value,
            )
          }
        />
      )}
      {field.type === 'json' ? (
        <span className="form-hint">
          Nội dung có cấu trúc. Vui lòng giữ đúng tên trường và kiểu dữ liệu của mẫu.
        </span>
      ) : null}
    </label>
  );
}

function PageSections({
  page,
  version,
  onVersion,
}: {
  page: any;
  version: number;
  onVersion: (version: number) => void;
}) {
  return (
    <section className="hairline border-t p-6">
      <h3 className="text-xl font-semibold">Sections trên trang</h3>
      <p className="text-muted mt-2 text-sm">
        Chỉnh nội dung, thứ tự và hiển thị từng section. Mỗi lần lưu tạo revision mới.
      </p>
      <div className="mt-5 space-y-4">
        {page.sections.map((section: any) => (
          <SectionEditor
            key={section.id}
            page={page}
            section={section}
            version={version}
            onVersion={onVersion}
          />
        ))}
      </div>
    </section>
  );
}

function SectionEditor({
  page,
  section,
  version,
  onVersion,
}: {
  page: any;
  section: any;
  version: number;
  onVersion: (version: number) => void;
}) {
  const [title, setTitle] = useState(section.title ?? '');
  const [content, setContent] = useState(JSON.stringify(section.content, null, 2));
  const [visible, setVisible] = useState(section.isVisible);
  const [sortOrder, setSortOrder] = useState(section.sortOrder);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function save() {
    setPending(true);
    setError('');
    try {
      await api(`/admin/pages/${page.id}/sections/${section.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          pageVersion: version,
          title,
          content: JSON.parse(content),
          isVisible: visible,
          sortOrder,
        }),
      });
      onVersion(version + 1);
      setMessage('Section đã lưu.');
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể lưu section.');
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="hairline border p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-primary text-xs font-semibold">
            {section.key} · {section.type}
          </p>
          <h4 className="mt-1 font-semibold">{section.title || 'Section không tiêu đề'}</h4>
        </div>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={visible}
            onChange={(event) => setVisible(event.target.checked)}
          />
          Hiển thị
        </label>
      </div>
      <div className="mt-4 grid gap-3">
        <input
          className="form-input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-label={`Tiêu đề ${section.key}`}
        />
        <textarea
          className="form-textarea font-mono text-xs"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          aria-label={`Nội dung ${section.key}`}
        />
        <label className="form-field max-w-32">
          <span className="form-label">Thứ tự</span>
          <input
            className="form-input"
            type="number"
            value={sortOrder}
            onChange={(event) => setSortOrder(Number(event.target.value))}
          />
        </label>
      </div>
      {error ? <p className="form-error mt-3">{error}</p> : null}
      {message ? <p className="form-success mt-3">{message}</p> : null}
      <Button className="mt-4" variant="secondary" loading={pending} onClick={() => void save()}>
        Lưu section
      </Button>
    </article>
  );
}
