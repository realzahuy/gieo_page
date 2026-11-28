'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, EmptyState } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { AuthHeading } from './auth-heading';

export function RegisterForm({ open, legalPublished }: { open: boolean; legalPublished: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const result = await api<{ message: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: values.get('fullName'),
          email: values.get('email'),
          password: values.get('password'),
          phone: values.get('phone'),
          province: values.get('province'),
          organization: values.get('organization') || undefined,
          expertise: values.get('expertise') || undefined,
          desiredRole: values.get('desiredRole') || undefined,
          interests: values.getAll('interests'),
          skills: values.get('skills') || undefined,
          experience: values.get('experience') || undefined,
          motivation: values.get('motivation') || undefined,
          consent: values.get('consent') === 'on',
          publicProfile: values.get('publicProfile') === 'on',
        }),
      });
      setSuccess(result.message);
      form.reset();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể gửi hồ sơ.');
    } finally {
      setPending(false);
    }
  }

  if (!open)
    return (
      <>
        <AuthHeading
          eyebrow="THAM GIA GIEO"
          title="Đăng ký chưa được mở"
          description="Hệ thống chỉ tiếp nhận hồ sơ khi quy chế và chính sách xử lý dữ liệu đã được phê duyệt."
        />
        <EmptyState
          title="Cần hoàn tất điều kiện pháp lý"
          description="Trong thời gian chờ mở đăng ký, bạn vẫn có thể chia sẻ ý tưởng hoặc gửi lời kết nối tới GIEO."
          action={
            <Link href="/contact" className="button-link mt-5">
              Liên hệ với GIEO
            </Link>
          }
        />
      </>
    );
  return (
    <>
      <AuthHeading
        eyebrow="THAM GIA GIEO"
        title="Mỗi người là một hạt mầm"
        description="Chia sẻ thông tin tối thiểu để GIEO hiểu bạn quan tâm và muốn đóng góp điều gì."
      />
      <form className="grid gap-5" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="fullName" label="Họ tên" required />
          <Field name="email" label="Email" type="email" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="phone" label="Điện thoại" required />
          <Field name="province" label="Địa phương" required />
        </div>
        <label className="form-field">
          <span className="form-label">Mật khẩu *</span>
          <input
            className="form-input"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
          />
          <span className="form-hint">Tối thiểu 12 ký tự, có cả chữ và số.</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="organization" label="Trường / đơn vị" />
          <Field name="expertise" label="Ngành học / chuyên môn" />
        </div>
        <label className="form-field">
          <span className="form-label">Vai trò mong muốn</span>
          <select className="form-select" name="desiredRole" defaultValue="Thành viên">
            <option>Thành viên</option>
            <option>Tình nguyện viên</option>
            <option>Nòng cốt</option>
            <option>Chuyên gia / cố vấn</option>
          </select>
        </label>
        <fieldset>
          <legend className="form-label">Lĩnh vực quan tâm</legend>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {[
              'Di sản',
              'Nghệ thuật',
              'Giáo dục',
              'Môi trường',
              'Truyền thông',
              'Sự kiện',
              'Cộng đồng',
            ].map((interest) => (
              <label key={interest} className="flex items-center gap-2">
                <input type="checkbox" name="interests" value={interest} />
                {interest}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="form-field">
          <span className="form-label">Kỹ năng</span>
          <textarea className="form-textarea" name="skills" maxLength={2000} />
        </label>
        <label className="form-field">
          <span className="form-label">Kinh nghiệm</span>
          <textarea className="form-textarea" name="experience" maxLength={3000} />
        </label>
        <label className="form-field">
          <span className="form-label">Lý do tham gia</span>
          <textarea className="form-textarea" name="motivation" maxLength={3000} />
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input className="mt-1" type="checkbox" name="consent" required />
          <span>
            Tôi đã đọc{' '}
            {legalPublished ? (
              <Link className="text-primary underline" href="/privacy-policy">
                chính sách xử lý dữ liệu
              </Link>
            ) : (
              'thông báo xử lý dữ liệu'
            )}{' '}
            và đồng ý với mục đích xét duyệt hồ sơ.
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input className="mt-1" type="checkbox" name="publicProfile" />
          <span>
            Tôi cho phép GIEO công khai hồ sơ sau khi được duyệt. Tùy chọn này không tích sẵn.
          </span>
        </label>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="form-success" role="status">
            {success} Vui lòng kiểm tra hộp thư.
          </p>
        ) : null}
        <Button loading={pending} type="submit">
          Gửi hồ sơ tham gia
        </Button>
      </form>
    </>
  );
}

function Field({
  name,
  label,
  type = 'text',
  required = false,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="form-field">
      <span className="form-label">
        {label}
        {required ? ' *' : ''}
      </span>
      <input className="form-input" name={name} type={type} required={required} maxLength={160} />
    </label>
  );
}
