'use client';

import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/client/components/ui/button';
import {
  Checkbox,
  FormMessage,
  Honeypot,
  TextArea,
  TextField,
} from '@/client/components/forms/fields';
import { check } from '@/client/lib/validation';

type State = { status: 'idle' | 'pending' | 'success' } | { status: 'error'; message: string };

type Field = 'fullName' | 'email' | 'message' | 'consent';
type Errors = Partial<Record<Field, string | undefined>>;

/** Checks every field of the form and returns the messages of the invalid ones. */
function validate(values: FormData): Errors {
  const text = (name: string) => String(values.get(name) ?? '');
  const errors: Errors = {
    fullName: check.fullName(text('fullName')),
    email: check.email(text('email')),
    message: check.message(text('message')),
    consent:
      values.get('consent') === 'on' ? undefined : 'Vui lòng đồng ý để GIEO xử lý thông tin.',
  };
  return Object.fromEntries(Object.entries(errors).filter(([, value]) => value)) as Errors;
}

/**
 * Contact form. Each field is checked when the visitor leaves it and again on submit;
 * messages appear under the field and focus moves to the first invalid one.
 */
export function ContactForm({ successMessage }: { successMessage: string }) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const [errors, setErrors] = useState<Errors>({});

  /** Re-checks one field of the contact form (on blur, or on change once it shows an error). */
  function recheck(field: Field, form: HTMLFormElement | null) {
    if (!form) return;
    const message = validate(new FormData(form))[field];
    setErrors((current) => ({ ...current, [field]: message }));
  }
  type FieldEvent = { currentTarget: { form: HTMLFormElement | null } };
  const onBlur = (field: Field) => (event: FieldEvent) => recheck(field, event.currentTarget.form);
  const onChange = (field: Field) => (event: FieldEvent) => {
    if (errors[field]) recheck(field, event.currentTarget.form);
  };
  const handlers = (field: Field) => ({
    error: errors[field],
    onBlur: onBlur(field),
    onChange: onChange(field),
  });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const found = validate(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setState({ status: 'pending' });
    try {
      await api('/public/contacts', {
        method: 'POST',
        body: JSON.stringify({
          fullName: String(values.get('fullName')).trim(),
          email: String(values.get('email')).trim(),
          message: String(values.get('message')).trim(),
          consent: true,
          website: values.get('website') || undefined,
        }),
      });
      form.reset();
      setState({ status: 'success' });
    } catch (reason) {
      setState({
        status: 'error',
        message:
          reason instanceof ApiError
            ? reason.message
            : 'Không thể gửi thông tin. Vui lòng thử lại.',
      });
    }
  }

  return (
    <form className="grid gap-5" onSubmit={submit} noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Họ tên"
          name="fullName"
          required
          maxLength={120}
          autoComplete="name"
          {...handlers('fullName')}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
          {...handlers('email')}
        />
      </div>
      <TextArea
        label="Nội dung chi tiết"
        name="message"
        required
        maxLength={4000}
        {...handlers('message')}
      />
      <Honeypot />
      <Checkbox name="consent" required error={errors.consent} onChange={onChange('consent')}>
        Tôi đồng ý để GIEO xử lý thông tin nhằm tiếp nhận và phản hồi yêu cầu này.
      </Checkbox>

      {state.status === 'error' ? <FormMessage tone="error">{state.message}</FormMessage> : null}
      {state.status === 'success' ? (
        <FormMessage tone="success">{successMessage}</FormMessage>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-4 pt-3">
        <Button type="submit" size="lg" loading={state.status === 'pending'}>
          Gửi thông tin kết nối
        </Button>
      </div>
    </form>
  );
}
