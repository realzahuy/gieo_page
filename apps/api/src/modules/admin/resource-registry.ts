import { ScopeType } from '@gieo/database';

export type AdminField = {
  key: string;
  label: string;
  type: 'string' | 'text' | 'boolean' | 'number' | 'date' | 'json' | 'select';
  required?: boolean;
  /** Shown in the editor but never written. */
  readOnly?: boolean;
  options?: readonly string[];
};

export type ResourceDefinition = {
  model: string;
  read: string;
  write: string;
  idField?: string;
  defaultPageSize?: number;
  scope?: ScopeType;
  searchFields: string[];
  fields: AdminField[];
  noCreate?: boolean;
  noUpdate?: boolean;
  deleteIfUnused?: 'news' | 'events' | 'projects';
  readOnly?: boolean;
};

const versionField: AdminField = { key: 'version', label: 'Phiên bản', type: 'number' };
const categoryFields: AdminField[] = [
  { key: 'name', label: 'Tên danh mục', type: 'string', required: true },
];

export const resourceRegistry: Record<string, ResourceDefinition> = {
  pages: {
    model: 'page',
    read: 'page.read',
    write: 'page.edit',
    searchFields: ['name', 'slug'],
    // Pages are fixed by the website; only their name and props can change.
    noCreate: true,
    fields: [
      { key: 'name', label: 'Tên trang', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', readOnly: true },
      { key: 'props', label: 'Nội dung (props)', type: 'json', required: true },
    ],
  },
  projects: {
    model: 'project',
    defaultPageSize: 6,
    read: 'project.read',
    write: 'project.edit',
    scope: ScopeType.PROJECT,
    searchFields: ['slug', 'name', 'summary'],
    fields: [
      { key: 'name', label: 'Tên dự án', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'summary', label: 'Mô tả ngắn', type: 'text', required: true },
      { key: 'content', label: 'Nội dung', type: 'text' },
      { key: 'categoryId', label: 'Lĩnh vực', type: 'string' },
      {
        key: 'status',
        label: 'Trạng thái triển khai',
        type: 'select',
        options: ['PLANNED', 'ACTIVE', 'COMPLETED', 'PAUSED'],
      },
      { key: 'coverImageUrl', label: 'Ảnh đại diện', type: 'string' },
      { key: 'startsAt', label: 'Ngày bắt đầu', type: 'date' },
      { key: 'endsAt', label: 'Ngày kết thúc', type: 'date' },
    ],
  },
  posts: {
    model: 'news',
    defaultPageSize: 6,
    read: 'post.read',
    write: 'post.edit',
    searchFields: ['title', 'slug', 'sapo'],
    fields: [
      { key: 'title', label: 'Tiêu đề', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'sapo', label: 'Sapo', type: 'text', required: true },
      { key: 'categoryId', label: 'Thể loại', type: 'string', required: true },
      { key: 'content', label: 'Nội dung', type: 'text', required: true },
      { key: 'coverImageUrl', label: 'Ảnh đại diện', type: 'string' },
    ],
  },
  events: {
    model: 'event',
    defaultPageSize: 6,
    read: 'event.read',
    write: 'event.edit',
    scope: ScopeType.EVENT,
    searchFields: ['title', 'slug', 'summary'],
    fields: [
      { key: 'title', label: 'Tên sự kiện', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'summary', label: 'Mô tả ngắn', type: 'text', required: true },
      { key: 'content', label: 'Nội dung', type: 'text' },
      { key: 'coverImageUrl', label: 'Ảnh banner', type: 'string' },
      { key: 'venue', label: 'Địa điểm', type: 'string' },
      { key: 'startsAt', label: 'Bắt đầu', type: 'date' },
      { key: 'endsAt', label: 'Kết thúc', type: 'date' },
      { key: 'categoryId', label: 'Thể loại', type: 'string' },
      { key: 'projectId', label: 'Project ID', type: 'string' },
      { key: 'capacity', label: 'Sức chứa', type: 'number' },
      versionField,
    ],
  },
  partners: {
    model: 'partner',
    read: 'partner.manage',
    write: 'partner.manage',
    searchFields: ['name'],
    fields: [
      { key: 'name', label: 'Tên đối tác', type: 'string', required: true },
      { key: 'logoUrl', label: 'Logo', type: 'string' },
    ],
  },
  contacts: {
    model: 'contact',
    read: 'contact.read',
    write: 'contact.manage',
    searchFields: ['fullName', 'email', 'message'],
    noCreate: true,
    fields: [
      {
        key: 'status',
        label: 'Trạng thái',
        type: 'select',
        required: true,
        options: ['NEW', 'RESPONDED'],
      },
      { key: 'fullName', label: 'Họ tên', type: 'string', readOnly: true },
      { key: 'email', label: 'Email', type: 'string', readOnly: true },
      { key: 'message', label: 'Nội dung', type: 'text', readOnly: true },
    ],
  },
  'email-templates': {
    model: 'emailTemplate',
    read: 'email.read',
    write: 'email.manage',
    idField: 'code',
    searchFields: ['code', 'name', 'subject'],
    fields: [
      { key: 'code', label: 'Mã mẫu', type: 'string', required: true },
      { key: 'name', label: 'Tên mẫu', type: 'string', required: true },
      { key: 'subject', label: 'Tiêu đề', type: 'string', required: true },
      { key: 'bodyText', label: 'Nội dung text', type: 'text', required: true },
      { key: 'variables', label: 'Biến cho phép', type: 'json' },
      { key: 'isActive', label: 'Đang dùng', type: 'boolean' },
    ],
  },
  'member-groups': {
    model: 'memberGroup',
    read: 'network.manage',
    write: 'network.manage',
    searchFields: ['code', 'name'],
    fields: [
      { key: 'code', label: 'Mã nhóm', type: 'string', required: true },
      { key: 'name', label: 'Tên nhóm', type: 'string', required: true },
      { key: 'isPublic', label: 'Công khai', type: 'boolean' },
      { key: 'sortOrder', label: 'Thứ tự', type: 'number' },
    ],
  },
  'news-categories': {
    model: 'newsCategory',
    noUpdate: true,
    deleteIfUnused: 'news',
    read: 'post.read',
    write: 'settings.manage',
    searchFields: ['name'],
    fields: categoryFields,
  },
  'event-categories': {
    model: 'eventCategory',
    noUpdate: true,
    deleteIfUnused: 'events',
    read: 'event.read',
    write: 'settings.manage',
    searchFields: ['name'],
    fields: categoryFields,
  },
  'project-categories': {
    model: 'projectCategory',
    noUpdate: true,
    deleteIfUnused: 'projects',
    read: 'project.read',
    write: 'settings.manage',
    searchFields: ['name'],
    fields: categoryFields,
  },
};
