'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';

export function ProfileForm({ member }: { member: any }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const values = new FormData(event.currentTarget);
    try {
      await api('/portal/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: values.get('fullName'),
          phone: values.get('phone') || undefined,
          province: values.get('province') || undefined,
          organization: values.get('organization') || undefined,
          expertise: values.get('expertise') || undefined,
          publicBio: values.get('publicBio') || undefined,
          publicProfile: values.get('publicProfile') === 'on',
          avatarUrl: values.get('avatarUrl') || undefined,
        }),
      });
      setMessage('Hồ sơ đã được cập nhật.');
      router.refresh();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể cập nhật hồ sơ.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="form-field">
          <span className="form-label">Họ tên</span>
          <input
            className="form-input"
            name="fullName"
            defaultValue={member.user.fullName}
            required
          />
        </label>
        <label className="form-field">
          <span className="form-label">Email đăng nhập</span>
          <input className="form-input" value={member.user.email} disabled />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="form-field">
          <span className="form-label">Điện thoại</span>
          <input className="form-input" name="phone" defaultValue={member.phone ?? ''} />
        </label>
        <label className="form-field">
          <span className="form-label">Địa phương</span>
          <input className="form-input" name="province" defaultValue={member.province ?? ''} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="form-field">
          <span className="form-label">Trường / đơn vị</span>
          <input
            className="form-input"
            name="organization"
            defaultValue={member.organization ?? ''}
          />
        </label>
        <label className="form-field">
          <span className="form-label">Chuyên môn</span>
          <input className="form-input" name="expertise" defaultValue={member.expertise ?? ''} />
        </label>
      </div>
      <label className="form-field">
        <span className="form-label">Ảnh đại diện (URL media đã được duyệt)</span>
        <input
          className="form-input"
          name="avatarUrl"
          defaultValue={member.avatarUrl ?? ''}
          type="url"
        />
      </label>
      <label className="form-field">
        <span className="form-label">Giới thiệu công khai</span>
        <textarea
          className="form-textarea"
          name="publicBio"
          defaultValue={member.publicBio ?? ''}
          maxLength={3000}
        />
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input
          className="mt-1"
          type="checkbox"
          name="publicProfile"
          defaultChecked={member.publicProfile}
        />
        <span>
          Cho phép công khai hồ sơ sau khi được duyệt. Không bao giờ công khai email, điện thoại
          hoặc ngày sinh.
        </span>
      </label>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p className="form-success">{message}</p> : null}
      <Button className="justify-self-start" loading={pending} type="submit">
        Lưu thay đổi
      </Button>
    </form>
  );
}
