'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { cn } from '@gieo/ui';
import { ImageUploadActivity, useImageUploads } from '@/components/image-url-input';
import { api, ApiError } from '@/lib/api';
import type { Category } from '@/lib/types';
import { AsyncRecordSelect, AsyncSelectField, type Option } from './async-select';
import { ContentField } from './content-editor';
import {
  ImageField,
  inputClass,
  ListField,
  NumberField,
  SelectField,
  TextArea,
  TextField,
  Toggle,
} from './fields';
import { optionLabel } from './labels';
import { Button, DISCARD_CHANGES, Drawer, Notice, toast } from './ui';

export type AdminField = {
  key: string;
  label: string;
  type: 'string' | 'text' | 'boolean' | 'number' | 'date' | 'json' | 'select';
  required?: boolean;
  readOnly?: boolean;
  options?: string[];
};

export type ResourceSchema = {
  idField?: string;
  fields: AdminField[];
  noCreate?: boolean;
  readOnly?: boolean;
};

/** Clearer labels than the API registry's for a few technical fields. */
const labelOverrides: Record<string, string> = {
  projectId: 'Dự án',
  statusCode: 'Mã HTTP',
  logoUrl: 'Logo',
  variables: 'Biến được dùng',
};

/** Foreign keys picked from another resource instead of typing an ID. */
const relations: Record<string, { resource: string; label: (item: any) => string }> = {
  projectId: { resource: 'projects', label: (item) => item.name },
};

const categoryResources: Record<string, string> = {
  projects: 'project-categories',
  posts: 'news-categories',
  events: 'event-categories',
};
const categoryOption = ({ id, name }: Category): Option => ({ value: id, label: name });

const imageKeys = new Set(['coverImageUrl', 'logoUrl', 'ogImageUrl']);
const hiddenKeys = new Set(['version']);

/** "Hành trình Di sản" → "hanh-trinh-di-san". */
export function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/gu, '')
    .replace(/đ/giu, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
}

function initialValues(fields: AdminField[], item?: any) {
  return Object.fromEntries(
    fields.map((field) => {
      if (field.key === 'categoryId')
        return [field.key, item?.category ? categoryOption(item.category) : null];
      const value = item?.[field.key];
      if (field.type === 'boolean') return [field.key, Boolean(value)];
      if (field.type === 'date') return [field.key, value ? toLocalInput(new Date(value)) : ''];
      if (field.type === 'json') return [field.key, value ?? []];
      if (field.key === 'version') return [field.key, value ?? 1];
      return [field.key, value ?? ''];
    }),
  );
}

/** Date → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ResourceForm({
  resource,
  title,
  schema,
  item,
  onClose,
  onSaved,
}: {
  resource: string;
  title: string;
  schema: ResourceSchema;
  item?: any;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, any>>(() =>
    initialValues(schema.fields, item),
  );
  // What the form opened with: any difference is an unsaved change.
  const [opened] = useState(() => JSON.stringify(initialValues(schema.fields, item)));
  const dirty = !schema.readOnly && JSON.stringify(values) !== opened;
  const [slugTouched, setSlugTouched] = useState(Boolean(item));
  const [pending, setPending] = useState(false);
  const { uploading, track, register, settle } = useImageUploads();
  const [error, setError] = useState('');
  const idField = schema.idField ?? 'id';
  const readOnly = Boolean(schema.readOnly);
  const set = (key: string, value: unknown) =>
    setValues((current) => ({ ...current, [key]: value }));

  // Unsaved changes: the browser asks before a reload or closing the tab…
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // …and so does closing the form (Hủy, ×, Esc or a click outside).
  function requestClose() {
    if (dirty && !window.confirm(DISCARD_CHANGES)) return;
    onClose();
  }

  // New records: the slug follows the title until edited by hand.
  const source = values['title'] ?? values['name'];
  useEffect(() => {
    if (slugTouched || !('slug' in values) || typeof source !== 'string') return;
    setValues((current) => ({ ...current, slug: slugify(source) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, slugTouched]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading || pending) return;
    setPending(true);
    setError('');
    const body: Record<string, unknown> = { ...values };
    for (const field of schema.fields) {
      if (field.key === 'categoryId') body[field.key] = values[field.key]?.value ?? null;
      if (field.type === 'date')
        body[field.key] = values[field.key] ? new Date(values[field.key]).toISOString() : null;
      if (field.type === 'number' && field.key !== 'version' && values[field.key] === '')
        body[field.key] = null;
    }
    try {
      await api(item ? `/admin/${resource}/${item[idField]}` : `/admin/${resource}`, {
        method: item ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      });
      // Images uploaded here but no longer in the saved record are deleted.
      settle(body);
      toast(item ? 'Đã lưu' : 'Đã tạo');
      await onSaved();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không lưu được.');
    } finally {
      setPending(false);
    }
  }

  const visible = schema.fields.filter((field) => !hiddenKeys.has(field.key));
  const content = visible.filter(
    (field) =>
      ['string', 'text', 'json'].includes(field.type) &&
      !relations[field.key] &&
      field.key !== 'categoryId',
  );
  const settings = visible.filter((field) => !content.includes(field));
  const render = (field: AdminField) => (
    <FieldControl
      key={field.key}
      field={field}
      resource={resource}
      value={values[field.key]}
      disabled={readOnly || field.readOnly}
      onChange={(value) => {
        if (field.key === 'slug') setSlugTouched(true);
        set(field.key, value);
      }}
    />
  );

  return (
    <ImageUploadActivity.Provider value={{ track, register, locked: pending }}>
      <Drawer
        title={item ? title : `Thêm ${title.toLowerCase()}`}
        subtitle={item ? (item.code ?? item.slug ?? item.key ?? undefined) : undefined}
        onClose={requestClose}
        footer={
          readOnly ? null : (
            <>
              <Button variant="ghost" onClick={requestClose}>
                Hủy
              </Button>
              <Button type="submit" form="resource-form" loading={pending} disabled={uploading}>
                {item ? 'Lưu' : 'Tạo'}
              </Button>
            </>
          )
        }
      >
        <form id="resource-form" className="grid gap-5" onSubmit={submit}>
          <Notice>{error}</Notice>
          {content.length ? <div className="grid gap-4">{content.map(render)}</div> : null}
          {settings.length ? (
            <fieldset className="rounded-tile border-line bg-surface grid gap-4 border p-4 sm:grid-cols-2 sm:p-5">
              <legend className="text-micro text-ink-soft px-1 font-semibold">Thiết lập</legend>
              {settings.map(render)}
            </fieldset>
          ) : null}
        </form>
      </Drawer>
    </ImageUploadActivity.Provider>
  );
}

function FieldControl({
  field,
  resource,
  value,
  onChange,
  disabled,
}: {
  field: AdminField;
  resource: string;
  value: any;
  onChange: (value: unknown) => void;
  disabled?: boolean | undefined;
}) {
  const label = labelOverrides[field.key] ?? field.label;
  const common = { label, required: field.required, name: field.key };

  if (field.key === 'categoryId') {
    const endpoint = '/admin/' + categoryResources[resource];
    return disabled ? (
      <TextField {...common} value={value?.label ?? ''} onChange={onChange} disabled />
    ) : (
      <AsyncSelectField
        label={label}
        required={field.required === true}
        endpoint={endpoint}
        toOption={categoryOption}
        value={value}
        onChange={onChange}
      />
    );
  }

  if (relations[field.key])
    return <RelationSelect {...common} field={field.key} value={value ?? ''} onChange={onChange} />;
  if (field.type === 'boolean')
    return (
      <Toggle
        label={label}
        checked={Boolean(value)}
        onChange={onChange}
        // self-end: keep its own height and line up with the input of a labelled field
        // beside it, instead of stretching to the height of that whole row.
        className="border-line min-h-11 self-end rounded-lg border px-3.5 py-1.5"
      />
    );
  if (field.type === 'select')
    return (
      <SelectField
        {...common}
        value={value ?? ''}
        onChange={onChange}
        options={(field.options ?? []).map((option) => ({
          value: option,
          label: optionLabel(option),
        }))}
      />
    );
  if (field.type === 'number')
    return (
      <NumberField
        {...common}
        value={value === '' || value === null ? '' : Number(value)}
        onChange={onChange}
      />
    );
  if (field.type === 'date')
    return <TextField {...common} type="datetime-local" value={value ?? ''} onChange={onChange} />;
  if (field.type === 'json')
    return (
      <ListField
        label={label}
        itemLabel="Biến"
        items={Array.isArray(value) ? value : []}
        onChange={onChange}
        inline
        create={() => ''}
        render={(item, update, index) => (
          <input
            aria-label={`${label} ${index + 1}`}
            value={String(item)}
            onChange={(event) => update(event.target.value)}
            className={cn(inputClass, 'font-mono')}
          />
        )}
      />
    );
  if (field.key === 'content')
    return (
      <ContentField
        label={label}
        required={field.required}
        value={value ?? ''}
        onChange={onChange}
        disabled={disabled}
      />
    );
  if (field.type === 'text')
    return (
      <TextArea
        {...common}
        value={value ?? ''}
        onChange={onChange}
        rows={field.key === 'bodyText' ? 12 : 3}
        readOnly={disabled}
      />
    );
  if (imageKeys.has(field.key))
    return <ImageField {...common} value={value ?? ''} onChange={onChange} disabled={disabled} />;
  return (
    <TextField
      {...common}
      value={value ?? ''}
      onChange={onChange}
      disabled={disabled && !field.readOnly}
      readOnly={field.readOnly}
      hint={field.key === 'slug' ? 'Tự tạo từ tiêu đề' : undefined}
    />
  );
}

function RelationSelect({
  field,
  label,
  required,
  value,
  onChange,
}: {
  field: string;
  label: string;
  required?: boolean | undefined;
  name?: string;
  value: string;
  onChange: (value: unknown) => void;
}) {
  const relation = relations[field]!;
  const toOption = useCallback(
    (item: any): Option => ({ value: item.id, label: relation.label(item) }),
    [relation],
  );
  return (
    <AsyncRecordSelect
      label={label}
      required={required}
      endpoint={`/admin/${relation.resource}`}
      toOption={toOption}
      value={value}
      onChange={onChange}
    />
  );
}
