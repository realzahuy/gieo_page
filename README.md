# GIEO — Hành trình Di sản Văn hóa Cộng đồng

Nền tảng website công khai và CMS cho GIEO 2027. Dữ liệu nghiệp vụ chỉ đọc/ghi qua NestJS + PostgreSQL; frontend không dùng mock JSON hoặc số liệu minh họa.

## Stack

- Next.js App Router, React, Tailwind CSS, Be Vietnam Pro.
- NestJS REST `/api/v1`, OpenAPI tại `/api/v1/docs` khi không production.
- Prisma + PostgreSQL thật.
- Opaque database sessions, Argon2id, CSRF, RBAC + scope (`GLOBAL`, `PROJECT`, `EVENT`, `SELF`).
- Database outbox cho email, QR điểm danh và kho media private tương thích S3.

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

## Lưu tệp trên Cloudflare R2

1. Trong Cloudflare Dashboard, vào **Storage & databases → R2 → Overview** và tạo bucket riêng, ví dụ `gieo-media`. GIEO phục vụ tệp qua API có kiểm tra quyền, nên dùng bucket private.
2. Ở **API Tokens → Manage**, tạo **Account API token** với quyền **Object Read & Write** giới hạn trong bucket vừa tạo. Sao chép **Access Key ID**, **Secret Access Key** và **S3 API endpoint**. Cloudflare chỉ hiển thị Secret Access Key khi tạo.
3. Thêm các giá trị sau vào `.env` ở thư mục gốc GIEO. Dùng đúng endpoint mà Dashboard hiển thị cho bucket.

```env
MEDIA_STORAGE_DEFAULT=r2
MEDIA_S3_STORES=r2
MEDIA_R2_ENDPOINT=https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com
MEDIA_R2_REGION=auto
MEDIA_R2_BUCKET=gieo-media
MEDIA_R2_ACCESS_KEY_ID=YOUR_ACCESS_KEY_ID
MEDIA_R2_SECRET_ACCESS_KEY=YOUR_SECRET_ACCESS_KEY
```

Giữ credentials trong `.env` hoặc biến môi trường backend. Sau khi kiểm tra các migration đang chờ, chạy `pnpm db:migrate`, khởi động lại API, rồi upload thử một ảnh ở **Admin → Thư viện → Media**. Ảnh mới sẽ xuất hiện trong bucket với tên theo UUID. [Hướng dẫn tạo R2 API token](https://developers.cloudflare.com/r2/api/tokens/)

Trang, bài viết, sự kiện, dự án và logo hiển thị theo URL đã lưu trong database. Khi khởi tạo dữ liệu, seed đăng ký bộ ảnh có sẵn dưới prefix `site/` và lưu URL vào các mục tương ứng. Bucket R2 cần có các tệp với đúng key ghi trong `packages/database/prisma/seed.ts`. Nếu bộ ảnh nằm ở kho khác, đặt `MEDIA_SITE_STORAGE_ID` thành ID của kho đó trước khi seed.

Khi đổi kho upload, thêm ID mới vào `MEDIA_S3_STORES`, khai báo nhóm biến `MEDIA_<ID>_...`, rồi đổi `MEDIA_STORAGE_DEFAULT`. API tìm tệp theo kho đã ghi trong DB. Giữ cấu hình kho cũ tới khi đã sao chép và xác minh tệp trước khi cập nhật vị trí.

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

Seed idempotent và không reset mật khẩu admin hoặc ghi đè nội dung đã biên tập. Nó tạo 55 permissions, 10 roles, navigation/settings/pages, 11 dự án, 10 tiêu đề bài viết và 3 ý tưởng sự kiện từ DOCX.

Không có thành viên, đối tác, số giờ, ngày diễn ra, ảnh hoặc thành tựu giả. Dự án, bài viết và sự kiện hiển thị công khai khi được lưu. Ba trang pháp lý bắt đầu ở trạng thái nháp; đăng ký tài khoản chỉ mở sau khi Chính sách bảo mật và Quy chế được xuất bản. Danh bạ công khai hiển thị các hồ sơ thành viên được bật công khai.

Schema chính ở `packages/database/prisma/schema.prisma` chỉ giữ generator và datasource. Model/enum được nhóm trong `packages/database/prisma/models/*.prisma` theo nghiệp vụ (auth, access, members, projects, content, CMS, events, v.v.). `packages/database/prisma.config.ts` khai báo thư mục schema và migrations; các lệnh generate/migrate/studio đều đọc toàn bộ schema này.

Migration `0_init` tạo schema hiện tại cho PostgreSQL trống. Chạy `pnpm db:migrate` rồi `pnpm db:seed` như trên.

SQL chuyển các URL ảnh `/images/...` đã lưu được giữ trong bản lưu migration cũ. Database mới nhận URL ảnh trực tiếp từ seed.

Với database đã dùng lịch sử migration cũ, hoàn tất các migration cũ còn thiếu từ bản lưu, kể cả các bước chuyển dữ liệu. Sau khi xác nhận schema đã khớp, đánh dấu `0_init` đã áp dụng để Prisma bỏ qua bước tạo lại bảng.

```powershell
pnpm --filter @gieo/database exec prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
# Chỉ chạy lệnh sau nếu lệnh kiểm tra trả về mã 0 (schema đã khớp).
pnpm --filter @gieo/database exec prisma migrate resolve --applied 0_init
```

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

- Jest/Vitest: security, scope, registration, race giữ chỗ, cấp mã, phân quyền, CSRF.
- `gieo_test` là database test riêng; migration/seed chạy lại trong global setup.
- Playwright dùng cổng `3001/4001`: responsive, axe WCAG, contact thật, login → CMS.
- Playwright browsers nằm tại `.runtime/ms-playwright`; báo cáo tại `.artifacts`.

## Cấu trúc

```text
apps/web             Next.js public/auth/admin
apps/api             NestJS modules, guards, policies và tests
packages/database    Prisma schema theo nghiệp vụ, migrations và seed.ts duy nhất
packages/ui          Design System primitives dùng chung
assets/fonts         Be Vietnam Pro TTF và OFL license
infra                Cấu hình hạ tầng bổ sung
scripts              Tiện ích môi trường/migration/dev
 docs                Kiến trúc, kế hoạch và tài liệu vận hành
```

## Trạng thái ngoài phạm vi release local

Production SMTP, S3-compatible storage, Redis managed, ClamAV, CDN, CI/CD, backup/restore drill, tên miền/HTTPS, RPO/RTO và load target cần được cấu hình theo hạ tầng thật. Logo vector, liên hệ, ảnh, nhân sự, bài viết hoàn chỉnh và nội dung pháp lý phải do GIEO cung cấp/phê duyệt trước khi công bố. Không dùng nội dung đề xuất trong DOCX để thay thế các tài sản này.

## Giao diện GIEO 2027

Design system, phạm vi giao diện, nguồn ảnh và ma trận responsive: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Ảnh chụp kiểm chứng nằm trong `.artifacts/design`. Playwright dùng `.next-e2e` riêng để tránh xung đột với phiên dev cổng 3000.
