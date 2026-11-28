'use client';

import { useEffect, useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { formatDate } from '@/lib/format';

export function SecurityPanel() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      const [sessionData, requestData] = await Promise.all([
        api<any[]>('/auth/sessions'),
        api<any[]>('/portal/privacy-requests'),
      ]);
      setSessions(sessionData);
      setRequests(requestData);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể tải dữ liệu bảo mật.');
    }
  }
  useEffect(() => {
    void load();
  }, []);

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setMessage('');
    setError('');
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({
          currentPassword: values.get('currentPassword'),
          newPassword: values.get('newPassword'),
        }),
      });
      event.currentTarget.reset();
      setMessage('Mật khẩu đã đổi. Các phiên khác đã được thu hồi.');
      await load();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể đổi mật khẩu.');
    }
  }

  async function privacyRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setError('');
    try {
      await api('/portal/privacy-requests', {
        method: 'POST',
        body: JSON.stringify({ type: values.get('type'), note: values.get('note') || undefined }),
      });
      event.currentTarget.reset();
      setMessage('Yêu cầu dữ liệu đã được ghi nhận.');
      await load();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể gửi yêu cầu.');
    }
  }

  return (
    <div className="space-y-10">
      <section className="hairline grid gap-8 border-t pt-8 lg:grid-cols-2">
        <form className="grid content-start gap-4" onSubmit={changePassword}>
          <h2 className="text-xl font-semibold">Đổi mật khẩu</h2>
          <label className="form-field">
            <span className="form-label">Mật khẩu hiện tại</span>
            <input
              className="form-input"
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              required
            />
          </label>
          <label className="form-field">
            <span className="form-label">Mật khẩu mới</span>
            <input
              className="form-input"
              type="password"
              name="newPassword"
              autoComplete="new-password"
              minLength={12}
              required
            />
          </label>
          <Button type="submit">Đổi mật khẩu</Button>
        </form>
        <form className="grid content-start gap-4" onSubmit={privacyRequest}>
          <h2 className="text-xl font-semibold">Yêu cầu dữ liệu cá nhân</h2>
          <select className="form-select" name="type">
            <option value="ACCESS">Yêu cầu truy cập</option>
            <option value="CORRECTION">Yêu cầu chỉnh sửa</option>
            <option value="EXPORT">Yêu cầu xuất dữ liệu</option>
            <option value="DELETION">Yêu cầu xóa dữ liệu</option>
          </select>
          <textarea
            className="form-textarea"
            name="note"
            placeholder="Thông tin bổ sung (không bắt buộc)"
            maxLength={3000}
          />
          <Button variant="secondary" type="submit">
            Gửi yêu cầu
          </Button>
        </form>
      </section>
      {error ? <p className="form-error">{error}</p> : null}
      {message ? <p className="form-success">{message}</p> : null}
      <section className="hairline border-t pt-8">
        <h2 className="text-xl font-semibold">Phiên đăng nhập</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Thiết bị / IP</th>
                <th>Hoạt động</th>
                <th>Hết hạn</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td>
                    {session.userAgent ?? 'Không rõ'}
                    <br />
                    <span className="text-muted text-xs">{session.ip}</span>
                  </td>
                  <td>
                    {formatDate(session.lastSeenAt, true)}
                    {session.current ? <span className="text-primary ml-2">Hiện tại</span> : null}
                  </td>
                  <td>{formatDate(session.expiresAt, true)}</td>
                  <td>
                    {!session.current ? (
                      <Button
                        variant="ghost"
                        onClick={async () => {
                          await api(`/auth/sessions/${session.id}`, { method: 'DELETE' });
                          await load();
                        }}
                      >
                        Thu hồi
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="hairline border-t pt-8">
        <h2 className="text-xl font-semibold">Yêu cầu dữ liệu đã gửi</h2>
        {requests.length ? (
          <ul className="mt-4 space-y-3">
            {requests.map((request) => (
              <li className="hairline border bg-white p-4 text-sm" key={request.id}>
                <strong>{request.type}</strong> · {request.status}
                <br />
                <span className="text-muted">
                  {formatDate(request.createdAt, true)} · {request.note}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted mt-3 text-sm">Chưa có yêu cầu nào.</p>
        )}
      </section>
    </div>
  );
}
