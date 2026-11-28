# GIEO — Hành trình Di sản Văn hóa Cộng đồng

Nền tảng website công khai, cổng thành viên và CMS cho GIEO 2027. Dữ liệu nghiệp vụ chỉ đọc/ghi qua NestJS + PostgreSQL; frontend không dùng mock JSON hoặc số liệu minh họa.

## Stack

- Next.js App Router, React, Tailwind CSS, Be Vietnam Pro.
- NestJS REST `/api/v1`, OpenAPI tại `/api/v1/docs` khi không production.
- Prisma + PostgreSQL thật.
- Opaque database sessions, Argon2id, CSRF, RBAC + scope (`GLOBAL`, `CHAPTER`, `PROJECT`, `EVENT`, `SELF`).
- Database outbox cho email, QR/PDF, local private media storage.

## Yêu cầu

- Node.js 24.x và pnpm 12.x.
- PostgreSQL cài trên máy hoặc server riêng; bật dịch vụ PostgreSQL trước khi chạy ứng dụng.
- Không cần Docker. Không cài package global.

Dependency store, cache, media, email local, Playwright browsers và test artifacts nằm dưới project. Dữ liệu PostgreSQL do server của bạn quản lý. `.runtime` và `.artifacts` không được commit.

## Chạy lần đầu

Bật dịch vụ PostgreSQL trên máy và tạo database `gieo` bằng pgAdmin hoặc psql. Nếu chạy kiểm thử, tạo thêm database `gieo_test` với cùng tài khoản sở hữu.

```powershell
pnpm install
node scripts/create-local-env.mjs # Chỉ chạy khi chưa có .env.
```

Sửa `DATABASE_URL` trong `.env` bằng tài khoản PostgreSQL của bạn, ví dụ:

```env
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@127.0.0.1:5432/gieo?schema=public
```

Mật khẩu trong URL cần được URL-encode nếu chứa ký tự đặc biệt. Sau đó chạy:

```powershell
pnpm db:check
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Những lần sau chỉ cần bật dịch vụ PostgreSQL và chạy `pnpm dev`. Lệnh này kiểm tra kết nối rồi khởi chạy API/web. Ctrl+C rồi Y dừng API/web; dịch vụ PostgreSQL vẫn hoạt động độc lập.

- Website: `http://localhost:3000`
- API/health: `http://localhost:4000/api/v1/health`
- OpenAPI: `http://localhost:4000/api/v1/docs`
- Admin email: giá trị `SEED_ADMIN_EMAIL` trong `.env`.
- Admin password: giá trị `SEED_ADMIN_PASSWORD` trong `.env`. Không chia sẻ hoặc commit thông tin này.
- Admin đăng nhập bằng email và mật khẩu; quyền truy cập CMS được kiểm tra theo vai trò và phạm vi.

Quản lý việc bật/tắt PostgreSQL bằng Windows Services hoặc công cụ quản trị server của bạn.

## Quy ước đặt tên API

- Path, query parameter, DTO field và resource name phải dùng tiếng Anh.
- Query public hiện dùng: `q`, `field`, `status`, `category`, `project`, `time`, `province`, `type`, `group`, `page`, `limit`.
- `time` nhận `upcoming`, `ongoing`, `past`; `field` nhận `heritage`, `education`, `arts`, `environment`, `community`.
- Route folder và path frontend cũng phải dùng tiếng Anh; nội dung hiển thị tiếng Việt vẫn giữ nguyên. URL cũ được redirect 308 sang URL mới.
- Không dùng `linh-vuc`, `trang-thai`, `chuyen-muc`, `thoi-gian`, `loai-hinh`, `dia-phuong`, `nhom` làm tên API.
- OpenAPI tại `/api/v1/docs-json` phản ánh cùng tên tham số.

## Dữ liệu và seed

Chỉ có một nguồn seed: `packages/database/prisma/seed.ts`.

```powershell
pnpm db:migrate
pnpm db:seed
```

Seed idempotent và không reset mật khẩu admin hoặc ghi đè nội dung đã biên tập. Nó tạo 55 permissions, 10 roles, navigation/settings/pages, 11 dự án nháp, 10 tiêu đề bài nháp và 3 ý tưởng sự kiện nháp từ DOCX.

Không có thành viên, đối tác, số giờ, ngày diễn ra, ảnh hoặc thành tựu giả. Nội dung chờ xác nhận không được public. Ba trang pháp lý bắt đầu ở trạng thái nháp; đăng ký thành viên chỉ mở sau khi Chính sách bảo mật và Quy chế được xuất bản và setting `membership` có `privacyPolicyVersion`.

Schema chính ở `packages/database/prisma/schema.prisma` chỉ giữ generator và datasource. Model/enum được nhóm trong `packages/database/prisma/models/*.prisma` theo nghiệp vụ (auth, access, members, projects, content, CMS, events, contributions, certificates, v.v.). `packages/database/prisma.config.ts` khai báo thư mục schema và migrations; các lệnh generate/migrate/studio đều đọc toàn bộ schema này.

Sau khi sửa schema:

```powershell
pnpm --filter @gieo/database format
./scripts/migrate-schema.ps1 -Name ten_migration_snake_case
```

## Kiểm thử

```powershell
pnpm db:validate
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
```

- Jest/Vitest: security, scope, registration, race giữ chỗ, cấp mã, ownership, PDF, CSRF.
- `gieo_test` là database test riêng; migration/seed chạy lại trong global setup.
- Playwright dùng cổng `3001/4001`: responsive, axe WCAG, contact thật, login → CMS.
- Playwright browsers nằm tại `.runtime/ms-playwright`; báo cáo tại `.artifacts`.

## Cấu trúc

```text
apps/web             Next.js public/auth/portal/admin
apps/api             NestJS modules, guards, policies và tests
packages/database    Prisma schema theo nghiệp vụ, migrations và seed.ts duy nhất
packages/ui          Design System primitives dùng chung
assets/fonts         Be Vietnam Pro TTF và OFL license cho PDF
infra                Cấu hình hạ tầng bổ sung
scripts              Tiện ích môi trường/migration/dev
 docs                Kiến trúc, kế hoạch và tài liệu vận hành
```

## Trạng thái ngoài phạm vi release local

Production SMTP, S3-compatible storage, Redis managed, ClamAV, CDN, CI/CD, backup/restore drill, tên miền/HTTPS, RPO/RTO và load target cần được cấu hình theo hạ tầng thật. Logo vector, liên hệ, ảnh, nhân sự, bài viết hoàn chỉnh và nội dung pháp lý phải do GIEO cung cấp/phê duyệt trước khi công bố. Không dùng nội dung đề xuất trong DOCX để thay thế các tài sản này.

## Giao diện GIEO 2027

Design system, phạm vi giao diện, nguồn ảnh và ma trận responsive: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Ảnh chụp kiểm chứng nằm trong `.artifacts/design`. Playwright dùng `.next-e2e` riêng để tránh xung đột với phiên dev cổng 3000.
