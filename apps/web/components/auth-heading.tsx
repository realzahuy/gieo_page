'use client';

import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@gieo/ui';
import { Field, inputClass } from './admin/fields';

/** Title block of an auth page: short title, one line of context. */
export function AuthHeading({
  title,
  description,
}: {
  title: string;
  description?: string | undefined;
}) {
  return (
    <div className="mb-8 grid gap-2">
      <h1 className="text-[clamp(1.75rem,1.5rem+1vw,2.25rem)] leading-tight font-bold tracking-[-0.025em]">
        {title}
      </h1>
      {description ? <p className="text-ink-muted">{description}</p> : null}
    </div>
  );
}

/** Uncontrolled text input for FormData-based auth forms. */
export function AuthInput({
  label,
  name,
  type = 'text',
  autoComplete,
  required = false,
  hint,
  minLength,
}: {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'tel';
  autoComplete?: string;
  required?: boolean;
  hint?: string;
  minLength?: number;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} required={required} id={id}>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        maxLength={160}
        className={cn(inputClass, 'min-h-12 text-base')}
      />
    </Field>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordInput({
  label = 'Mật khẩu',
  name = 'password',
  autoComplete = 'current-password',
  hint,
  minLength,
}: {
  label?: string;
  name?: string;
  autoComplete?: string;
  hint?: string;
  minLength?: number;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} hint={hint} required id={id}>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          className={cn(inputClass, 'min-h-12 pr-12 text-base')}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className="text-ink-muted hover:text-ink absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full transition-colors duration-300"
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
    </Field>
  );
}
