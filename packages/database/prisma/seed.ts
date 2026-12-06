import { resolve } from 'node:path';
import { config } from 'dotenv';
import argon2 from 'argon2';
import {
  Prisma,
  PrismaClient,
  ProjectStatus,
  ScopeType,
} from '../src/generated/prisma/client.js';
import { createPrismaAdapter } from '../src/adapter.js';
import { parsePageProps, type PageProps, type PageSlug } from '../src/pages.js';

/**
 * Seeds the database. Safe to run repeatedly: existing records are left as they are.
 *
 *   pnpm db:seed                          access, site settings, pages, draft records
 *   pnpm db:seed -- --sync-content        also overwrite page copy with the text below
 *   pnpm db:seed -- --demo                add SAMPLE content, events and members
 *   pnpm db:seed -- --demo-members        only add the SAMPLE members (tiered members page)
 *   pnpm db:seed -- --remove-demo         delete sample events and members
 *
 * Never use `--demo` on production: the sample copy is illustrative, not approved content.
 */

config({ path: resolve(process.cwd(), '../../.env'), quiet: true });
const prisma = new PrismaClient({ adapter: createPrismaAdapter() });

const siteStorageId = process.env.MEDIA_SITE_STORAGE_ID?.trim() || 'r2';

function siteImage(id: string, objectKey: string, mimeType: string, size: number) {
  return {
    id,
    url: '/api/v1/media/files/' + id,
    storageId: siteStorageId,
    objectKey,
    mimeType,
    size,
  } satisfies Prisma.MediaCreateInput;
}

// Stable IDs and object keys for the image files already stored under site/.
const siteImages = {
  batTrang: siteImage(
    '508e826a-2d93-4421-bd4a-21b7fda76314',
    'site/bat-trang.webp',
    'image/webp',
    197240,
  ),
  dongSon: siteImage(
    '38cea2f1-252e-4444-bcd2-d97e7bd12de4',
    'site/dong-son.webp',
    'image/webp',
    107954,
  ),
  logoLight: siteImage(
    '298a73ae-ba77-425d-9aff-cae30c890ed4',
    'site/gieo-logo.png',
    'image/png',
    99663,
  ),
  logoDark: siteImage(
    'd01e4112-a2d6-4a6e-964b-62f991e963c9',
    'site/gieo-logo-light.png',
    'image/png',
    68868,
  ),
  hoiAn: siteImage(
    '404add6d-7265-4c00-8136-db13356d01bd',
    'site/hoi-an.webp',
    'image/webp',
    327922,
  ),
  openUniversity: siteImage(
    '753e4e72-759c-4491-a9fd-3e91085fb286',
    'site/partners/dai-hoc-mo-tphcm.png',
    'image/png',
    18462,
  ),
  mbBank: siteImage(
    'f45133e0-3212-4f63-8bda-b203b8e9b8f0',
    'site/partners/mb-bank.png',
    'image/png',
    25894,
  ),
  terraces: siteImage(
    '08737037-9c3e-4c78-9c13-6c1d0b6077b5',
    'site/terraces.webp',
    'image/webp',
    293530,
  ),
};

const permissionSeeds = [
  ['system.dashboard', 'Xem bảng điều khiển quản trị'],
  ['page.read', 'Xem trang CMS'],
  ['page.edit', 'Biên tập trang và section'],
  ['page.review', 'Xét duyệt trang'],
  ['page.publish', 'Xuất bản hoặc lưu trữ trang'],
  ['member.portal', 'Xem tài liệu dành cho thành viên'],
  ['member.self', 'Quản lý dữ liệu của chính mình'],
  ['member.read', 'Xem hồ sơ thành viên theo phạm vi'],
  ['member.manage', 'Thêm, sửa và xóa hồ sơ thành viên'],
  ['member.export', 'Xuất dữ liệu thành viên'],
  ['project.read', 'Xem quản trị dự án'],
  ['project.edit', 'Quản lý dự án được giao'],
  ['event.read', 'Xem quản trị sự kiện'],
  ['event.edit', 'Quản lý sự kiện được giao'],
  ['event.register', 'Đăng ký tham dự'],
  ['event.checkin', 'Check-in/out trong sự kiện được giao'],
  ['event.export', 'Xuất danh sách sự kiện'],
  ['post.read', 'Xem bài viết CMS'],
  ['post.edit', 'Biên tập bài viết'],
  ['network.manage', 'Quản lý mạng lưới và nhóm'],
  ['partner.manage', 'Quản lý đối tác và quyền sử dụng logo'],
  ['media.read', 'Xem thư viện media'],
  ['media.manage', 'Tải lên và quản lý media'],
  ['contact.read', 'Xem yêu cầu liên hệ'],
  ['contact.manage', 'Phân công và xử lý liên hệ'],
  ['email.read', 'Xem mẫu và lịch sử email'],
  ['email.manage', 'Quản lý mẫu email'],
  ['report.read', 'Xem báo cáo'],
  ['report.export', 'Xuất báo cáo'],
  ['access.read', 'Xem vai trò và phân quyền'],
  ['access.manage', 'Cấp và thu hồi quyền'],
  ['settings.read', 'Xem cài đặt hệ thống'],
  ['settings.manage', 'Thay đổi cài đặt hệ thống'],
] as const;

const allPermissions = permissionSeeds.map(([code]) => code);

const roleSeeds = [
  {
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Toàn quyền hệ thống; tài khoản quản trị được giới hạn.',
    permissions: allPermissions,
  },
  {
    code: 'EXECUTIVE',
    name: 'Ban Điều hành',
    description: 'Duyệt hoạt động và xem báo cáo theo phạm vi.',
    permissions: [
      'system.dashboard',
      'page.read',
      'page.review',
      'page.publish',
      'member.read',
      'project.read',
      'event.read',
      'post.read',
      'report.read',
    ],
  },
  {
    code: 'MEMBER_ADMIN',
    name: 'Quản trị thành viên',
    description: 'Quản lý hồ sơ, mã thành viên và mạng lưới.',
    permissions: [
      'system.dashboard',
      'member.read',
      'member.manage',
      'member.export',
      'network.manage',
      'report.read',
      'report.export',
    ],
  },
  {
    code: 'PROJECT_ADMIN',
    name: 'Quản trị dự án',
    description: 'Quản lý dự án và nhân sự được giao.',
    permissions: [
      'system.dashboard',
      'project.read',
      'project.edit',
      'report.read',
    ],
  },
  {
    code: 'EVENT_ADMIN',
    name: 'Quản trị sự kiện',
    description: 'Quản lý đăng ký và vận hành sự kiện được giao.',
    permissions: [
      'system.dashboard',
      'event.read',
      'event.edit',
      'event.export',
      'event.checkin',
      'report.read',
    ],
  },
  {
    code: 'EDITOR',
    name: 'Biên tập viên',
    description: 'Soạn nháp và chỉnh sửa nội dung.',
    permissions: [
      'system.dashboard',
      'page.read',
      'page.edit',
      'post.read',
      'post.edit',
      'media.read',
      'media.manage',
    ],
  },
  {
    code: 'REVIEWER',
    name: 'Người duyệt nội dung',
    description: 'Xét duyệt và xuất bản nội dung trong phạm vi.',
    permissions: [
      'system.dashboard',
      'page.read',
      'page.review',
      'page.publish',
      'post.read',
      'project.read',
      'event.read',
    ],
  },
  {
    code: 'NETWORK_COORDINATOR',
    name: 'Điều phối mạng lưới',
    description: 'Quản lý nhóm thành viên.',
    permissions: [
      'system.dashboard',
      'member.read',
      'network.manage',
      'project.read',
      'event.read',
      'report.read',
    ],
  },
  {
    code: 'CHECKIN_STAFF',
    name: 'Nhân sự check-in',
    description: 'Chỉ quét QR tại sự kiện được giao.',
    permissions: ['event.read', 'event.checkin'],
  },
] as const;

const pillarItems = [
  {
    title: 'Di sản văn hóa',
    description: 'Gìn giữ, nghiên cứu và lan tỏa các giá trị di sản Việt Nam.',
    href: '/projects?field=heritage',
    image: siteImages.dongSon.url,
  },
  {
    title: 'Giáo dục thế hệ trẻ',
    description: 'Đưa tri thức và trải nghiệm văn hóa đến gần hơn với thế hệ trẻ.',
    href: '/projects?field=education',
    image: siteImages.hoiAn.url,
  },
  {
    title: 'Nghệ thuật & sáng tạo',
    description: 'Khơi mở sáng tạo liên ngành từ mạch nguồn văn hóa dân tộc.',
    href: '/projects?field=arts',
    image: siteImages.batTrang.url,
  },
  {
    title: 'Môi trường & bền vững',
    description: 'Hành động có trách nhiệm với môi trường và tương lai chung.',
    href: '/projects?field=environment',
    image: siteImages.terraces.url,
  },
  {
    title: 'Trách nhiệm cộng đồng',
    description: 'Kết nối nguồn lực để tạo ra những giá trị thiết thực cho cộng đồng.',
    href: '/projects?field=community',
    image: siteImages.hoiAn.url,
  },
];


/** Default copy of every public page. Each entry is validated against its props contract. */
const pageSeeds: { [S in PageSlug]: { name: string; props: PageProps<S> } } = {
  home: {
    name: 'Trang chủ',
    props: {
      seo: {
        title: 'GIEO – Hành trình Di sản Văn hóa Cộng đồng',
        description:
          'GIEO – Hành trình Di sản Văn hóa Cộng đồng, kết nối thế hệ trẻ gìn giữ bản sắc Việt Nam, lan tỏa giá trị văn hóa và chủ động kiến tạo tương lai bền vững.',
      },
      hero: {
        title: 'GIEO GIÁ TRỊ – NỐI DI SẢN – KIẾN TẠO TƯƠNG LAI',
        image: siteImages.hoiAn.url,
        description:
          'Tiếp nối mạch nguồn văn hóa yêu nước của dân tộc Việt Nam, GIEO kết nối những con người cùng chung khát vọng gìn giữ di sản, lan tỏa giá trị văn hóa, gắn bó với nhân dân và chủ động hành động vì một tương lai phát triển bền vững.',
        actions: [
          { label: 'Khám phá hành trình', href: '/about' },
        ],
      },
      intro: {
        eyebrow: 'GIEO LÀ GÌ',
        title: 'Từ những hạt mầm đến những giá trị bền vững',
        image: siteImages.dongSon.url,
        paragraphs: [
          'GIEO là cộng đồng kết nối các cá nhân, chuyên gia, nhà nghiên cứu, nghệ sĩ và thế hệ trẻ cùng gìn giữ, phát huy và sáng tạo các giá trị di sản văn hóa Việt Nam.',
          'Qua những hành trình thực tiễn, GIEO đưa di sản đến gần đời sống, khơi dậy trách nhiệm xã hội và vai trò chủ động của mỗi người.',
        ],
        link: { label: 'Tìm hiểu về GIEO', href: '/about' },
      },
      pillars: {
        eyebrow: 'TRỤ CỘT HOẠT ĐỘNG',
        title: 'Năm trụ cột, một hành trình chung',
        description:
          'Mỗi trụ cột là một lối vào hành trình: chọn lĩnh vực để khám phá các dự án đang được gieo.',
        items: pillarItems,
      },
      stats: {
        eyebrow: 'NHỮNG CON SỐ',
        title: 'Hành trình được đo bằng đóng góp thật',
        link: { label: 'Xem lộ trình 2026–2030', href: '/about#timeline' },
      },
      projects: {
        eyebrow: 'DỰ ÁN NỔI BẬT',
        title: 'Sáng kiến tiêu biểu của cộng đồng',
        limit: 6,
        emptyMessage: 'Các dự án sẽ xuất hiện sau khi được công bố.',
        link: { label: 'Xem tất cả dự án', href: '/projects' },
      },
      events: {
        eyebrow: 'ĐANG MỞ ĐĂNG KÝ',
        title: 'Điểm hẹn sắp diễn ra',
        limit: 6,
        emptyMessage: 'Sự kiện chỉ được công bố khi ngày, địa điểm và quy mô đã được xác nhận.',
        link: { label: 'Toàn bộ lịch sự kiện', href: '/events' },
      },
      members: {
        eyebrow: 'GƯƠNG MẶT GIEO',
        title: 'Cố vấn, sáng lập và thành viên tiêu biểu',
        limit: 8,
        emptyMessage: 'Chỉ hồ sơ được đặt công khai mới xuất hiện tại đây.',
        link: { label: 'Danh bạ cộng đồng', href: '/members' },
      },
      news: {
        eyebrow: 'MỚI CẬP NHẬT',
        title: 'Câu chuyện mới từ hành trình',
        limit: 6,
        emptyMessage: 'Các bài viết đang được biên tập và kiểm chứng trước khi xuất bản.',
        link: { label: 'Đọc tất cả tin tức', href: '/news' },
      },
      partners: {
        eyebrow: 'MẠNG LƯỚI',
        title: 'Đơn vị đồng hành',
      },
    },
  },
  about: {
    name: 'Giới thiệu',
    props: {
      seo: {
        title: 'Về Cộng đồng GIEO – Tầm nhìn và Sứ mệnh',
        description:
          'Câu chuyện hình thành, tầm nhìn, sứ mệnh, giá trị cốt lõi, cơ cấu và lộ trình phát triển của Cộng đồng GIEO.',
      },
      hero: {
        eyebrow: 'GIỚI THIỆU',
        title: 'Về Cộng đồng GIEO',
        description: 'Cộng đồng độc lập, kết nối di sản văn hóa và phát triển bền vững chủ động.',
      },
      story: {
        eyebrow: 'CÂU CHUYỆN GIEO',
        title: 'Khát vọng tiếp nối mạch nguồn văn hóa yêu nước',
        image: siteImages.batTrang.url,
        paragraphs: [
          'GIEO – Hành trình Di sản Văn hóa Cộng đồng được hình thành từ khát vọng tiếp nối mạch nguồn văn hóa yêu nước của dân tộc Việt Nam, đưa những giá trị di sản trở thành nguồn lực sống động trong đời sống đương đại.',
          'GIEO không chỉ gìn giữ những giá trị đã được trao truyền qua nhiều thế hệ, mà còn khuyến khích cộng đồng chủ động tìm hiểu, thực hành, sáng tạo và lan tỏa những giá trị ấy bằng hành động cụ thể.',
          'Từ văn hóa, nghệ thuật, giáo dục đến môi trường và các sáng kiến xã hội, GIEO kết nối con người với di sản, con người với cộng đồng và thế hệ hôm nay với tương lai đất nước.',
        ],
      },
      vision: {
        eyebrow: 'TẦM NHÌN & SỨ MỆNH',
        title: 'Định hướng cho chặng đường dài',
        vision:
          'Trở thành cộng đồng hành động vì di sản văn hóa và phát triển bền vững chủ động có sức lan tỏa rộng khắp Việt Nam, đưa tinh hoa dân tộc đến với thế hệ trẻ và bạn bè quốc tế.',
        mission:
          'Kết nối con người, tri thức và nguồn lực xã hội để bảo tồn, phát huy, sáng tạo giá trị di sản; thúc đẩy tinh thần yêu nước, trách nhiệm cộng đồng và năng lực chủ động kiến tạo tương lai.',
      },
      values: {
        eyebrow: 'GIÁ TRỊ CỐT LÕI',
        title: 'Sáu giá trị dẫn dắt mỗi hành động',
        items: [
          { title: 'Yêu nước', description: 'Tiếp nối mạch nguồn văn hóa dân tộc.' },
          { title: 'Bản sắc', description: 'Trân trọng, gìn giữ và phát huy tinh hoa Việt Nam.' },
          { title: 'Tri thức', description: 'Học hỏi, nghiên cứu, chia sẻ hiểu biết.' },
          { title: 'Sáng tạo', description: 'Đưa di sản vào đời sống đương đại.' },
          { title: 'Cộng đồng', description: 'Gắn bó với nhân dân, kết nối và sẻ chia.' },
          { title: 'Chủ động', description: 'Hành động có trách nhiệm vì tương lai.' },
        ],
      },
      pillars: { eyebrow: 'LĨNH VỰC HOẠT ĐỘNG', title: 'Năm trụ cột triển khai' },
      timeline: {
        eyebrow: 'LỘ TRÌNH 2026–2030',
        title: 'Từ gieo hạt đến kiến tạo',
        items: [
          {
            period: '2026',
            title: 'Gieo hạt',
            description: 'Hình thành đội ngũ đầu tiên, mục tiêu 100 thành viên.',
          },
          {
            period: '2027',
            title: 'Kết nối',
            description: 'Mở rộng mạng lưới, mục tiêu 10.000 thành viên.',
          },
          {
            period: '2028–2029',
            title: 'Lan tỏa',
            description: 'Nhân rộng mô hình tới trường học và địa phương.',
          },
          {
            period: '2030',
            title: 'Kiến tạo',
            description: 'Cộng đồng 100.000 thành viên trên khắp Việt Nam.',
          },
        ],
      },
      organization: {
        eyebrow: 'CƠ CẤU TỔ CHỨC',
        title: 'Từ Hội đồng Cố vấn đến từng tình nguyện viên',
        description:
          'Cơ cấu là phương án đề xuất và chỉ được công bố chính thức sau khi nhân sự, danh xưng được phê duyệt.',
        items: ['Hội đồng Cố vấn', 'Ban Điều hành', 'Thành viên và tình nguyện viên'],
      },
      goals: {
        eyebrow: 'MỤC TIÊU',
        title: 'Phát triển mạng lưới bằng giá trị thật',
        description:
          'Phát triển mạng lưới trường học, địa phương và chuyên gia; triển khai các dự án di sản, giáo dục, nghệ thuật, môi trường và cộng đồng.',
      },
      cta: {
        eyebrow: 'THAM GIA GIEO',
        title: 'Cùng viết tiếp hành trình',
        description: 'Bắt đầu bằng tri thức, kỹ năng hoặc một hành động nhỏ mà bạn có thể chia sẻ.',
        actions: [
          { label: 'Khám phá dự án', href: '/projects' },
        ],
      },
    },
  },
  projects: {
    name: 'Dự án',
    props: {
      seo: {
        title: 'Dự án Di sản Văn hóa và Cộng đồng – GIEO',
        description: 'Khám phá các dự án và sáng kiến của cộng đồng GIEO.',
      },
      hero: {
        eyebrow: 'DỰ ÁN',
        title: 'Những hành trình đang được gieo',
        description: 'Khám phá các dự án và sáng kiến của cộng đồng GIEO.',
      },
      listing: {
        emptyMessage: 'Chưa có dự án phù hợp. Hãy đặt lại bộ lọc hoặc thử từ khóa khác.',
      },
    },
  },
  events: {
    name: 'Sự kiện',
    props: {
      seo: {
        title: 'Sự kiện, Triển lãm và Hoạt động GIEO',
        description: 'Những điểm hẹn kết nối văn hóa, tri thức và cộng đồng.',
      },
      hero: {
        eyebrow: 'SỰ KIỆN',
        title: 'Sự kiện GIEO',
        description:
          'Những điểm hẹn kết nối văn hóa, tri thức và cộng đồng: triển lãm, Unitour, diễn đàn, hội thảo, workshop và hoạt động thiện nguyện.',
      },
      listing: {
        emptyMessage:
          'Chưa có sự kiện phù hợp. Lịch chỉ được công bố khi ngày, địa điểm và quy mô đã được xác nhận.',
      },
    },
  },
  news: {
    name: 'Tin tức',
    props: {
      seo: {
        title: 'Tin tức và Dấu ấn Hành trình GIEO',
        description:
          'Nơi lưu giữ những câu chuyện, hành động và giá trị được gieo trên hành trình GIEO.',
      },
      hero: {
        eyebrow: 'TIN TỨC',
        title: 'Tin tức & Dấu ấn GIEO',
        description:
          'Nơi lưu giữ những câu chuyện, hành động và giá trị được gieo trên hành trình gìn giữ di sản văn hóa, kết nối cộng đồng và chủ động kiến tạo tương lai.',
      },
      listing: {
        emptyMessage:
          'Chưa có bài viết phù hợp. Các bài khởi tạo đang được biên tập và kiểm chứng trước khi xuất bản.',
      },
    },
  },
  members: {
    name: 'Thành viên',
    props: {
      seo: {
        title: 'Thành viên và Mạng lưới Cộng đồng GIEO',
        description:
          'Cộng đồng GIEO hội tụ những con người cùng khát vọng gìn giữ và phát huy di sản văn hóa Việt Nam.',
      },
      hero: {
        eyebrow: 'THÀNH VIÊN',
        title: 'Mỗi người là một hạt mầm – Mỗi hành động là một giá trị được gieo',
        description:
          'Cộng đồng GIEO hội tụ những con người cùng khát vọng gìn giữ và phát huy di sản văn hóa Việt Nam. Mỗi thành viên, bằng tri thức, năng lực và hành động của mình, đều có thể đóng góp vào hành trình kiến tạo giá trị bền vững.',
      },
      listing: {
        emptyMessage:
          'Chưa có hồ sơ đồng ý công khai trong nhóm này. Thông tin liên hệ cá nhân không bao giờ xuất hiện trong danh bạ.',
      },
      cta: {
        eyebrow: 'GIA NHẬP GIEO',
        title: 'Kết nối với GIEO',
        description:
          'Tìm hiểu và kết nối với cộng đồng GIEO.',
        actions: [{ label: 'Liên hệ GIEO', href: '/contact' }],
        hidden: true,
      },
    },
  },
  contact: {
    name: 'Liên hệ',
    props: {
      seo: {
        title: 'Liên hệ và Đồng hành cùng GIEO',
        description:
          'Kết nối hợp tác tổ chức, đồng hành dự án, chuyên gia, trường học và nguồn lực cùng cộng đồng GIEO.',
      },
      hero: {
        eyebrow: 'LIÊN HỆ',
        title: 'Cùng GIEO những giá trị tốt đẹp',
        description:
          'GIEO luôn rộng mở kết nối với các cá nhân, tổ chức, trường học, doanh nghiệp và chuyên gia có chung khát vọng gìn giữ di sản văn hóa, phát triển cộng đồng và kiến tạo tương lai bền vững. Mỗi sự kết nối là một cơ hội để những giá trị tốt đẹp tiếp tục được gieo và lan tỏa.',
      },
      form: {
        title: 'Gửi nhu cầu kết nối',
        successMessage:
          'GIEO đã tiếp nhận thông tin kết nối của bạn. Bộ phận phụ trách sẽ phản hồi qua thông tin liên hệ bạn đã cung cấp.',
      },
    },
  },
};

const projectSeeds = [
  [
    'hanh-trinh-di-san-van-hoa-trong-dong',
    'Hành trình Di sản Cộng đồng – Văn hóa Trống đồng Việt Nam',
    'Nghiên cứu, hệ thống hóa và lan tỏa văn hóa trống đồng bằng tác phẩm Sơn mài Hội họa Công nghệ, tư liệu và triển lãm; hướng đến 350 tác phẩm và tài liệu tương ứng năm 2030.',
    'Di sản văn hóa',
    siteImages.dongSon.url,
  ],
  [
    '100-nam-son-mai-hoi-hoa-viet-nam',
    'Hành trình 100 năm Sơn mài Hội họa Việt Nam (1930–2030)',
    'Kết nối nghệ sĩ, nhà nghiên cứu, sinh viên và cộng đồng qua triển lãm, workshop, hội thảo và sáng tạo liên ngành.',
    'Nghệ thuật & sáng tạo',
    siteImages.batTrang.url,
  ],
  [
    'gieo-unitour',
    'GIEO Unitour',
    'Đưa di sản, tri thức và sáng kiến cộng đồng tới sinh viên thông qua trải nghiệm tại trường đại học, cao đẳng.',
    'Giáo dục thế hệ trẻ',
    siteImages.hoiAn.url,
  ],
  [
    'hanh-trinh-di-san-xanh',
    'Hành trình Di sản Xanh',
    'Thúc đẩy trách nhiệm môi trường, phát triển không gian xanh; hướng đến mục tiêu một triệu cây xanh.',
    'Môi trường & bền vững',
    siteImages.terraces.url,
  ],
  [
    'bo-suu-tap-hoa-van-viet-nam',
    'Bộ sưu tập Hoa văn Việt Nam',
    'Sưu tầm, nghiên cứu, số hóa hoa văn truyền thống phục vụ giáo dục, thiết kế và sản phẩm văn hóa.',
    'Di sản văn hóa',
    siteImages.dongSon.url,
  ],
  [
    'bo-suu-tap-cay-co-hoa-viet-nam',
    'Bộ sưu tập Cây có hoa Việt Nam',
    'Xây dựng tư liệu số về cây có hoa, lan tỏa tri thức thiên nhiên và đa dạng sinh học.',
    'Môi trường & bền vững',
    siteImages.terraces.url,
  ],
  [
    'hanh-trinh-viet-phuc',
    'Hành trình Việt phục',
    'Lan tỏa giá trị trang phục truyền thống qua diễu hành, trình diễn, nghiên cứu và trải nghiệm.',
    'Di sản văn hóa',
    siteImages.dongSon.url,
  ],
  [
    'viet-nam-tu-te',
    'Việt Nam Tử Tế',
    'Lan tỏa hành động đẹp, sáng kiến xã hội và câu chuyện nhân văn.',
    'Trách nhiệm cộng đồng',
    siteImages.hoiAn.url,
  ],
  [
    'ngo-edu',
    'Ngõ Edu',
    'Kết nối tri thức, giáo dục trải nghiệm và cơ hội học tập cho thế hệ trẻ.',
    'Giáo dục thế hệ trẻ',
    siteImages.hoiAn.url,
  ],
  [
    'ca-heo-xanh',
    'Cá Heo Xanh',
    'Nâng cao nhận thức và thúc đẩy hành động vì môi trường nước, hệ sinh thái biển.',
    'Môi trường & bền vững',
    siteImages.terraces.url,
  ],
  [
    'hoa-gieo-thu-vien',
    'Hoa GIEO Thư viện',
    'Kết nối nguồn lực xây dựng không gian đọc, lan tỏa văn hóa đọc và tiếp cận tri thức.',
    'Giáo dục thế hệ trẻ',
    siteImages.hoiAn.url,
  ],
] as const;

const postSeeds = [
  [
    'gieo-hanh-trinh-tiep-noi-mach-nguon-van-hoa',
    'GIEO – Hành trình tiếp nối mạch nguồn văn hóa Việt Nam',
  ],
  ['tu-di-san-den-trach-nhiem-cong-dong', 'Từ di sản đến trách nhiệm cộng đồng của thế hệ trẻ'],
  [
    'khong-gian-van-hoa-trong-dong-viet-nam',
    'Không gian Văn hóa Trống đồng Việt Nam – Mạch ngầm tinh hoa Việt Nam',
  ],
  ['hanh-trinh-100-nam-son-mai-hoi-hoa', 'Hành trình 100 năm Sơn mài Hội họa Việt Nam'],
  ['gieo-tai-ngay-hoi-van-hoa-2026', 'GIEO tại Ngày hội Văn hóa năm 2026'],
  ['tu-ban-lang-den-giang-duong', 'Từ bản làng đến giảng đường – Bước chân ươm mầm'],
  [
    'gieo-unitour-dua-di-san-den-gan-sinh-vien',
    'GIEO Unitour – Đưa di sản đến gần hơn với sinh viên',
  ],
  [
    'hanh-trinh-di-san-xanh-mot-trieu-cay-xanh',
    'Hành trình Di sản Xanh và mục tiêu một triệu cây xanh',
  ],
  ['phat-trien-mang-luoi-cong-dong-gieo-2027', 'Phát triển mạng lưới Cộng đồng GIEO năm 2027'],
  ['thong-bao-dang-ky-thanh-vien-gieo-2027', 'Thông báo đăng ký trở thành thành viên GIEO 2027'],
] as const;

const eventSeeds = [
  ['gieo-unitour-2027', 'GIEO Unitour 2027', siteImages.hoiAn.url],
  [
    'trien-lam-gieo-son-mai-hoi-hoa-viet-nam',
    'Triển lãm GIEO – Sơn mài Hội họa Việt Nam',
    siteImages.batTrang.url,
  ],
  [
    'dien-dan-nhan-luc-doi-moi-sang-tao-tre',
    'Diễn đàn Nhân lực Đổi mới Sáng tạo Trẻ',
    siteImages.batTrang.url,
  ],
] as const;

const uncategorizedNews = 'Chưa phân loại';

const newsCategorySeeds = new Map([
  ['TT01', 'Tin hoạt động'],
  ['TT02', 'Dấu ấn GIEO'],
  ['TT03', 'Câu chuyện GIEO'],
  ['TT04', 'Tri thức Di sản'],
  ['TT05', 'Góc nhìn chuyên gia'],
  ['TT06', 'Người GIEO'],
  ['TT07', 'Thông báo'],
  ['TT08', 'Báo chí nói về GIEO'],
]);

const eventCategorySeeds = new Map([
  ['SK01', 'Triển lãm'],
  ['SK02', 'Unitour'],
  ['SK03', 'Diễn đàn'],
  ['SK04', 'Hội thảo'],
  ['SK05', 'Talkshow'],
  ['SK06', 'Workshop'],
  ['SK07', 'Môi trường'],
  ['SK08', 'Thiện nguyện'],
  ['SK09', 'Sinh hoạt cộng đồng'],
]);

const groupSeeds = [
  ['ADVISORY', 'Hội đồng Cố vấn'],
  ['FOUNDER', 'Thành viên sáng lập'],
  ['EXECUTIVE_BOARD', 'Ban Điều hành'],
  ['CORE_MEMBER', 'Thành viên nòng cốt'],
  ['AMBASSADOR', 'Đại sứ GIEO'],
  ['NETWORK', 'Mạng lưới trường học/địa phương'],
  ['COMMUNITY_MEMBER', 'Thành viên cộng đồng'],
] as const;

/** The website's settings (one row); the header lists the pages, so only the footer has menus. */
const siteSettingSeed = {
  name: 'GIEO – Hành trình Di sản Văn hóa Cộng đồng',
  shortName: 'GIEO',
  slogan: 'Gieo giá trị – Nối di sản – Kiến tạo tương lai',
  description: 'Cộng đồng độc lập, kết nối di sản văn hóa và phát triển bền vững chủ động.',
  logoLight: siteImages.logoLight.url,
  logoDark: siteImages.logoDark.url,
  contact: {
    address: null,
    hotline: null,
    email: null,
    website: null,
    fanpage: null,
    tiktok: null,
    youtube: null,
  },
  footer: {
    columns: [
      {
        title: 'Khám phá',
        links: [
          { label: 'Giới thiệu', href: '/about' },
          { label: 'Dự án', href: '/projects' },
          { label: 'Thành viên', href: '/members' },
          { label: 'Tin tức', href: '/news' },
          { label: 'Sự kiện', href: '/events' },
        ],
      },
      {
        title: 'Kết nối',
        links: [
          { label: 'Hợp tác dự án', href: '/contact' },
          { label: 'Mạng lưới cộng đồng', href: '/members' },
          { label: 'Liên hệ', href: '/contact' },
        ],
      },
    ],
  },
  theme: {
    primary: '#0A6B33',
    primaryDark: '#072315',
    sprout: '#5CC445',
    surface: '#F0F4EE',
    white: '#FAF9F5',
    ink: '#101E17',
    muted: '#3F5248',
    border: '#DCE3DC',
    controlRadius: 6,
    cardRadius: 6,
    contentWidth: 1320,
  },
} satisfies Omit<Prisma.SiteSettingCreateInput, 'id'>;

const emailTemplateSeeds = [
  [
    'account-created',
    'Tài khoản mới',
    'Tài khoản GIEO của bạn',
    'Xin chào {{fullName}},\n\nQuản trị viên đã tạo tài khoản GIEO cho bạn với email {{email}}.\n\nĐặt mật khẩu để đăng nhập tại: {{setPasswordUrl}}\n\nĐường dẫn có hiệu lực trong {{expiryHours}} giờ.',
    ['fullName', 'email', 'setPasswordUrl', 'expiryHours'],
  ],
  [
    'reset-password',
    'Đặt lại mật khẩu',
    'Yêu cầu đặt lại mật khẩu GIEO',
    'Xin chào {{fullName}},\n\nBạn có thể đặt lại mật khẩu tại: {{resetUrl}}\n\nNếu không phải bạn yêu cầu, hãy bỏ qua email này.',
    ['fullName', 'resetUrl'],
  ],
  [
    'contact-received',
    'Tiếp nhận liên hệ',
    'GIEO đã tiếp nhận thông tin kết nối',
    'Xin chào {{fullName}},\n\nGIEO đã tiếp nhận yêu cầu của bạn. Bộ phận phụ trách sẽ phản hồi qua thông tin liên hệ bạn đã cung cấp.',
    ['fullName'],
  ],
  [
    'event-registration',
    'Xác nhận đăng ký sự kiện',
    'Xác nhận đăng ký {{eventTitle}}',
    'Xin chào {{fullName}},\n\nTrạng thái đăng ký của bạn là {{status}}. Thông tin tham dự: {{eventUrl}}',
    ['fullName', 'eventTitle', 'status', 'eventUrl'],
  ],
] as const;

async function seedAccess() {
  for (const [code, description] of permissionSeeds) {
    await prisma.permission.upsert({
      where: { code },
      update: { description },
      create: { code, description },
    });
  }
  for (const roleSeed of roleSeeds) {
    const role = await prisma.role.upsert({
      where: { code: roleSeed.code },
      update: { name: roleSeed.name, description: roleSeed.description },
      create: { code: roleSeed.code, name: roleSeed.name, description: roleSeed.description },
    });
    const permissions = await prisma.permission.findMany({
      where: { code: { in: [...roleSeed.permissions] } },
    });
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
      skipDuplicates: true,
    });
  }
}

async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password || password.length < 16) {
    throw new Error(
      'SEED_ADMIN_EMAIL and a unique SEED_ADMIN_PASSWORD (16+ characters) are required.',
    );
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  const admin =
    existing ??
    (await prisma.user.create({
      data: {
        email,
        fullName: 'Quản trị hệ thống GIEO',
        passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
        emailVerifiedAt: new Date(),
      },
    }));
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
  await prisma.userRole.upsert({
    where: {
      userId_roleId_scopeType_scopeId: {
        userId: admin.id,
        roleId: role.id,
        scopeType: ScopeType.GLOBAL,
        scopeId: '',
      },
    },
    update: {},
    create: { userId: admin.id, roleId: role.id, scopeType: ScopeType.GLOBAL, scopeId: '' },
  });
  return admin;
}

async function seedTaxonomy() {
  await prisma.newsCategory.createMany({
    data: [uncategorizedNews, ...newsCategorySeeds.values()].map((name) => ({ name })),
    skipDuplicates: true,
  });
  await prisma.eventCategory.createMany({
    data: Array.from(eventCategorySeeds.values(), (name) => ({ name })),
    skipDuplicates: true,
  });
  await prisma.projectCategory.createMany({
    data: Array.from(new Set(projectSeeds.map(([, , , field]) => field)), (name) => ({ name })),
    skipDuplicates: true,
  });
  for (const [code, name] of groupSeeds) {
    await prisma.memberGroup.upsert({ where: { code }, update: {}, create: { code, name } });
  }
}

/** Confirmed partners shown on the home page. */
const partnerSeeds = [
  {
    name: 'Trường Đại học Mở TP. Hồ Chí Minh',
    logoUrl: siteImages.openUniversity.url,
  },
  {
    name: 'MB Bank',
    logoUrl: siteImages.mbBank.url,
  },
];

/**
 * `pnpm db:seed -- --sync-content` (or SEED_SYNC_CONTENT=1) overwrites the public page copy of an
 * existing database with the text above. Without the flag, seeding never touches CMS-edited content.
 */
const syncContent =
  process.argv.includes('--sync-content') || process.env.SEED_SYNC_CONTENT === '1';

async function seedContent() {
  await prisma.media.createMany({ data: Object.values(siteImages), skipDuplicates: true });
  // Created once; later runs keep what admins changed.
  await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, ...siteSettingSeed },
  });
  for (const slug of Object.keys(pageSeeds) as PageSlug[]) {
    const { name } = pageSeeds[slug];
    const parsed = parsePageProps(slug, pageSeeds[slug].props);
    if (!parsed.success)
      throw new Error(
        `Seed props of page "${slug}" break the contract: ` +
          parsed.issues.map((issue) => `${issue.path}: ${issue.message}`).join('; '),
      );
    const props = parsed.data as Prisma.InputJsonValue;
    let updatedProps = props;
    if (syncContent && slug === 'news') {
      const current = await prisma.page.findUnique({ where: { slug }, select: { props: true } });
      const existing = parsePageProps('news', current?.props);
      if (existing.success && existing.data.featuredPostId)
        updatedProps = { ...parsed.data, featuredPostId: existing.data.featuredPostId };
    }
    await prisma.page.upsert({
      where: { slug },
      update: syncContent ? { name, props: updatedProps } : {},
      create: { slug, name, props },
    });
  }
  // Partners have no unique key besides the id: create each one only if its name is new.
  for (const partner of partnerSeeds) {
    const existing = await prisma.partner.findFirst({ where: { name: partner.name } });
    if (!existing) await prisma.partner.create({ data: partner });
  }
  for (const [code, name, subject, bodyText, variables] of emailTemplateSeeds) {
    await prisma.emailTemplate.upsert({
      where: { code },
      update: {},
      create: { code, name, subject, bodyText, variables },
    });
  }
  for (const [slug, name, summary, field, coverImageUrl] of projectSeeds) {
    await prisma.project.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name,
        summary,
        coverImageUrl,
        category: { connect: { name: field } },
        content: '',
      },
    });
  }
  const draftCategory = await prisma.newsCategory.findUniqueOrThrow({
    where: { name: uncategorizedNews },
    select: { id: true },
  });
  for (const [slug, title] of postSeeds) {
    await prisma.news.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        title,
        sapo: '',
        content: '',
        categoryId: draftCategory.id,
        coverImageUrl: siteImages.dongSon.url,
      },
    });
  }
  for (const [slug, title, coverImageUrl] of eventSeeds) {
    await prisma.event.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        title,
        summary: '',
        content: '',
        coverImageUrl,
      },
    });
  }
}

/* ---------------------------------------------------------------------------------------------
   SAMPLE DATA (`--demo`): fills in project and news details and adds sample events.
   `--remove-demo` deletes sample events.
--------------------------------------------------------------------------------------------- */
const demoProjects: Array<{
  slug: string;
  status: ProjectStatus;
  startsAt: string;
  content: string;
}> = [
  {
    slug: 'hanh-trinh-di-san-van-hoa-trong-dong',
    status: ProjectStatus.ACTIVE,
    startsAt: '2026-03-01',
    content:
      'Dự án khảo sát, ghi chép và số hóa hoa văn trên các trống đồng tiêu biểu, phối hợp cùng nhà nghiên cứu và họa sĩ sơn mài.\n\nMỗi năm, nhóm dự án tổ chức một đợt triển lãm lưu động giới thiệu tác phẩm và tư liệu tới học sinh, sinh viên.',
  },
  {
    slug: '100-nam-son-mai-hoi-hoa-viet-nam',
    status: ProjectStatus.ACTIVE,
    startsAt: '2026-05-15',
    content:
      'Chuỗi hoạt động kỷ niệm chặng đường gần 100 năm của sơn mài hội họa Việt Nam: triển lãm, workshop vẽ sơn mài và hội thảo chuyên đề.\n\nDự án kết nối nghệ nhân, họa sĩ trẻ và sinh viên mỹ thuật trong cùng một không gian sáng tạo.',
  },
  {
    slug: 'gieo-unitour',
    status: ProjectStatus.ACTIVE,
    startsAt: '2026-09-01',
    content:
      'GIEO Unitour mang triển lãm thu nhỏ, talkshow và trải nghiệm di sản tới các trường đại học, cao đẳng.\n\nMỗi điểm dừng có một nhóm sinh viên tình nguyện đồng hành cùng ban tổ chức.',
  },
  {
    slug: 'hanh-trinh-di-san-xanh',
    status: ProjectStatus.PLANNED,
    startsAt: '2027-03-12',
    content:
      'Hành trình trồng và chăm sóc cây xanh tại trường học, khu dân cư và di tích, gắn với giáo dục ý thức bảo vệ môi trường.\n\nMỗi cây được gắn mã theo dõi để cộng đồng cùng cập nhật quá trình phát triển.',
  },
  {
    slug: 'bo-suu-tap-hoa-van-viet-nam',
    status: ProjectStatus.ACTIVE,
    startsAt: '2026-06-01',
    content:
      'Sưu tầm và số hóa hoa văn truyền thống từ gốm, vải, kiến trúc đình chùa để xây dựng thư viện mở phục vụ giáo dục và thiết kế.',
  },
  {
    slug: 'hanh-trinh-viet-phuc',
    status: ProjectStatus.PLANNED,
    startsAt: '2027-02-01',
    content:
      'Lan tỏa vẻ đẹp trang phục truyền thống qua diễu hành, trình diễn và các buổi trò chuyện cùng nhà nghiên cứu cổ phục.',
  },
];

const demoEvents: Array<{
  slug: string;
  title: string;
  summary: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  category: string;
  projectSlug?: string;
  coverImageUrl: string;
}> = [
  {
    slug: 'demo-gieo-unitour-dai-hoc-van-hoa',
    coverImageUrl: siteImages.hoiAn.url,
    title: 'GIEO Unitour 2027 – Chặng Đại học Văn hóa Hà Nội',
    summary: 'Triển lãm thu nhỏ, talkshow di sản và góc trải nghiệm sơn mài dành cho sinh viên.',
    venue: 'Đại học Văn hóa Hà Nội',
    startsAt: '2027-03-14T08:00:00+07:00',
    endsAt: '2027-03-14T17:00:00+07:00',
    category: 'SK02',
    projectSlug: 'gieo-unitour',
  },
  {
    slug: 'demo-trien-lam-son-mai-hoi-hoa',
    coverImageUrl: siteImages.batTrang.url,
    title: 'Triển lãm “Sắc son” – Sơn mài Hội họa Việt Nam',
    summary: 'Giới thiệu 60 tác phẩm sơn mài của họa sĩ trẻ cùng tư liệu về lịch sử chất liệu.',
    venue: 'Bảo tàng Mỹ thuật Việt Nam',
    startsAt: '2027-04-05T09:00:00+07:00',
    endsAt: '2027-04-20T17:00:00+07:00',
    category: 'SK01',
    projectSlug: '100-nam-son-mai-hoi-hoa-viet-nam',
  },
  {
    slug: 'demo-workshop-hoa-van-trong-dong',
    coverImageUrl: siteImages.dongSon.url,
    title: 'Workshop: Vẽ lại hoa văn trống đồng',
    summary: 'Buổi thực hành cùng họa sĩ, tìm hiểu ý nghĩa các vành hoa văn trên mặt trống đồng.',
    venue: 'Không gian sáng tạo GIEO',
    startsAt: '2027-04-26T14:00:00+07:00',
    endsAt: '2027-04-26T17:00:00+07:00',
    category: 'SK06',
    projectSlug: 'hanh-trinh-di-san-van-hoa-trong-dong',
  },
  {
    slug: 'demo-ngay-hoi-di-san-xanh',
    coverImageUrl: siteImages.terraces.url,
    title: 'Ngày hội Di sản Xanh – Trồng cây tại di tích',
    summary: 'Tình nguyện viên cùng người dân trồng và chăm sóc cây xanh quanh khu di tích.',
    venue: 'Khu di tích Cổ Loa',
    startsAt: '2027-05-10T07:00:00+07:00',
    endsAt: '2027-05-10T11:30:00+07:00',
    category: 'SK07',
    projectSlug: 'hanh-trinh-di-san-xanh',
  },
  {
    slug: 'demo-talkshow-viet-phuc',
    coverImageUrl: siteImages.hoiAn.url,
    title: 'Talkshow: Việt phục trong đời sống hôm nay',
    summary:
      'Trò chuyện cùng nhà nghiên cứu cổ phục và nhà thiết kế trẻ về trang phục truyền thống.',
    venue: 'Nhà văn hóa Thanh niên',
    startsAt: '2027-06-07T18:30:00+07:00',
    endsAt: '2027-06-07T21:00:00+07:00',
    category: 'SK05',
    projectSlug: 'hanh-trinh-viet-phuc',
  },
  {
    slug: 'demo-dien-dan-nhan-luc-tre',
    coverImageUrl: siteImages.batTrang.url,
    title: 'Diễn đàn Nhân lực Đổi mới Sáng tạo Trẻ 2027',
    summary: 'Gặp gỡ các nhóm sáng kiến trẻ về văn hóa, giáo dục và môi trường.',
    venue: 'Trung tâm Hội nghị Quốc gia',
    startsAt: '2027-07-18T08:30:00+07:00',
    endsAt: '2027-07-18T16:30:00+07:00',
    category: 'SK03',
  },
];

const demoFeaturedPostSlug = 'gieo-hanh-trinh-tiep-noi-mach-nguon-van-hoa';

const demoPosts: Array<{
  slug: string;
  category: string;
  publishedAt: string;
  sapo: string;
  content: string;
}> = [
  {
    slug: demoFeaturedPostSlug,
    category: 'TT03',
    publishedAt: '2026-11-25',
    sapo: 'Từ một nhóm nhỏ những người yêu di sản, GIEO đang trở thành điểm hẹn của người trẻ muốn hành động vì văn hóa Việt.',
    content:
      'GIEO bắt đầu từ những buổi gặp gỡ giản dị của vài người trẻ cùng chung trăn trở về di sản.\n\nHôm nay, cộng đồng ấy đang lớn dần qua từng dự án, từng chuyến đi và từng câu chuyện được kể lại.',
  },
  {
    slug: 'tu-di-san-den-trach-nhiem-cong-dong',
    category: 'TT05',
    publishedAt: '2026-11-20',
    sapo: 'Gìn giữ di sản không chỉ là việc của bảo tàng, mà là trách nhiệm của mỗi người trẻ.',
    content:
      'Di sản sống khi được cộng đồng sử dụng, kể lại và sáng tạo tiếp.\n\nThế hệ trẻ có thể bắt đầu từ những việc nhỏ: tìm hiểu, ghi chép và chia sẻ.',
  },
  {
    slug: 'khong-gian-van-hoa-trong-dong-viet-nam',
    category: 'TT04',
    publishedAt: '2026-11-15',
    sapo: 'Mặt trống đồng là một bản đồ thu nhỏ về đời sống, tín ngưỡng và thẩm mỹ của người Việt cổ.',
    content:
      'Ngôi sao ở tâm trống, những vành chim Lạc và cảnh sinh hoạt kể lại thế giới quan của cư dân Đông Sơn.\n\nDự án của GIEO giúp người xem đọc lại các lớp hoa văn ấy bằng ngôn ngữ đương đại.',
  },
  {
    slug: 'hanh-trinh-100-nam-son-mai-hoi-hoa',
    category: 'TT02',
    publishedAt: '2026-11-10',
    sapo: 'Gần một thế kỷ, sơn mài đã đi từ nghề thủ công tới chất liệu hội họa mang bản sắc Việt.',
    content:
      'Từ những năm 1930, các họa sĩ đã đưa sơn ta lên tranh, mở ra một dòng chảy nghệ thuật riêng.\n\nHành trình 100 năm là dịp nhìn lại và trao truyền chất liệu này cho thế hệ mới.',
  },
  {
    slug: 'tu-ban-lang-den-giang-duong',
    category: 'TT06',
    publishedAt: '2026-11-05',
    sapo: 'Câu chuyện của những tình nguyện viên mang di sản từ bản làng tới giảng đường.',
    content:
      'Họ là sinh viên, giáo viên, nghệ nhân – mỗi người một vai nhưng cùng một mong muốn.\n\nNhững chuyến đi đã thay đổi cách họ nhìn về quê hương mình.',
  },
  {
    slug: 'gieo-unitour-dua-di-san-den-gan-sinh-vien',
    category: 'TT01',
    publishedAt: '2026-10-30',
    sapo: 'GIEO Unitour chuẩn bị chặng đầu tiên với triển lãm, talkshow và workshop tại trường đại học.',
    content:
      'Chặng đầu tiên của Unitour sẽ mang tới không gian triển lãm thu nhỏ và các hoạt động trải nghiệm.\n\nSinh viên có thể đăng ký làm tình nguyện viên đồng hành cùng ban tổ chức.',
  },
];

/**
 * SAMPLE people for previewing the tiered members page (advisory board, executive board,
 * members & volunteers). Names are invented; the accounts use `.invalid` addresses and an
 * unknown random password, so they can never sign in. `--remove-demo` deletes them.
 */
const demoMembers: Array<{
  name: string;
  group: 'ADVISORY' | 'EXECUTIVE_BOARD' | 'COMMUNITY_MEMBER';
  title: string;
  expertise: string;
  province: string;
  bio: string;
}> = [
  {
    name: 'Nguyễn Văn Khải',
    group: 'ADVISORY',
    title: 'Cố vấn Di sản văn hóa',
    expertise: 'Nghiên cứu di sản',
    province: 'Hà Nội',
    bio: 'Hơn 30 năm nghiên cứu di sản vật thể và phi vật thể, đồng hành cùng nhiều dự án bảo tồn làng nghề.',
  },
  {
    name: 'Trần Thị Mai Hương',
    group: 'ADVISORY',
    title: 'Cố vấn Giáo dục',
    expertise: 'Giáo dục di sản',
    province: 'Thừa Thiên Huế',
    bio: 'Nhà giáo, người xây dựng nhiều chương trình đưa di sản vào trường học.',
  },
  {
    name: 'Lê Quang Minh',
    group: 'ADVISORY',
    title: 'Cố vấn Nghệ thuật',
    expertise: 'Mỹ thuật truyền thống',
    province: 'TP. Hồ Chí Minh',
    bio: 'Họa sĩ sơn mài, quan tâm tới việc kết nối nghệ nhân với thế hệ trẻ.',
  },
  {
    name: 'Phạm Ngọc Anh',
    group: 'EXECUTIVE_BOARD',
    title: 'Trưởng Ban Điều hành',
    expertise: 'Quản lý dự án cộng đồng',
    province: 'Hà Nội',
    bio: 'Điều phối chung các hoạt động và dự án của GIEO.',
  },
  {
    name: 'Đỗ Hoàng Long',
    group: 'EXECUTIVE_BOARD',
    title: 'Phó Ban Điều hành',
    expertise: 'Phát triển đối tác',
    province: 'Đà Nẵng',
    bio: 'Phụ trách kết nối đối tác, nhà trường và địa phương.',
  },
  {
    name: 'Vũ Thu Trang',
    group: 'EXECUTIVE_BOARD',
    title: 'Phụ trách Truyền thông',
    expertise: 'Truyền thông số',
    province: 'Hà Nội',
    bio: 'Kể câu chuyện di sản qua hình ảnh, video và mạng xã hội.',
  },
  {
    name: 'Bùi Minh Tuấn',
    group: 'EXECUTIVE_BOARD',
    title: 'Phụ trách Dự án',
    expertise: 'Tổ chức sự kiện',
    province: 'Hải Phòng',
    bio: 'Lên kế hoạch và triển khai các chặng hoạt động, sự kiện trải nghiệm.',
  },
  ...(
    [
      ['Hoàng Gia Bảo', 'Tình nguyện viên Sự kiện', 'Sinh viên', 'Hà Nội'],
      ['Ngô Khánh Linh', 'Tình nguyện viên Truyền thông', 'Thiết kế đồ họa', 'Hà Nội'],
      ['Đặng Quốc Huy', 'Thành viên', 'Nhiếp ảnh', 'Ninh Bình'],
      ['Phan Bảo Ngọc', 'Tình nguyện viên Nội dung', 'Biên tập', 'Huế'],
      ['Trịnh Đức Anh', 'Thành viên', 'Kiến trúc', 'Đà Nẵng'],
      ['Lý Thanh Hà', 'Tình nguyện viên Giáo dục', 'Sư phạm', 'Cần Thơ'],
      ['Mai Tuấn Kiệt', 'Thành viên', 'Âm nhạc truyền thống', 'Nam Định'],
      ['Cao Thùy Dung', 'Tình nguyện viên Sự kiện', 'Sinh viên', 'TP. Hồ Chí Minh'],
    ] as const
  ).map(([name, title, expertise, province]) => ({
    name,
    group: 'COMMUNITY_MEMBER' as const,
    title,
    expertise,
    province,
    bio: 'Đồng hành cùng GIEO trong các hoạt động cộng đồng và di sản.',
  })),
];

/** Portraits from Unsplash (free licence), one distinct person per sample member. */
const demoMemberPhotos: Record<string, string> = {
  'Nguyễn Văn Khải': '1644758843510-9ccd3dc59cbc',
  'Trần Thị Mai Hương': '1600481176431-47ad2ab2745d',
  'Lê Quang Minh': '1758600431229-191932ccee81',
  'Phạm Ngọc Anh': '1758600587839-56ba05596c69',
  'Đỗ Hoàng Long': '1786114482543-ab1f49a26534',
  'Vũ Thu Trang': '1534751516642-a1af1ef26a56',
  'Bùi Minh Tuấn': '1769961982389-bb243681421a',
  'Hoàng Gia Bảo': '1780396700817-2ec700591808',
  'Ngô Khánh Linh': '1724079495338-ad0dd3966237',
  'Đặng Quốc Huy': '1669626068866-22b1620be2e3',
  'Phan Bảo Ngọc': '1615561077352-c6440eadf222',
  'Trịnh Đức Anh': '1768696082567-f3571983a977',
  'Lý Thanh Hà': '1676696976065-1b9af36fcb18',
  'Mai Tuấn Kiệt': '1627307171745-fddc0bbb18a8',
  'Cao Thùy Dung': '1786677772080-f908094ea342',
};

const unsplashPortrait = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=600&h=750&fit=crop&crop=faces&q=80&fm=jpg`;

const demoMemberEmail = (index: number) => `demo-member-${index + 1}@gieo.invalid`;

/** Creates (or refreshes) the sample members and their group memberships. */
async function publishDemoMembers() {
  const groups = new Map(
    (await prisma.memberGroup.findMany({ select: { code: true, id: true } })).map((g) => [
      g.code,
      g.id,
    ]),
  );
  for (const [index, person] of demoMembers.entries()) {
    // Joined dates follow list order, so each tier keeps the order written above.
    const joinedAt = new Date(Date.UTC(2026, 0, 1 + index));
    const photo = demoMemberPhotos[person.name];
    const data = {
      fullName: person.name,
      email: demoMemberEmail(index),
      avatarUrl: photo ? unsplashPortrait(photo) : null,
      memberCode: `GIEO-DEMO-${String(index + 1).padStart(3, '0')}`,
      province: person.province,
      expertise: person.expertise,
      publicProfile: true,
      publicBio: person.bio,
      joinedAt,
    };
    const member = await prisma.member.upsert({
      where: { memberCode: data.memberCode },
      update: data,
      create: data,
    });
    const groupId = groups.get(person.group);
    if (!groupId) continue;
    await prisma.memberGroupMembership.upsert({
      where: { memberId_groupId: { memberId: member.id, groupId } },
      update: { title: person.title },
      create: { memberId: member.id, groupId, title: person.title },
    });
  }
}

/** Deletes the sample members and their accounts. */
async function removeDemoMembers() {
  const emails = demoMembers.map((_, index) => demoMemberEmail(index));
  await prisma.member.deleteMany({ where: { email: { in: emails } } });
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
}

const seedDemo = process.argv.includes('--demo');
const seedDemoMembers = process.argv.includes('--demo-members');
const removeDemo = process.argv.includes('--remove-demo');

/** Fills in seeded projects and news and creates sample events. */
async function publishDemo() {
  const eventCategories = await prisma.eventCategory.findMany();
  const eventCategoryIds = new Map(eventCategories.map(({ name, id }) => [name, id]));

  for (const project of demoProjects) {
    await prisma.project.update({
      where: { slug: project.slug },
      data: {
        status: project.status,
        startsAt: new Date(project.startsAt),
        content: project.content,
      },
    });
  }

  const projectIdsBySlug = new Map(
    (await prisma.project.findMany({ select: { slug: true, id: true } })).map(({ slug, id }) => [
      slug,
      id,
    ]),
  );
  for (const event of demoEvents) {
    const data = {
      title: event.title,
      summary: event.summary,
      content: `${event.summary}\n\nThông tin chi tiết và cách đăng ký sẽ được cập nhật tại trang này.`,
      venue: event.venue,
      startsAt: new Date(event.startsAt),
      endsAt: new Date(event.endsAt),
      categoryId: eventCategoryIds.get(eventCategorySeeds.get(event.category) ?? '') ?? null,
      projectId: event.projectSlug ? (projectIdsBySlug.get(event.projectSlug) ?? null) : null,
    };
    await prisma.event.upsert({
      where: { slug: event.slug },
      update: data,
      create: { ...data, slug: event.slug, coverImageUrl: event.coverImageUrl },
    });
  }

  for (const post of demoPosts) {
    await prisma.news.update({
      where: { slug: post.slug },
      data: {
        sapo: post.sapo,
        content: post.content,
        category: { connect: { name: newsCategorySeeds.get(post.category) ?? uncategorizedNews } },
        publishedAt: new Date(`${post.publishedAt}T08:00:00+07:00`),
      },
    });
  }

  const page = await prisma.page.findUniqueOrThrow({ where: { slug: 'news' } });
  const parsed = parsePageProps('news', page.props);
  if (parsed.success && !parsed.data.featuredPostId) {
    const featuredPost = await prisma.news.findUniqueOrThrow({
      where: { slug: demoFeaturedPostSlug },
      select: { id: true },
    });
    await prisma.page.updateMany({
      where: { id: page.id, props: { equals: page.props as Prisma.InputJsonValue } },
      data: { props: { ...parsed.data, featuredPostId: featuredPost.id } },
    });
  }
}

async function removeDemoEvents() {
  await prisma.event.deleteMany({ where: { slug: { in: demoEvents.map((event) => event.slug) } } });
}

async function main() {
  await seedAccess();
  const admin = await seedAdmin();
  await seedTaxonomy();
  await seedContent();
  if (seedDemo) await publishDemo();
  if (seedDemo || seedDemoMembers) await publishDemoMembers();
  if (removeDemo) {
    await removeDemoEvents();
    await removeDemoMembers();
  }
  const [permissions, roles, pages, projects, posts, events] = await Promise.all([
    prisma.permission.count(),
    prisma.role.count(),
    prisma.page.count(),
    prisma.project.count(),
    prisma.news.count(),
    prisma.event.count(),
  ]);
  console.log(
    JSON.stringify(
      {
        seed: 'completed',
        demo: seedDemo ? 'published' : removeDemo ? 'removed' : 'unchanged',
        admin: admin.email,
        permissions,
        roles,
        pages,
        projects,
        posts,
        events,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
