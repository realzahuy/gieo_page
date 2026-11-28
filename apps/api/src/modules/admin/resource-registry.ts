import { ScopeType } from '@gieo/database';

export type AdminField = {
  key: string;
  label: string;
  type: 'string' | 'text' | 'boolean' | 'number' | 'date' | 'json' | 'select';
  required?: boolean;
  options?: readonly string[];
};

export type ResourceDefinition = {
  model: string;
  read: string;
  write: string;
  idField?: string;
  scope?: ScopeType;
  searchFields: string[];
  fields: AdminField[];
  noCreate?: boolean;
  readOnly?: boolean;
};

const publishOptions = ['DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED'] as const;
const versionField: AdminField = { key: 'version', label: 'Phiên bản', type: 'number' };

export const resourceRegistry: Record<string, ResourceDefinition> = {
  pages: {
    model: 'page',
    read: 'page.read',
    write: 'page.edit',
    searchFields: ['title', 'slug'],
    fields: [
      { key: 'key', label: 'Khóa trang', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'title', label: 'Tiêu đề', type: 'string', required: true },
      { key: 'description', label: 'Mô tả', type: 'text', required: true },
      { key: 'status', label: 'Trạng thái', type: 'select', options: publishOptions },
      { key: 'seoTitle', label: 'SEO title', type: 'string' },
      { key: 'seoDescription', label: 'SEO description', type: 'text' },
      { key: 'ogImageUrl', label: 'OG image URL', type: 'string' },
      versionField,
    ],
  },
  projects: {
    model: 'project',
    read: 'project.read',
    write: 'project.edit',
    scope: ScopeType.PROJECT,
    searchFields: ['code', 'name', 'summary'],
    fields: [
      { key: 'code', label: 'Mã dự án', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'translationKey', label: 'Khóa bản dịch', type: 'string', required: true },
      { key: 'name', label: 'Tên dự án', type: 'string', required: true },
      { key: 'summary', label: 'Mô tả ngắn', type: 'text', required: true },
      { key: 'content', label: 'Nội dung', type: 'text' },
      { key: 'field', label: 'Lĩnh vực', type: 'string' },
      { key: 'roleOfGieo', label: 'Vai trò của GIEO', type: 'string' },
      {
        key: 'status',
        label: 'Trạng thái triển khai',
        type: 'select',
        options: ['PLANNED', 'ACTIVE', 'COMPLETED', 'PAUSED'],
      },
      {
        key: 'publishStatus',
        label: 'Trạng thái xuất bản',
        type: 'select',
        options: publishOptions,
      },
      { key: 'coverImageUrl', label: 'Ảnh đại diện', type: 'string' },
      { key: 'startsAt', label: 'Ngày bắt đầu', type: 'date' },
      { key: 'endsAt', label: 'Ngày kết thúc', type: 'date' },
      { key: 'featured', label: 'Nổi bật', type: 'boolean' },
      { key: 'registrationOpen', label: 'Mở đăng ký', type: 'boolean' },
      { key: 'seoTitle', label: 'SEO title', type: 'string' },
      { key: 'seoDescription', label: 'SEO description', type: 'text' },
      versionField,
    ],
  },
  posts: {
    model: 'post',
    read: 'post.read',
    write: 'post.edit',
    searchFields: ['title', 'slug', 'sapo'],
    fields: [
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'translationKey', label: 'Khóa bản dịch', type: 'string', required: true },
      { key: 'title', label: 'Tiêu đề', type: 'string', required: true },
      { key: 'sapo', label: 'Sapo', type: 'text', required: true },
      { key: 'content', label: 'Nội dung', type: 'text', required: true },
      { key: 'coverImageUrl', label: 'Ảnh đại diện', type: 'string' },
      { key: 'sourceName', label: 'Nguồn', type: 'string' },
      { key: 'sourceUrl', label: 'URL nguồn', type: 'string' },
      { key: 'status', label: 'Trạng thái', type: 'select', options: publishOptions },
      { key: 'featured', label: 'Nổi bật', type: 'boolean' },
      { key: 'publishedAt', label: 'Thời điểm xuất bản', type: 'date' },
      { key: 'scheduledFor', label: 'Hẹn lịch', type: 'date' },
      { key: 'seoTitle', label: 'SEO title', type: 'string' },
      { key: 'seoDescription', label: 'SEO description', type: 'text' },
      versionField,
    ],
  },
  events: {
    model: 'event',
    read: 'event.read',
    write: 'event.edit',
    scope: ScopeType.EVENT,
    searchFields: ['title', 'slug', 'summary'],
    fields: [
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'translationKey', label: 'Khóa bản dịch', type: 'string', required: true },
      { key: 'title', label: 'Tên sự kiện', type: 'string', required: true },
      { key: 'summary', label: 'Mô tả ngắn', type: 'text', required: true },
      { key: 'content', label: 'Nội dung', type: 'text' },
      { key: 'coverImageUrl', label: 'Ảnh banner', type: 'string' },
      { key: 'venue', label: 'Địa điểm', type: 'string' },
      { key: 'province', label: 'Địa phương', type: 'string' },
      { key: 'startsAt', label: 'Bắt đầu', type: 'date' },
      { key: 'endsAt', label: 'Kết thúc', type: 'date' },
      { key: 'registrationDeadline', label: 'Hạn đăng ký', type: 'date' },
      { key: 'capacity', label: 'Sức chứa', type: 'number' },
      { key: 'guestAllowed', label: 'Cho phép khách', type: 'boolean' },
      {
        key: 'publishStatus',
        label: 'Trạng thái xuất bản',
        type: 'select',
        options: publishOptions,
      },
      { key: 'featured', label: 'Nổi bật', type: 'boolean' },
      { key: 'projectId', label: 'Project ID', type: 'string' },
      { key: 'categoryId', label: 'Category ID', type: 'string' },
      { key: 'seoTitle', label: 'SEO title', type: 'string' },
      { key: 'seoDescription', label: 'SEO description', type: 'text' },
      versionField,
    ],
  },
  partners: {
    model: 'partner',
    read: 'partner.manage',
    write: 'partner.manage',
    searchFields: ['name', 'slug'],
    fields: [
      { key: 'name', label: 'Tên đối tác', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'logoUrl', label: 'Logo URL', type: 'string' },
      { key: 'websiteUrl', label: 'Website', type: 'string' },
      { key: 'description', label: 'Mô tả', type: 'text' },
      { key: 'cooperationConfirmed', label: 'Xác nhận phối hợp', type: 'boolean' },
      { key: 'usageAllowed', label: 'Được phép dùng logo', type: 'boolean' },
      { key: 'isPublished', label: 'Công khai', type: 'boolean' },
      { key: 'sortOrder', label: 'Thứ tự', type: 'number' },
    ],
  },
  contacts: {
    model: 'contact',
    read: 'contact.read',
    write: 'contact.manage',
    searchFields: ['code', 'fullName', 'email', 'message'],
    noCreate: true,
    fields: [
      {
        key: 'status',
        label: 'Trạng thái',
        type: 'select',
        options: ['NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED'],
      },
      { key: 'assignedToId', label: 'Người phụ trách (User ID)', type: 'string' },
      { key: 'internalNote', label: 'Ghi chú nội bộ', type: 'text' },
      { key: 'respondedAt', label: 'Thời điểm phản hồi', type: 'date' },
      { key: 'closedAt', label: 'Thời điểm đóng', type: 'date' },
    ],
  },
  'certificate-templates': {
    model: 'certificateTemplate',
    read: 'certificate.read',
    write: 'certificate.issue',
    searchFields: ['code', 'name'],
    fields: [
      { key: 'code', label: 'Mã mẫu', type: 'string', required: true },
      { key: 'name', label: 'Tên mẫu', type: 'string', required: true },
      { key: 'content', label: 'Nội dung', type: 'text', required: true },
      { key: 'signerName', label: 'Người ký', type: 'string' },
      { key: 'signerTitle', label: 'Chức danh', type: 'string' },
      { key: 'assetUrl', label: 'Tài sản mẫu', type: 'string' },
      { key: 'isActive', label: 'Được sử dụng', type: 'boolean' },
    ],
  },
  library: {
    model: 'internalDocument',
    read: 'library.manage',
    write: 'library.manage',
    searchFields: ['title', 'description'],
    fields: [
      { key: 'mediaId', label: 'Media ID', type: 'string', required: true },
      { key: 'title', label: 'Tên tài liệu', type: 'string', required: true },
      { key: 'description', label: 'Mô tả', type: 'text' },
      { key: 'permission', label: 'Quyền truy cập', type: 'string', required: true },
      { key: 'isPublished', label: 'Phát hành', type: 'boolean' },
    ],
  },
  media: {
    model: 'media',
    read: 'media.read',
    write: 'media.manage',
    searchFields: ['originalName', 'altText', 'source'],
    noCreate: true,
    fields: [
      { key: 'altText', label: 'Alt text', type: 'string' },
      { key: 'caption', label: 'Chú thích', type: 'string' },
      { key: 'source', label: 'Nguồn', type: 'string' },
      { key: 'usageRights', label: 'Quyền sử dụng', type: 'text' },
      { key: 'visibility', label: 'Chế độ', type: 'select', options: ['PUBLIC', 'PRIVATE'] },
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
  'seo-redirects': {
    model: 'seoRedirect',
    read: 'seo.manage',
    write: 'seo.manage',
    searchFields: ['fromPath', 'toPath'],
    fields: [
      { key: 'fromPath', label: 'Từ đường dẫn', type: 'string', required: true },
      { key: 'toPath', label: 'Đến đường dẫn', type: 'string', required: true },
      { key: 'statusCode', label: 'HTTP status', type: 'number' },
      { key: 'isActive', label: 'Kích hoạt', type: 'boolean' },
    ],
  },
  settings: {
    model: 'setting',
    read: 'settings.read',
    write: 'settings.manage',
    idField: 'key',
    searchFields: ['key', 'description'],
    noCreate: true,
    fields: [
      { key: 'value', label: 'Giá trị', type: 'json', required: true },
      { key: 'description', label: 'Mô tả', type: 'string' },
      { key: 'isPublic', label: 'Công khai', type: 'boolean' },
    ],
  },
  navigation: {
    model: 'navigationItem',
    read: 'page.read',
    write: 'page.edit',
    searchFields: ['key', 'label', 'href'],
    fields: [
      { key: 'key', label: 'Khóa', type: 'string', required: true },
      {
        key: 'location',
        label: 'Vị trí',
        type: 'select',
        options: ['HEADER', 'FOOTER_EXPLORE', 'FOOTER_CONNECT', 'FOOTER_LEGAL'],
      },
      { key: 'locale', label: 'Ngôn ngữ', type: 'select', options: ['VI', 'EN'] },
      { key: 'label', label: 'Nhãn', type: 'string', required: true },
      { key: 'href', label: 'Đường dẫn', type: 'string', required: true },
      { key: 'sortOrder', label: 'Thứ tự', type: 'number' },
      { key: 'isVisible', label: 'Hiển thị', type: 'boolean' },
    ],
  },
  'member-groups': {
    model: 'memberGroup',
    read: 'network.manage',
    write: 'network.manage',
    searchFields: ['code', 'name'],
    fields: [
      { key: 'chapterId', label: 'Chapter ID', type: 'string' },
      { key: 'code', label: 'Mã nhóm', type: 'string', required: true },
      { key: 'name', label: 'Tên nhóm', type: 'string', required: true },
      { key: 'description', label: 'Mô tả', type: 'text' },
      { key: 'isPublic', label: 'Công khai', type: 'boolean' },
      { key: 'sortOrder', label: 'Thứ tự', type: 'number' },
    ],
  },
  chapters: {
    model: 'chapter',
    read: 'network.manage',
    write: 'network.manage',
    scope: ScopeType.CHAPTER,
    searchFields: ['name', 'slug', 'region'],
    fields: [
      { key: 'name', label: 'Tên chapter', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'region', label: 'Địa phương', type: 'string' },
      { key: 'description', label: 'Mô tả', type: 'text' },
      { key: 'isActive', label: 'Hoạt động', type: 'boolean' },
    ],
  },
  categories: {
    model: 'category',
    read: 'settings.read',
    write: 'settings.manage',
    searchFields: ['code', 'name', 'slug'],
    fields: [
      { key: 'code', label: 'Mã', type: 'string', required: true },
      { key: 'type', label: 'Loại', type: 'select', options: ['POST', 'EVENT'] },
      { key: 'name', label: 'Tên', type: 'string', required: true },
      { key: 'slug', label: 'Slug', type: 'string', required: true },
      { key: 'isActive', label: 'Hoạt động', type: 'boolean' },
      { key: 'sortOrder', label: 'Thứ tự', type: 'number' },
    ],
  },
  ideas: {
    model: 'idea',
    read: 'idea.review',
    write: 'idea.review',
    searchFields: ['title', 'description'],
    noCreate: true,
    fields: [
      {
        key: 'status',
        label: 'Trạng thái',
        type: 'select',
        options: ['PENDING', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'],
      },
      { key: 'response', label: 'Phản hồi', type: 'text' },
    ],
  },
};
