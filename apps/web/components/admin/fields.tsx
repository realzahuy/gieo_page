'use client';

import { useId, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { cn } from '@gieo/ui';
import { ImageUrlInput } from '@/components/image-url-input';
import { RequiredMark } from '@/client/components/forms/required-mark';
import { SelectControl } from '@/client/components/forms/select-control';
import { IconButton } from './ui';

export const inputClass =
  'w-full min-h-11 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-small text-ink outline-none transition-[border-color,box-shadow] duration-300 placeholder:text-ink-muted hover:border-line-strong focus:border-brand-600 focus:shadow-[0_0_0_3px_rgb(112_183_126/0.25)] disabled:bg-canvas disabled:text-ink-muted aria-invalid:border-danger';

/** Label + control + optional hint or error. */
export function Field({
  label,
  hint,
  error,
  required,
  children,
  id,
  className,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  children: ReactNode;
  id?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <label htmlFor={id} className="text-micro text-ink-soft font-semibold">
        {label}
        {required ? <RequiredMark /> : null}
      </label>
      {children}
      {error ? (
        <p className="text-micro text-danger">{error}</p>
      ) : hint ? (
        <p className="text-micro text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
}

type Common = {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  required?: boolean | undefined;
  name?: string | undefined;
  className?: string | undefined;
};

export function TextField({
  label,
  hint,
  error,
  required,
  name,
  className,
  value,
  onChange,
  placeholder,
  disabled,
  readOnly,
  autoComplete,
  type = 'text',
}: Common & {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  readOnly?: boolean | undefined;
  type?: 'text' | 'url' | 'email' | 'password' | 'datetime-local' | 'date';
  autoComplete?: string | undefined;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      id={id}
      className={className}
    >
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={error ? true : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </Field>
  );
}

export function TextArea({
  label,
  hint,
  error,
  required,
  name,
  className,
  value,
  onChange,
  rows = 3,
  readOnly,
}: Common & {
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  readOnly?: boolean | undefined;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      id={id}
      className={className}
    >
      <textarea
        id={id}
        name={name}
        value={value}
        rows={rows}
        readOnly={readOnly}
        required={required}
        aria-invalid={error ? true : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={cn(inputClass, '[field-sizing:content] min-h-20 resize-y leading-relaxed')}
      />
    </Field>
  );
}

export function NumberField({
  label,
  hint,
  error,
  required,
  name,
  className,
  value,
  onChange,
  min,
  max,
}: Common & {
  value: number | '';
  onChange: (value: number | '') => void;
  min?: number | undefined;
  max?: number | undefined;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      id={id}
      className={className}
    >
      <input
        id={id}
        name={name}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        aria-invalid={error ? true : undefined}
        onChange={(event) => onChange(event.target.value === '' ? '' : Number(event.target.value))}
        className={cn(inputClass, 'max-w-40')}
      />
    </Field>
  );
}

export function SelectField({
  label,
  hint,
  error,
  required,
  name,
  className,
  value,
  onChange,
  options,
  placeholder = 'Chọn',
}: Common & {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      id={id}
      className={className}
    >
      <SelectControl
        id={id}
        name={name}
        value={value}
        required={required}
        aria-invalid={error ? true : undefined}
        onValueChange={onChange}
        options={[{ value: '', label: placeholder }, ...options]}
      />
    </Field>
  );
}

/** On/off switch. */
export function Toggle({
  label,
  checked,
  onChange,
  hint,
  className,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <label className={cn('flex cursor-pointer items-center justify-between gap-4', className)}>
      <span className="grid">
        <span className="text-small font-medium">{label}</span>
        {hint ? <span className="text-micro text-ink-muted">{hint}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300',
          checked ? 'bg-brand-600' : 'bg-line-strong',
        )}
      >
        <span
          className={cn(
            'ease-gentle bg-surface absolute top-0.5 left-0.5 size-5 rounded-full shadow transition-transform duration-300',
            checked && 'translate-x-5',
          )}
        />
      </button>
    </label>
  );
}

export function ImageField({
  label,
  hint,
  error,
  required,
  name,
  className,
  value,
  onChange,
  disabled,
}: Common & { value: string; onChange: (value: string) => void; disabled?: boolean | undefined }) {
  const id = useId();
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      required={required}
      id={id}
      className={className}
    >
      <ImageUrlInput
        id={id}
        name={name}
        label={label}
        value={value}
        required={required}
        disabled={disabled}
        invalid={Boolean(error)}
        inputClassName={inputClass}
        onChange={onChange}
      />
    </Field>
  );
}

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <Field label={label} id={id}>
      <div className="flex items-center gap-3">
        <input
          type="color"
          aria-label={label}
          value={/^#[0-9a-f]{6}$/iu.test(value) ? value : '#000000'}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="border-line bg-surface size-10 shrink-0 cursor-pointer rounded-lg border p-1"
        />
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(inputClass, 'font-mono uppercase')}
        />
      </div>
    </Field>
  );
}

/**
 * Repeatable entries (buttons, cards, paragraphs…): add, remove and reorder.
 * `render` draws one entry; `create` builds a blank one.
 */
export function ListField<T>({
  label,
  itemLabel,
  items,
  onChange,
  render,
  create,
  min = 0,
  max,
  error,
  inline = false,
}: {
  label: string;
  itemLabel: string;
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, update: (item: T) => void, index: number) => ReactNode;
  create: () => T;
  min?: number | undefined;
  max?: number | undefined;
  error?: string | undefined;
  /** Compact rows (single inputs) instead of cards. */
  inline?: boolean;
}) {
  const move = (from: number, to: number) => {
    const next = [...items];
    const [entry] = next.splice(from, 1);
    next.splice(to, 0, entry as T);
    onChange(next);
  };
  const canAdd = max === undefined || items.length < max;
  return (
    <fieldset className="grid gap-2">
      <legend className="text-micro text-ink-soft mb-1.5 flex w-full items-center justify-between font-semibold">
        <span>
          {label}
          <span className="text-ink-muted font-normal"> · {items.length}</span>
        </span>
      </legend>
      {items.map((item, index) => (
        <div
          key={index}
          className={cn(
            'group/item flex gap-2',
            inline
              ? 'items-start'
              : 'border-line rounded-tile bg-canvas/60 items-start border p-3 sm:p-4',
          )}
        >
          <div className="grid min-w-0 flex-1 gap-3">
            {inline ? null : (
              <p className="text-micro text-ink-muted font-semibold">
                {itemLabel} {index + 1}
              </p>
            )}
            {render(
              item,
              (next) => onChange(items.map((entry, i) => (i === index ? next : entry))),
              index,
            )}
          </div>
          <div className={cn('flex shrink-0', inline ? 'items-center pt-0.5' : 'flex-col')}>
            <IconButton label="Lên" disabled={index === 0} onClick={() => move(index, index - 1)}>
              <ArrowUp size={15} aria-hidden="true" />
            </IconButton>
            <IconButton
              label="Xuống"
              disabled={index === items.length - 1}
              onClick={() => move(index, index + 1)}
            >
              <ArrowDown size={15} aria-hidden="true" />
            </IconButton>
            <IconButton
              label="Xóa"
              disabled={items.length <= min}
              onClick={() => onChange(items.filter((_, i) => i !== index))}
              className="hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 size={15} aria-hidden="true" />
            </IconButton>
          </div>
        </div>
      ))}
      {error ? <p className="text-micro text-danger">{error}</p> : null}
      {canAdd ? (
        <button
          type="button"
          onClick={() => onChange([...items, create()])}
          className="border-line-strong text-small text-brand-800 hover:border-brand-600 hover:bg-brand-50 flex min-h-10 items-center justify-center gap-2 rounded-lg border border-dashed font-semibold transition-colors duration-300"
        >
          <Plus size={16} aria-hidden="true" />
          Thêm {itemLabel.toLowerCase()}
        </button>
      ) : null}
    </fieldset>
  );
}
