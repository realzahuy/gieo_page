'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ImageUploadActivity, useImageUploads } from '@/components/image-url-input';
import { api, ApiError } from '@/lib/api';
import type { FooterColumn, SiteSettings } from '@/lib/layout';
import {
  ColorField,
  ImageField,
  inputClass,
  ListField,
  NumberField,
  TextArea,
  TextField,
} from './fields';
import { Button, DISCARD_CHANGES, Loading, Notice, PageHeader, Panel, toast } from './ui';

const contactFields = [
  ['address', 'Địa chỉ'],
  ['hotline', 'Hotline'],
  ['email', 'Email'],
  ['website', 'Website'],
  ['fanpage', 'Fanpage'],
  ['tiktok', 'TikTok'],
  ['youtube', 'YouTube'],
] as const;

const colorFields = [
  ['primary', 'Màu chính'],
  ['primaryDark', 'Màu chính đậm'],
  ['sprout', 'Màu nhấn'],
  ['surface', 'Nền nhạt'],
  ['white', 'Nền trắng'],
  ['ink', 'Chữ'],
  ['muted', 'Chữ phụ'],
  ['border', 'Viền'],
] as const;

const sizeFields = [
  ['controlRadius', 'Bo góc nút', 0, 12],
  ['cardRadius', 'Bo góc thẻ', 0, 24],
  ['contentWidth', 'Độ rộng nội dung', 960, 1600],
] as const;

/** Admin › Cài đặt: the website's settings (one record), saved together. */
export function SettingsAdmin() {
  const [saved, setSaved] = useState<SiteSettings | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<SiteSettings>('/admin/site-settings')
      .then(setSaved)
      .catch((reason: unknown) =>
        setError(reason instanceof ApiError ? reason.message : 'Không tải được cài đặt.'),
      );
  }, []);

  return (
    <>
      {saved ? (
        <SettingsForm saved={saved} onSaved={setSaved} />
      ) : (
        <>
          <PageHeader title="Cài đặt" description="Thông tin chung của website." />
          <Notice>{error}</Notice>
          {error ? null : <Loading />}
        </>
      )}
    </>
  );
}

function SettingsForm({
  saved,
  onSaved,
}: {
  saved: SiteSettings;
  onSaved: (settings: SiteSettings) => void;
}) {
  const [value, setValue] = useState(saved);
  const [pending, setPending] = useState(false);
  const { uploading, track, register, settle } = useImageUploads();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);
  const set = <K extends keyof SiteSettings>(key: K, next: SiteSettings[K]) =>
    setValue((current) => ({ ...current, [key]: next }));

  // Unsaved changes: the browser asks before leaving the page.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save() {
    if (uploading || pending) return;
    setPending(true);
    try {
      const updated = await api<SiteSettings>('/admin/site-settings', {
        method: 'PATCH',
        body: JSON.stringify(value),
      });
      // Logos uploaded here but not kept are deleted.
      settle(updated);
      setValue(updated);
      onSaved(updated);
      toast('Đã lưu');
    } catch (reason) {
      toast(reason instanceof ApiError ? reason.message : 'Không lưu được', 'error');
    } finally {
      setPending(false);
    }
  }

  return (
    <ImageUploadActivity.Provider value={{ track, register, locked: pending }}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title="Cài đặt" description="Thông tin chung của website." />
        <div className="mb-6 flex gap-2">
          {dirty ? (
            <Button
              variant="ghost"
              disabled={pending}
              onClick={() => window.confirm(DISCARD_CHANGES) && setValue(saved)}
            >
              Hoàn tác
            </Button>
          ) : null}
          <Button onClick={() => void save()} loading={pending} disabled={!dirty || uploading}>
            Lưu
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Section title="Website">
          <TextField
            label="Tên website"
            required
            value={value.name}
            onChange={(v) => set('name', v)}
          />
          <TextField
            label="Tên ngắn"
            required
            value={value.shortName}
            onChange={(v) => set('shortName', v)}
          />
          <TextField
            label="Khẩu hiệu"
            value={value.slogan}
            onChange={(v) => set('slogan', v)}
            className="sm:col-span-2"
          />
          <TextArea
            label="Mô tả"
            hint="Hiện dưới logo ở footer."
            rows={2}
            value={value.description}
            onChange={(v) => set('description', v)}
            className="sm:col-span-2"
          />
        </Section>

        <Section title="Logo">
          <ImageField
            label="Logo nền sáng"
            hint="Dùng ở header, trang đăng nhập và admin. Để trống cả hai logo để hiển thị tên website."
            value={value.logoLight ?? ''}
            onChange={(v) => set('logoLight', v || null)}
            className="sm:col-span-2"
          />
          <ImageField
            label="Logo nền tối"
            hint="Dùng ở footer và menu điện thoại. Nếu để trống, dùng logo nền sáng đã lưu."
            value={value.logoDark ?? ''}
            onChange={(v) => set('logoDark', v || null)}
            className="sm:col-span-2"
          />
        </Section>

        <Section title="Liên hệ">
          {contactFields.map(([key, label]) => (
            <TextField
              key={key}
              label={label}
              placeholder="Chưa có"
              value={value.contact[key] ?? ''}
              onChange={(v) => set('contact', { ...value.contact, [key]: v || null })}
            />
          ))}
        </Section>

        <Section title="Màu sắc">
          {colorFields.map(([key, label]) => (
            <ColorField
              key={key}
              label={label}
              value={String(value.theme[key] ?? '')}
              onChange={(v) => set('theme', { ...value.theme, [key]: v })}
            />
          ))}
          {sizeFields.map(([key, label, min, max]) => (
            <NumberField
              key={key}
              label={label}
              min={min}
              max={max}
              value={typeof value.theme[key] === 'number' ? (value.theme[key] as number) : ''}
              onChange={(v) => set('theme', { ...value.theme, [key]: v === '' ? min : v })}
            />
          ))}
        </Section>

        <Section title="Footer" className="xl:col-span-2">
          <div className="sm:col-span-2">
            <ListField<FooterColumn>
              label="Cột liên kết"
              itemLabel="Cột"
              max={6}
              items={value.footer.columns}
              onChange={(columns) => set('footer', { columns })}
              create={() => ({ title: '', links: [] })}
              render={(column, update) => (
                <div className="grid gap-3">
                  <TextField
                    label="Tiêu đề cột"
                    required
                    value={column.title}
                    onChange={(title) => update({ ...column, title })}
                  />
                  <ListField
                    label="Liên kết"
                    itemLabel="Liên kết"
                    max={12}
                    inline
                    items={column.links}
                    onChange={(links) => update({ ...column, links })}
                    create={() => ({ label: '', href: '/' })}
                    render={(link, change, index) => (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          aria-label={`Tên liên kết ${index + 1}`}
                          placeholder="Tên"
                          value={link.label}
                          onChange={(event) => change({ ...link, label: event.target.value })}
                          className={inputClass}
                        />
                        <input
                          aria-label={`Đường dẫn ${index + 1}`}
                          placeholder="/about hoặc https://…"
                          value={link.href}
                          onChange={(event) => change({ ...link, href: event.target.value })}
                          className={inputClass}
                        />
                      </div>
                    )}
                  />
                </div>
              )}
            />
          </div>
        </Section>
      </div>
    </ImageUploadActivity.Provider>
  );
}

function Section({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Panel className={className ?? ''}>
      <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <h2 className="font-semibold sm:col-span-2">{title}</h2>
        {children}
      </div>
    </Panel>
  );
}
