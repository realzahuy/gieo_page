'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { isStrongPassword, PASSWORD_HINT } from '@/lib/password';
import { TextField } from './fields';
import { Button, Loading, Notice, Panel, toast } from './ui';

type Me = { user: { fullName: string; email: string } };

/** The signed-in admin's own account: name and email, and the password. */
export function AccountAdmin() {
  const [me, setMe] = useState<Me['user'] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Me>('/auth/me')
      .then(({ user }) => setMe(user))
      .catch((reason: unknown) =>
        setError(reason instanceof ApiError ? reason.message : 'Không tải được tài khoản.'),
      );
  }, []);

  if (error) return <Notice>{error}</Notice>;
  if (!me) return <Loading rows={3} />;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <ProfileForm initial={me} onSaved={setMe} />
      <PasswordForm />
    </div>
  );
}

function ProfileForm({
  initial,
  onSaved,
}: {
  initial: Me['user'];
  onSaved: (user: Me['user']) => void;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initial.fullName);
  const [email, setEmail] = useState(initial.email);
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const emailChanged = email.trim().toLowerCase() !== initial.email;
  const dirty = fullName.trim() !== initial.fullName || emailChanged;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const user = await api<Me['user']>('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          email,
          ...(emailChanged ? { currentPassword: password } : {}),
        }),
      });
      onSaved(user);
      setPassword('');
      toast('Đã lưu');
      // The sidebar shows the name from the server.
      router.refresh();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không lưu được.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel className="p-5 sm:p-6">
      <form className="grid gap-4" onSubmit={submit}>
        <h2 className="font-semibold">Thông tin</h2>
        <Notice>{error}</Notice>
        <TextField
          label="Họ tên"
          required
          value={fullName}
          onChange={setFullName}
          autoComplete="name"
        />
        <TextField
          label="Email đăng nhập"
          type="email"
          required
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        {emailChanged ? (
          <TextField
            label="Mật khẩu hiện tại"
            type="password"
            required
            hint="Cần để đổi email."
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        ) : null}
        <div className="flex justify-end">
          <Button type="submit" loading={pending} disabled={!dirty}>
            Lưu
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const weak = next !== '' && !isStrongPassword(next);
  const mismatch = confirm !== '' && confirm !== next;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (weak || mismatch) return;
    setPending(true);
    setError('');
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      setCurrent('');
      setNext('');
      setConfirm('');
      toast('Đã đổi mật khẩu');
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không đổi được mật khẩu.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel className="p-5 sm:p-6">
      <form className="grid gap-4" onSubmit={submit}>
        <div className="grid gap-1">
          <h2 className="font-semibold">Mật khẩu</h2>
          <p className="text-small text-ink-muted">Các thiết bị khác sẽ bị đăng xuất.</p>
        </div>
        <Notice>{error}</Notice>
        <TextField
          label="Mật khẩu hiện tại"
          type="password"
          required
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
        />
        <TextField
          label="Mật khẩu mới"
          type="password"
          required
          value={next}
          onChange={setNext}
          autoComplete="new-password"
          error={weak ? PASSWORD_HINT : undefined}
          hint={PASSWORD_HINT}
        />
        <TextField
          label="Nhập lại mật khẩu mới"
          type="password"
          required
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          error={mismatch ? 'Chưa khớp với mật khẩu mới.' : undefined}
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            loading={pending}
            disabled={!current || !next || !confirm || weak || mismatch}
          >
            Đổi mật khẩu
          </Button>
        </div>
      </form>
    </Panel>
  );
}
