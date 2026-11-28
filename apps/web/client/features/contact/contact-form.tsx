'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/client/components/ui/button';
import {
  Checkbox,
  FormMessage,
  Honeypot,
  SelectField,
  TextArea,
  TextField,
} from '@/client/components/forms/fields';

type State =
  | { status: 'idle' | 'pending' }
  | { status: 'error'; message: string }
  | { status: 'success'; code: string };

export function ContactForm({
  needs,
  successMessage,
  initialNeed,
  privacyHref,
}: {
  needs: string[];
  successMessage: string;
  initialNeed?: string | undefined;
  privacyHref?: string | undefined;
}) {
  const [state, setState] = useState<State>({ status: 'idle' });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setState({ status: 'pending' });
    try {
      const result = await api<{ code: string }>('/public/contacts', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.get('fullName'),
          organization: values.get('organization') || undefined,
          email: values.get('email'),
          phone: values.get('phone') || undefined,
          needType: values.get('needType'),
          message: values.get('message'),
          consent: values.get('consent') === 'on',
          website: values.get('website') || undefined,
        }),
      });
      form.reset();
      setState({ status: 'success', code: result.code });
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
    <form className="grid gap-5" onSubmit={submit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Họ tên" name="fullName" required maxLength={120} autoComplete="name" />
        <TextField
          label="Đơn vị / tổ chức"
          name="organization"
          maxLength={160}
          autoComplete="organization"
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Email" name="email" type="email" required autoComplete="email" />
        <TextField label="Điện thoại" name="phone" type="tel" maxLength={32} autoComplete="tel" />
      </div>
      <SelectField
        label="Nhu cầu"
        name="needType"
        required
        options={needs}
        defaultValue={initialNeed ?? needs[0]}
      />
      <TextArea
        label="Nội dung chi tiết"
        name="message"
        required
        minLength={10}
        maxLength={4000}
        hint="Tối thiểu 10 ký tự. Hãy chia sẻ mục tiêu, thời gian dự kiến và cách GIEO có thể đồng hành."
      />
      <Honeypot />
      <Checkbox name="consent" required>
        Tôi đồng ý để GIEO xử lý thông tin nhằm tiếp nhận và phản hồi yêu cầu này
        {privacyHref ? (
          <>
            {' '}
            theo{' '}
            <Link href={privacyHref} className="text-brand-800 underline underline-offset-[0.2em]">
              Chính sách bảo mật
            </Link>
          </>
        ) : null}
        .
      </Checkbox>

      {state.status === 'error' ? <FormMessage tone="error">{state.message}</FormMessage> : null}
      {state.status === 'success' ? (
        <FormMessage tone="success">
          {successMessage} Mã yêu cầu: <strong>{state.code}</strong>.
        </FormMessage>
      ) : null}

      <div className="flex flex-wrap items-center gap-4 pt-3">
        <Button type="submit" size="lg" loading={state.status === 'pending'}>
          Gửi thông tin kết nối
        </Button>
        <p className="text-micro text-ink-muted">Trường có dấu * là bắt buộc.</p>
      </div>
    </form>
  );
}
