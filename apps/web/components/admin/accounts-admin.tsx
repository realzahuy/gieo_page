'use client';

import { useState, type FormEvent } from 'react';
import { Lock, LockOpen, Mail, Plus, X } from 'lucide-react';
import { cn } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { AsyncSelectField, type Option } from './async-select';
import { TextField } from './fields';
import {
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Empty,
  IconButton,
  Loading,
  Notice,
  Pagination,
  SearchBox,
  toast,
} from './ui';
import { useAdminData } from './use-admin-data';

type Role = { id: string; code: string; name: string };
type Assignment = { id: string; scopeType: string; role: Role };
type Account = {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  roles: Assignment[];
};

const scopeLabels: Record<string, string> = {
  PROJECT: 'một dự án',
  EVENT: 'một sự kiện',
  SELF: 'bản thân',
};

const rowGrid =
  'grid gap-x-6 gap-y-2 px-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_7rem_8.5rem] sm:items-center sm:px-5';

type Pending =
  | { kind: 'revoke'; account: Account; assignment: Assignment }
  | { kind: 'status'; account: Account }
  | { kind: 'invite'; account: Account };

/** Admin › Tài khoản: create accounts (there is no sign-up), give and take roles, lock them. */
export function AccountsAdmin() {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (query.trim()) params.set('q', query.trim());
  const { data, loading, error, reload } = useAdminData<{
    items: Account[];
    pagination: { totalPages: number };
  }>('/admin/access/users?' + params);
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState<Account | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);

  const accounts = data?.items ?? [];
  const pages = Math.max(1, data?.pagination.totalPages ?? 1);

  async function confirm() {
    if (!pending) return;
    setBusy(true);
    try {
      if (pending.kind === 'revoke') {
        await api(`/admin/access/assignments/${pending.assignment.id}`, { method: 'DELETE' });
        toast('Đã thu hồi vai trò');
      } else if (pending.kind === 'status') {
        await api(`/admin/access/users/${pending.account.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ isActive: !pending.account.isActive }),
        });
        toast(pending.account.isActive ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản');
      } else {
        await api(`/admin/access/users/${pending.account.id}/invite`, { method: 'POST' });
        toast('Đã gửi email đặt mật khẩu');
      }
      setPending(null);
      await reload();
    } catch (reason) {
      toast(reason instanceof ApiError ? reason.message : 'Không thực hiện được', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchBox
          onSearch={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="Tìm theo tên hoặc email"
        />
        <Button onClick={() => setCreating(true)}>
          <Plus size={16} aria-hidden="true" />
          Thêm tài khoản
        </Button>
      </div>
      <Notice>{error}</Notice>

      {loading ? (
        <Loading />
      ) : accounts.length ? (
        <div className="rounded-tile border-line bg-surface overflow-hidden border">
          <div
            aria-hidden="true"
            className={`${rowGrid} bg-canvas text-micro text-ink-soft border-line border-b py-3 font-semibold max-sm:hidden`}
          >
            <span>Tài khoản</span>
            <span>Vai trò</span>
            <span>Trạng thái</span>
            <span className="text-right">Thao tác</span>
          </div>
          <ul className="divide-line divide-y">
            {accounts.map((account) => (
              <li key={account.id} className={`${rowGrid} py-3.5`}>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{account.fullName}</p>
                  <p className="text-micro text-ink-muted truncate">{account.email}</p>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {account.roles.length ? (
                    account.roles.map((assignment) => (
                      <span
                        key={assignment.id}
                        className="bg-brand-50 text-brand-800 text-micro inline-flex max-w-full items-center gap-1 rounded-full py-0.5 pr-1 pl-2.5 font-semibold"
                      >
                        <span className="truncate">
                          {assignment.role.name}
                          {scopeLabels[assignment.scopeType]
                            ? ` · ${scopeLabels[assignment.scopeType]}`
                            : ''}
                        </span>
                        <button
                          type="button"
                          aria-label={`Thu hồi ${assignment.role.name}`}
                          onClick={() => setPending({ kind: 'revoke', account, assignment })}
                          className="hover:bg-brand-100 grid size-5 shrink-0 place-items-center rounded-full"
                        >
                          <X size={12} aria-hidden="true" />
                        </button>
                      </span>
                    ))
                  ) : (
                    <span className="text-micro text-ink-muted">Chưa có vai trò</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setAdding(account)}
                    className="text-micro text-brand-700 hover:text-brand-800 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold"
                  >
                    <Plus size={12} aria-hidden="true" />
                    Vai trò
                  </button>
                </div>
                <div>
                  <Badge tone={account.isActive ? 'green' : 'grey'}>
                    {account.isActive ? 'Hoạt động' : 'Đã khóa'}
                  </Badge>
                </div>
                <div className="flex gap-1 sm:justify-end">
                  <IconButton
                    label="Gửi lại email đặt mật khẩu"
                    title="Gửi lại email đặt mật khẩu"
                    onClick={() => setPending({ kind: 'invite', account })}
                  >
                    <Mail size={16} aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={account.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                    title={account.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                    onClick={() => setPending({ kind: 'status', account })}
                    className={cn(account.isActive && 'hover:bg-danger-soft hover:text-danger')}
                  >
                    {account.isActive ? (
                      <Lock size={16} aria-hidden="true" />
                    ) : (
                      <LockOpen size={16} aria-hidden="true" />
                    )}
                  </IconButton>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty title={query.trim() ? 'Không có kết quả' : 'Chưa có tài khoản'} />
      )}
      <Pagination page={page} pages={pages} onChange={setPage} disabled={loading} />

      {creating ? (
        <CreateAccount
          onClose={() => setCreating(false)}
          onCreated={async () => {
            setCreating(false);
            await reload();
          }}
        />
      ) : null}
      {adding ? (
        <AddRole
          account={adding}
          onClose={() => setAdding(null)}
          onAdded={async () => {
            setAdding(null);
            await reload();
          }}
        />
      ) : null}
      {pending ? (
        <ConfirmDialog
          {...confirmText(pending)}
          pending={busy}
          onConfirm={() => void confirm()}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </div>
  );
}

function confirmText(pending: Pending) {
  const name = pending.account.fullName;
  if (pending.kind === 'revoke')
    return {
      title: `Thu hồi vai trò ${pending.assignment.role.name}?`,
      description: `${name} sẽ bị đăng xuất và mất các quyền của vai trò này.`,
      confirmLabel: 'Thu hồi',
      danger: true,
    };
  if (pending.kind === 'status')
    return pending.account.isActive
      ? {
          title: `Khóa tài khoản ${name}?`,
          description: 'Tài khoản bị đăng xuất ngay và không đăng nhập được cho đến khi mở khóa.',
          confirmLabel: 'Khóa',
          danger: true,
        }
      : {
          title: `Mở khóa tài khoản ${name}?`,
          description: 'Tài khoản đăng nhập lại được bằng mật khẩu hiện có.',
          confirmLabel: 'Mở khóa',
        };
  return {
    title: 'Gửi lại email đặt mật khẩu?',
    description: `${pending.account.email} nhận link đặt mật khẩu mới (hiệu lực 72 giờ); link cũ hết hiệu lực.`,
    confirmLabel: 'Gửi',
  };
}

const PAGE_SIZE = 20;
/** Roles load a page at a time as the list scrolls, and can be searched. */
const ROLES_ENDPOINT = '/admin/access/roles';
const roleOption = (role: Role): Option => ({ value: role.code, label: role.name });

function CreateAccount({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Option | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!role) return;
    setPending(true);
    setError('');
    try {
      await api('/admin/access/users', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, roleCode: role.value }),
      });
      toast('Đã tạo tài khoản và gửi email đặt mật khẩu');
      await onCreated();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không tạo được tài khoản.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Drawer
      title="Thêm tài khoản"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            type="submit"
            form="create-account"
            loading={pending}
            disabled={!fullName.trim() || !email.trim() || !role}
          >
            Tạo tài khoản
          </Button>
        </>
      }
    >
      <form id="create-account" className="grid gap-4" onSubmit={submit}>
        <Notice>{error}</Notice>
        <TextField label="Họ tên" required value={fullName} onChange={setFullName} />
        <TextField label="Email" type="email" required value={email} onChange={setEmail} />
        <div className="grid gap-1.5">
          <AsyncSelectField
            label="Vai trò"
            required
            value={role}
            onChange={setRole}
            endpoint={ROLES_ENDPOINT}
            toOption={roleOption}
          />
          <p className="text-micro text-ink-muted">
            Áp dụng cho toàn website. Thêm vai trò khác sau khi tạo.
          </p>
        </div>
        <p className="text-small text-ink-muted">
          Người này nhận email có link tự đặt mật khẩu, hiệu lực 72 giờ.
        </p>
      </form>
    </Drawer>
  );
}

function AddRole({
  account,
  onClose,
  onAdded,
}: {
  account: Account;
  onClose: () => void;
  onAdded: () => Promise<void>;
}) {
  const [role, setRole] = useState<Option | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!role) return;
    setPending(true);
    setError('');
    try {
      await api('/admin/access/assign', {
        method: 'POST',
        body: JSON.stringify({ userId: account.id, roleCode: role.value, scopeType: 'GLOBAL' }),
      });
      toast('Đã thêm vai trò');
      await onAdded();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thêm được vai trò.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Drawer
      title="Thêm vai trò"
      subtitle={account.fullName}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" form="add-role" loading={pending} disabled={!role}>
            Thêm
          </Button>
        </>
      }
    >
      <form id="add-role" className="grid gap-4" onSubmit={submit}>
        <Notice>{error}</Notice>
        <div className="grid gap-1.5">
          <AsyncSelectField
            label="Vai trò"
            required
            value={role}
            onChange={setRole}
            endpoint={ROLES_ENDPOINT}
            toOption={roleOption}
          />
          <p className="text-micro text-ink-muted">
            Áp dụng cho toàn website. Tài khoản sẽ bị đăng xuất để nhận quyền mới.
          </p>
        </div>
      </form>
    </Drawer>
  );
}
