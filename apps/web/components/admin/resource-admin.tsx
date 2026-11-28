'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Badge, Button, EmptyState } from '@gieo/ui';
import { statusLabels } from '@/lib/format';
import { api, ApiError } from '@/lib/api';
import { ResourceForm } from './resource-form';
import { AdminError, AdminLoading } from './use-admin-data';

export function ResourceAdmin({
  resource,
  createLabel = 'Thêm bản ghi',
}: {
  resource: string;
  createLabel?: string;
}) {
  const [schema, setSchema] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<any>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(
    async (search = '') => {
      setLoading(true);
      setError('');
      try {
        const [schemaData, listData] = await Promise.all([
          api(`/admin/schema/${resource}`),
          api<any>(`/admin/${resource}?q=${encodeURIComponent(search)}&limit=50`),
        ]);
        setSchema(schemaData);
        setItems(listData.items);
        setPagination(listData.pagination);
      } catch (reason) {
        setError(reason instanceof ApiError ? reason.message : 'Không thể tải module.');
      } finally {
        setLoading(false);
      }
    },
    [resource],
  );

  useEffect(() => {
    void load('');
  }, [load]);

  async function edit(id: string) {
    setError('');
    try {
      setEditing(await api(`/admin/${resource}/${id}`));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Không thể đọc bản ghi.');
    }
  }

  const idField = schema?.idField ?? 'id';
  const priority = [
    'code',
    'name',
    'title',
    'fullName',
    'email',
    'status',
    'publishStatus',
    'isActive',
    'createdAt',
  ];
  const rank = (key: string) => {
    const index = priority.indexOf(key);
    return index < 0 ? priority.length : index;
  };
  const columns =
    schema?.fields
      .filter(
        (field: any) =>
          ![
            'version',
            'slug',
            'translationKey',
            'locale',
            'content',
            'value',
            'variables',
          ].includes(field.key),
      )
      .sort((a: any, b: any) => rank(a.key) - rank(b.key))
      .slice(0, 4) ?? [];
  const primaryField =
    columns.find((field: any) => ['name', 'title', 'fullName'].includes(field.key)) ?? columns[0];
  return (
    <div>
      <div className="hairline mb-5 flex flex-col gap-3 border-y bg-white p-4 sm:flex-row sm:items-center">
        <form
          className="relative flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            void load(query);
          }}
        >
          <Search className="text-muted absolute top-3.5 left-3" size={16} />
          <input
            className="form-input !pl-10"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm trong module"
            aria-label="Tìm trong module"
          />
        </form>
        {!schema?.noCreate && !schema?.readOnly ? (
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} />
            {createLabel}
          </Button>
        ) : null}
      </div>
      <AdminError message={error} />
      {loading ? (
        <AdminLoading />
      ) : items.length ? (
        <>
          <div className="resource-table-wrap hairline overflow-x-auto border bg-white">
            <table className="data-table">
              <thead>
                <tr>
                  {columns.map((field: any) => (
                    <th key={field.key}>{field.label}</th>
                  ))}
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item[idField]}>
                    {columns.map((field: any) => (
                      <td key={field.key} className="max-w-xs">
                        {display(item[field.key], field.type)}
                      </td>
                    ))}
                    <td>
                      <Button variant="ghost" onClick={() => void edit(String(item[idField]))}>
                        Xem / sửa
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="resource-mobile-list">
            {items.map((item) => (
              <article key={item[idField]}>
                <h2>
                  {primaryField
                    ? display(item[primaryField.key], primaryField.type)
                    : item[idField]}
                </h2>
                <dl>
                  {columns
                    .filter((field: any) => field.key !== primaryField?.key)
                    .map((field: any) => (
                      <div key={field.key}>
                        <dt>{field.label}</dt>
                        <dd>{display(item[field.key], field.type)}</dd>
                      </div>
                    ))}
                </dl>
                <Button variant="secondary" onClick={() => void edit(String(item[idField]))}>
                  Xem / sửa
                </Button>
              </article>
            ))}
          </div>
        </>
      ) : (
        <EmptyState
          title="Chưa có dữ liệu"
          description="Chưa có bản ghi phù hợp. Bạn có thể đổi từ khóa tìm kiếm hoặc tạo nội dung mới nếu được cấp quyền."
        />
      )}
      {pagination ? (
        <p className="text-muted mt-4 text-xs">
          {pagination.total} bản ghi · Trang {pagination.page}/{Math.max(1, pagination.totalPages)}
        </p>
      ) : null}
      {creating ? (
        <ResourceForm
          resource={resource}
          schema={schema}
          onClose={() => setCreating(false)}
          onSaved={async () => {
            setCreating(false);
            await load();
          }}
        />
      ) : null}
      {editing ? (
        <ResourceForm
          resource={resource}
          schema={schema}
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
        />
      ) : null}
    </div>
  );
}

function display(value: unknown, type: string) {
  if (value === null || value === undefined || value === '')
    return <span className="text-muted">—</span>;
  if (type === 'select' && typeof value === 'string' && statusLabels[value])
    return <Badge>{statusLabels[value]}</Badge>;
  if (type === 'boolean') return value ? 'Có' : 'Không';
  if (type === 'date')
    return new Intl.DateTimeFormat('vi-VN', {
      dateStyle: 'short',
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(new Date(String(value)));
  if (typeof value === 'object')
    return <code className="text-xs">{JSON.stringify(value).slice(0, 80)}</code>;
  return <span className="line-clamp-2 break-words">{String(value)}</span>;
}
