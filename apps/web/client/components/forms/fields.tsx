import {
  useId,
  type ComponentProps,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@gieo/ui';
import { RequiredMark } from './required-mark';
import { SelectControl } from './select-control';

type Common = {
  label: string;
  hint?: string | undefined;
  /** Validation message shown under the field; also marks it invalid for assistive tech. */
  error?: string | undefined;
  className?: string | undefined;
};

const labelClass = 'text-small font-semibold text-ink';
/* Validation feedback only after the visitor has interacted with the field (:user-invalid). */
const control =
  'w-full min-h-13 rounded-lg border border-line-strong bg-white px-4 py-3.5 text-base text-ink transition-[border-color,box-shadow,background-color] duration-300 placeholder:text-[#7c8d87] hover:border-ink-muted focus:border-brand-600 focus:shadow-[0_0_0_4px_rgb(0_127_104/0.16)] focus:outline-none user-invalid:border-danger user-invalid:bg-danger-soft aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger-soft/60 aria-[invalid=true]:focus:shadow-[0_0_0_4px_rgb(179_38_30/0.14)]';

function Label({
  id,
  label,
  required,
}: {
  id: string;
  label: string;
  required?: boolean | undefined;
}) {
  return (
    <label htmlFor={id} className={labelClass}>
      {label}
      {required ? <RequiredMark /> : null}
    </label>
  );
}

function Hint({ id, hint }: { id: string; hint?: string | undefined }) {
  return hint ? (
    <p id={id} className="text-micro text-ink-muted">
      {hint}
    </p>
  ) : null;
}

function FieldError({ id, error }: { id: string; error?: string | undefined }) {
  return error ? (
    <p id={id} className="text-micro text-danger font-medium">
      {error}
    </p>
  ) : null;
}

/** `aria-describedby` for a field: its hint and, while invalid, its error message. */
function describedBy(id: string, hint?: string, error?: string) {
  return (
    [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined
  );
}

export function TextField({
  label,
  hint,
  error,
  className,
  ...props
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={cn('grid content-start gap-2', className)}>
      <Label id={id} label={label} required={props.required} />
      <input
        id={id}
        className={control}
        aria-describedby={describedBy(id, hint, error)}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      <FieldError id={`${id}-error`} error={error} />
      <Hint id={`${id}-hint`} hint={hint} />
    </div>
  );
}

export function TextArea({
  label,
  hint,
  error,
  className,
  ...props
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div className={cn('grid content-start gap-2', className)}>
      <Label id={id} label={label} required={props.required} />
      <textarea
        id={id}
        className={cn(control, 'min-h-40 resize-y')}
        aria-describedby={describedBy(id, hint, error)}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      <FieldError id={`${id}-error`} error={error} />
      <Hint id={`${id}-hint`} hint={hint} />
    </div>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  options,
  ...props
}: Common & Omit<ComponentProps<typeof SelectControl>, 'id' | 'options'> & { options: string[] }) {
  const id = useId();
  return (
    <div className={cn('grid content-start gap-2', className)}>
      <Label id={id} label={label} required={props.required} />
      <SelectControl
        id={id}
        tall
        aria-describedby={describedBy(id, hint, error)}
        aria-invalid={error ? true : undefined}
        options={options.map((option) => ({ value: option, label: option }))}
        {...props}
      />
      <FieldError id={`${id}-error`} error={error} />
      <Hint id={`${id}-hint`} hint={hint} />
    </div>
  );
}

/** Choice chips backed by native radio inputs (keyboard and screen-reader friendly). */
export function ChoiceGroup({
  legend,
  name,
  options,
  defaultValue,
  required,
  error,
  onChange,
}: {
  legend: string;
  name: string;
  options: string[];
  defaultValue?: string | undefined;
  required?: boolean | undefined;
  /** Validation message shown under the chips. */
  error?: string | undefined;
  onChange?: ((event: React.ChangeEvent<HTMLInputElement>) => void) | undefined;
}) {
  const id = useId();
  return (
    <fieldset
      className="grid gap-3"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className={labelClass}>
        {legend}
        {required ? <RequiredMark /> : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option}
              defaultChecked={option === defaultValue}
              required={required}
              onChange={onChange}
              className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0"
            />
            <span className="border-line-strong text-small peer-hover:border-brand-600 peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-focus-visible:outline-focus inline-flex min-h-11 items-center rounded-full border bg-white px-4 transition-colors duration-300 peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2">
              {option}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={`${id}-error`} error={error} />
    </fieldset>
  );
}

export function Checkbox({
  name,
  required,
  error,
  onChange,
  children,
}: {
  name: string;
  required?: boolean | undefined;
  /** Validation message shown under the box. */
  error?: string | undefined;
  onChange?: ((event: React.ChangeEvent<HTMLInputElement>) => void) | undefined;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <label className="text-small text-ink-soft relative grid cursor-pointer grid-cols-[1.5rem_1fr] items-start gap-3">
        <input
          type="checkbox"
          name={name}
          required={required}
          onChange={onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="peer absolute top-0 left-0 m-0 size-6 cursor-pointer opacity-0"
        />
        <span
          className="peer-aria-[invalid=true]:border-danger border-ink-muted peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-focus-visible:outline-focus grid size-6 place-items-center rounded-md border-[1.5px] bg-white transition-colors duration-300 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 after:-mt-0.5 after:h-3 after:w-1.5 after:scale-0 after:rotate-45 after:border-r-2 after:border-b-2 after:border-white after:transition-transform after:duration-300 peer-checked:after:scale-100"
          aria-hidden="true"
        />
        <span>{children}</span>
      </label>
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}

/** Hidden honeypot field; bots fill it, the API rejects the submission. */
export function Honeypot() {
  return (
    <input
      className="absolute -left-[9999px] size-px opacity-0"
      name="website"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
    />
  );
}

export function FormMessage({
  tone,
  children,
}: {
  tone: 'error' | 'success';
  children: ReactNode;
}) {
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;
  return (
    <div
      className={cn(
        'rounded-tile text-small grid grid-cols-[auto_1fr] items-start gap-3 p-4 motion-safe:animate-[rise-in_500ms_var(--ease-gentle)]',
        tone === 'error' ? 'bg-danger-soft text-danger' : 'bg-brand-100 text-brand-900',
      )}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon size={20} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
