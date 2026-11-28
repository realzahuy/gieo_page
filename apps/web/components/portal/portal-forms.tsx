'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';

function useForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function run(action: () => Promise<unknown>, success: string) {
    setPending(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(success);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể xử lý yêu cầu.');
    } finally {
      setPending(false);
    }
  }
  return { pending, error, message, run };
}

export function ProjectApplicationForm({ projects }: { projects: any[] }) {
  const state = useForm();
  if (!projects.length)
    return <p className="text-muted text-sm">Hiện chưa có dự án công khai đang mở đăng ký.</p>;
  return (
    <form
      className="grid gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        await state.run(
          () =>
            api(`/portal/projects/${values.get('projectId')}/applications`, {
              method: 'POST',
              body: JSON.stringify({ motivation: values.get('motivation') }),
            }),
          'Nguyện vọng đã được gửi.',
        );
      }}
    >
      <select className="form-select" name="projectId" required>
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
      <textarea
        className="form-textarea"
        name="motivation"
        minLength={10}
        maxLength={3000}
        required
        placeholder="Bạn muốn đóng góp điều gì cho dự án?"
      />
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.message ? <p className="form-success">{state.message}</p> : null}
      <Button loading={state.pending} type="submit">
        Gửi nguyện vọng
      </Button>
    </form>
  );
}

export function TaskStatus({ task }: { task: any }) {
  const router = useRouter();
  return (
    <select
      className="form-select max-w-40"
      value={task.status}
      onChange={async (event) => {
        await api(`/portal/tasks/${task.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: event.target.value }),
        });
        router.refresh();
      }}
      aria-label={`Trạng thái ${task.title}`}
    >
      <option value="TODO">Cần làm</option>
      <option value="IN_PROGRESS">Đang làm</option>
      <option value="COMPLETED">Hoàn thành</option>
    </select>
  );
}

export function ContributionForm() {
  const state = useForm();
  return (
    <form
      className="grid gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        await state.run(
          () =>
            api('/portal/contributions', {
              method: 'POST',
              body: JSON.stringify({
                type: values.get('type'),
                title: values.get('title'),
                description: values.get('description'),
                hours: Number(values.get('hours')),
                occurredAt: values.get('occurredAt'),
                evidenceUrl: values.get('evidenceUrl') || undefined,
              }),
            }),
          'Đóng góp đã được gửi để xác nhận.',
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <select className="form-select" name="type">
          <option value="VOLUNTEER_HOURS">Giờ tình nguyện</option>
          <option value="TASK">Nhiệm vụ</option>
          <option value="RESEARCH">Nghiên cứu</option>
          <option value="MEDIA">Sản phẩm truyền thông</option>
          <option value="ORGANIZATION">Vai trò tổ chức</option>
        </select>
        <input className="form-input" name="occurredAt" type="date" required />
      </div>
      <input
        className="form-input"
        name="title"
        placeholder="Tên hoạt động"
        required
        minLength={2}
      />
      <textarea
        className="form-textarea"
        name="description"
        placeholder="Mô tả kết quả và bằng chứng"
        required
        minLength={10}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="form-field">
          <span className="form-label">Số giờ đề nghị</span>
          <input
            className="form-input"
            name="hours"
            type="number"
            min="0"
            max="10000"
            step="0.25"
            required
          />
        </label>
        <input
          className="form-input self-end"
          name="evidenceUrl"
          type="url"
          placeholder="URL minh chứng (tùy chọn)"
        />
      </div>
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.message ? <p className="form-success">{state.message}</p> : null}
      <Button loading={state.pending} type="submit">
        Gửi ghi nhận đóng góp
      </Button>
    </form>
  );
}

export function IdeaForm() {
  const state = useForm();
  return (
    <form
      className="grid gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        await state.run(
          () =>
            api('/portal/ideas', {
              method: 'POST',
              body: JSON.stringify({
                title: values.get('title'),
                description: values.get('description'),
              }),
            }),
          'Sáng kiến đã được gửi.',
        );
      }}
    >
      <input
        className="form-input"
        name="title"
        placeholder="Tên sáng kiến"
        required
        minLength={4}
      />
      <textarea
        className="form-textarea"
        name="description"
        placeholder="Vấn đề, giải pháp và kết quả mong muốn"
        required
        minLength={10}
      />
      {state.error ? <p className="form-error">{state.error}</p> : null}
      {state.message ? <p className="form-success">{state.message}</p> : null}
      <Button loading={state.pending} type="submit">
        Gửi sáng kiến
      </Button>
    </form>
  );
}
