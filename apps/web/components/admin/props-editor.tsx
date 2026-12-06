'use client';

import { useState } from 'react';
import { ChevronDown, Plus, X } from 'lucide-react';
import { cn } from '@gieo/ui';
import { AsyncRecordSelect } from './async-select';
import {
  ImageField,
  inputClass,
  ListField,
  NumberField,
  TextArea,
  TextField,
  Toggle,
} from './fields';
import { itemLabels, longTextKeys, propLabels } from './labels';
import { Badge, IconButton } from './ui';

/**
 * Form generated from a page's props contract (JSON Schema produced by zod). Field names are
 * generic, so labels come from one dictionary; no JSON is ever shown to the editor.
 */

export type Schema = {
  type?: string;
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  minItems?: number;
  maxItems?: number;
  minimum?: number;
  maximum?: number;
};

type Value = any;
export type Errors = Record<string, string>;

const labelOf = (key: string) => propLabels[key] ?? key;
const postOption = (post: { id: string; title: string }) => ({ value: post.id, label: post.title });
const isLink = (schema: Schema) =>
  schema.type === 'object' && Object.keys(schema.properties ?? {}).join(',') === 'label,href';

/** Empty value for a schema: required fields only. */
export function blank(schema: Schema): Value {
  if (schema.type === 'object') {
    const required = new Set(schema.required ?? []);
    return Object.fromEntries(
      Object.entries(schema.properties ?? {})
        .filter(([key]) => required.has(key))
        .map(([key, child]) => [key, blank(child)]),
    );
  }
  if (schema.type === 'array') return [];
  if (schema.type === 'integer' || schema.type === 'number') return schema.minimum ?? 1;
  if (schema.type === 'boolean') return false;
  return '';
}

/** Drops optional fields left empty, so they validate as "not set". */
export function prune(schema: Schema, value: Value): Value {
  if (schema.type === 'object' && value && typeof value === 'object') {
    const required = new Set(schema.required ?? []);
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key, entry]) => required.has(key) || (entry !== '' && entry !== undefined))
        .map(([key, entry]) => [
          key,
          schema.properties?.[key] ? prune(schema.properties[key], entry) : entry,
        ]),
    );
  }
  if (schema.type === 'array' && Array.isArray(value) && schema.items)
    return value.map((entry) => prune(schema.items!, entry));
  return value;
}

/** Counts errors under a path prefix. */
const errorsUnder = (errors: Errors, path: string) =>
  Object.keys(errors).filter((key) => key === path || key.startsWith(`${path}.`)).length;

export function PropsEditor({
  schema,
  value,
  onChange,
  errors,
  open,
  onToggle,
}: {
  schema: Schema;
  value: Record<string, Value>;
  onChange: (value: Record<string, Value>) => void;
  errors: Errors;
  open: Set<string>;
  onToggle: (key: string) => void;
}) {
  const properties = Object.entries(schema.properties ?? {});
  // Sections are objects; loose top-level fields (legal pages) are grouped as "Nội dung".
  const sections = properties.filter(([, child]) => child.type === 'object');
  const loose = properties.filter(([, child]) => child.type !== 'object');
  const ordered = [
    ...sections.filter(([key]) => key !== 'seo'),
    ...sections.filter(([key]) => key === 'seo'),
  ];
  const set = (key: string, next: Value) => onChange({ ...value, [key]: next });

  return (
    <div className="grid gap-3">
      {loose.length ? (
        <SectionCard
          title="Nội dung"
          isOpen={open.has('__content')}
          onToggle={() => onToggle('__content')}
          errorCount={loose.reduce((sum, [key]) => sum + errorsUnder(errors, key), 0)}
        >
          {loose.map(([key, child]) => (
            <Node
              key={key}
              name={key}
              schema={child}
              value={value[key]}
              onChange={(next) => set(key, next)}
              path={key}
              required={schema.required?.includes(key) ?? false}
              errors={errors}
            />
          ))}
        </SectionCard>
      ) : null}
      {ordered.map(([key, child]) => {
        const section = value[key] ?? {};
        const hideable = Boolean(child.properties?.hidden);
        return (
          <SectionCard
            key={key}
            title={labelOf(key)}
            isOpen={open.has(key)}
            onToggle={() => onToggle(key)}
            errorCount={errorsUnder(errors, key)}
            hidden={hideable ? section.hidden === true : undefined}
            onHiddenChange={
              hideable
                ? (hidden) => {
                    const next = { ...section };
                    if (hidden) next.hidden = true;
                    else delete next.hidden;
                    set(key, next);
                  }
                : undefined
            }
          >
            <ObjectFields
              schema={child}
              value={section}
              onChange={(next) => set(key, next)}
              path={key}
              errors={errors}
            />
          </SectionCard>
        );
      })}
    </div>
  );
}

function SectionCard({
  title,
  isOpen,
  onToggle,
  errorCount,
  hidden,
  onHiddenChange,
  children,
}: {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  errorCount: number;
  hidden?: boolean | undefined;
  onHiddenChange?: ((hidden: boolean) => void) | undefined;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        'rounded-tile bg-surface border transition-colors duration-300',
        errorCount ? 'border-danger/50' : 'border-line',
      )}
    >
      <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          className="flex min-h-9 min-w-0 flex-1 items-center gap-3 text-left"
        >
          <ChevronDown
            size={18}
            className={cn(
              'text-ink-muted ease-gentle shrink-0 transition-transform duration-300',
              isOpen ? 'rotate-0' : '-rotate-90',
            )}
            aria-hidden="true"
          />
          <span className={cn('truncate font-semibold', hidden && 'text-ink-muted')}>{title}</span>
          {hidden ? <Badge>Đang ẩn</Badge> : null}
          {errorCount ? <Badge tone="red">{errorCount} lỗi</Badge> : null}
        </button>
        {onHiddenChange ? (
          <Toggle
            label="Hiển thị"
            checked={!hidden}
            onChange={(visible) => onHiddenChange(!visible)}
            className="text-ink-soft gap-2 [&>span]:hidden sm:[&>span]:grid"
          />
        ) : null}
      </div>
      {isOpen ? (
        <div className="border-line grid gap-4 border-t px-4 py-5 sm:px-5">{children}</div>
      ) : null}
    </section>
  );
}

function ObjectFields({
  schema,
  value,
  onChange,
  path,
  errors,
}: {
  schema: Schema;
  value: Record<string, Value>;
  onChange: (value: Record<string, Value>) => void;
  path: string;
  errors: Errors;
}) {
  const required = new Set(schema.required ?? []);
  return (
    <>
      {Object.entries(schema.properties ?? {})
        .filter(([key]) => key !== 'hidden')
        .map(([key, child]) => (
          <Node
            key={key}
            name={key}
            schema={child}
            value={value?.[key]}
            onChange={(next) => {
              const copy = { ...value };
              if (next === undefined) delete copy[key];
              else copy[key] = next;
              onChange(copy);
            }}
            path={`${path}.${key}`}
            required={required.has(key)}
            errors={errors}
          />
        ))}
    </>
  );
}

function Node({
  name,
  schema,
  value,
  onChange,
  path,
  required,
  errors,
  label = labelOf(name),
}: {
  name: string;
  schema: Schema;
  value: Value;
  onChange: (value: Value) => void;
  path: string;
  required: boolean;
  errors: Errors;
  label?: string;
}) {
  const error = errors[path];

  if (schema.type === 'string') {
    const text = typeof value === 'string' ? value : '';
    if (name === 'featuredPostId')
      return (
        <AsyncRecordSelect
          label={label}
          endpoint="/admin/posts"
          toOption={postOption}
          value={text}
          onChange={(id) => onChange(id ?? undefined)}
          error={error}
        />
      );
    if (name === 'image')
      return <ImageField label={label} value={text} onChange={onChange} error={error} />;
    if (longTextKeys.has(name))
      return (
        <TextArea
          label={label}
          value={text}
          onChange={onChange}
          error={error}
          required={required}
          rows={name === 'content' ? 14 : 3}
        />
      );
    return (
      <TextField label={label} value={text} onChange={onChange} error={error} required={required} />
    );
  }

  if (schema.type === 'integer' || schema.type === 'number')
    return (
      <NumberField
        label={label}
        value={typeof value === 'number' ? value : ''}
        onChange={(next) => onChange(next === '' ? undefined : next)}
        min={schema.minimum}
        max={schema.maximum}
        error={error}
        required={required}
      />
    );

  if (schema.type === 'boolean')
    return <Toggle label={label} checked={value === true} onChange={onChange} />;

  if (isLink(schema))
    return (
      <LinkEditor
        label={label}
        value={value}
        onChange={onChange}
        required={required}
        path={path}
        errors={errors}
      />
    );

  if (schema.type === 'object')
    return (
      <fieldset className="border-line grid gap-4 rounded-lg border p-4">
        <legend className="text-micro text-ink-soft px-1 font-semibold">{label}</legend>
        <ObjectFields
          schema={schema}
          value={value ?? {}}
          onChange={onChange}
          path={path}
          errors={errors}
        />
      </fieldset>
    );

  if (schema.type === 'array' && schema.items) {
    const items: Value[] = Array.isArray(value) ? value : [];
    const itemSchema = schema.items;
    const itemLabel = itemLabels[name] ?? 'Mục';
    if (itemSchema.type === 'string')
      return (
        <ListField
          label={label}
          itemLabel={itemLabel}
          items={items}
          onChange={onChange}
          min={schema.minItems}
          max={schema.maxItems}
          error={error}
          inline
          create={() => ''}
          render={(item, update, index) =>
            longTextKeys.has(name) ? (
              <textarea
                aria-label={`${itemLabel} ${index + 1}`}
                value={item}
                rows={3}
                onChange={(event) => update(event.target.value)}
                aria-invalid={errors[`${path}.${index}`] ? true : undefined}
                className={cn(
                  inputClass,
                  '[field-sizing:content] min-h-20 resize-y leading-relaxed',
                )}
              />
            ) : (
              <input
                aria-label={`${itemLabel} ${index + 1}`}
                value={item}
                onChange={(event) => update(event.target.value)}
                aria-invalid={errors[`${path}.${index}`] ? true : undefined}
                className={inputClass}
              />
            )
          }
        />
      );
    if (isLink(itemSchema))
      return (
        <ListField
          label={label}
          itemLabel={itemLabel}
          items={items}
          onChange={onChange}
          min={schema.minItems}
          max={schema.maxItems}
          error={error}
          inline
          create={() => ({ label: '', href: '' })}
          render={(item, update, index) => (
            <LinkInputs value={item} onChange={update} path={`${path}.${index}`} errors={errors} />
          )}
        />
      );
    return (
      <ListField
        label={label}
        itemLabel={itemLabel}
        items={items}
        onChange={onChange}
        min={schema.minItems}
        max={schema.maxItems}
        error={error}
        create={() => blank(itemSchema)}
        render={(item, update, index) => (
          <ObjectFields
            schema={itemSchema}
            value={item}
            onChange={update}
            path={`${path}.${index}`}
            errors={errors}
          />
        )}
      />
    );
  }

  return null;
}

/** Optional link: added or removed as a whole. */
function LinkEditor({
  label,
  value,
  onChange,
  required,
  path,
  errors,
}: {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  required: boolean;
  path: string;
  errors: Errors;
}) {
  if (!value && !required)
    return (
      <div className="grid gap-1.5">
        <span className="text-micro text-ink-soft font-semibold">{label}</span>
        <button
          type="button"
          onClick={() => onChange({ label: '', href: '' })}
          className="text-small text-brand-800 hover:bg-brand-50 flex w-fit items-center gap-1.5 rounded-lg px-2 py-1.5 font-semibold transition-colors duration-300"
        >
          <Plus size={15} aria-hidden="true" />
          Thêm liên kết
        </button>
      </div>
    );
  return (
    <div className="grid gap-1.5">
      <span className="text-micro text-ink-soft font-semibold">{label}</span>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <LinkInputs value={value ?? {}} onChange={onChange} path={path} errors={errors} />
        </div>
        {required ? null : (
          <IconButton label="Bỏ liên kết" onClick={() => onChange(undefined)} className="mt-0.5">
            <X size={15} aria-hidden="true" />
          </IconButton>
        )}
      </div>
    </div>
  );
}

function LinkInputs({
  value,
  onChange,
  path,
  errors,
}: {
  value: { label?: string; href?: string };
  onChange: (value: { label: string; href: string }) => void;
  path: string;
  errors: Errors;
}) {
  const current = { label: value?.label ?? '', href: value?.href ?? '' };
  const error = errors[`${path}.label`] ?? errors[`${path}.href`];
  return (
    <div className="grid gap-1">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <input
          aria-label="Chữ trên nút"
          placeholder="Chữ"
          value={current.label}
          aria-invalid={errors[`${path}.label`] ? true : undefined}
          onChange={(event) => onChange({ ...current, label: event.target.value })}
          className={inputClass}
        />
        <input
          aria-label="Đường dẫn"
          placeholder="/duong-dan"
          value={current.href}
          aria-invalid={errors[`${path}.href`] ? true : undefined}
          onChange={(event) => onChange({ ...current, href: event.target.value })}
          className={cn(inputClass, 'font-mono text-[0.8125rem]')}
        />
      </div>
      {error ? <p className="text-micro text-danger">{error}</p> : null}
    </div>
  );
}

/** Keeps track of which section cards are expanded. */
export function useOpenSections(initial: string[] = []) {
  const [open, setOpen] = useState(() => new Set(initial));
  const toggle = (key: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const openAll = (keys: string[]) => setOpen((current) => new Set([...current, ...keys]));
  return { open, toggle, openAll };
}
