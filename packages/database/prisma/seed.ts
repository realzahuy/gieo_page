import { resolve } from 'node:path';
import { config } from 'dotenv';
import argon2 from 'argon2';
import {
  CategoryType,
  Locale,
  NavigationLocation,
  Prisma,
  PrismaClient,
  PublishStatus,
  ScopeType,
} from '@prisma/client';

config({ path: resolve(process.cwd(), '../../.env'), quiet: true });
const prisma = new PrismaClient();
const publishedAt = new Date('2026-11-27T00:00:00.000Z');

const permissionSeeds = [
  ['system.dashboard', 'Xem bảng điều khiển quản trị'],
  ['page.read', 'Xem trang CMS'],
  ['page.edit', 'Biên tập trang và section'],
  ['page.review', 'Xét duyệt trang'],
  ['page.publish', 'Xuất bản hoặc lưu trữ trang'],
  ['member.portal', 'Sử dụng cổng thành viên'],
  ['member.self', 'Quản lý dữ liệu của chính mình'],
  ['member.read', 'Xem hồ sơ thành viên theo phạm vi'],
  ['member.review', 'Yêu cầu bổ sung hoặc từ chối hồ sơ'],
  ['member.approve', 'Phê duyệt và cấp mã thành viên'],
  ['member.export', 'Xuất dữ liệu thành viên'],
  ['project.read', 'Xem quản trị dự án'],
  ['project.edit', 'Quản lý dự án được giao'],
  ['project.review', 'Xét duyệt dự án'],
  ['project.publish', 'Xuất bản dự án'],
  ['project.apply', 'Đăng ký tham gia dự án'],
  ['project.application.review', 'Duyệt nguyện vọng tham gia'],
  ['event.read', 'Xem quản trị sự kiện'],
  ['event.edit', 'Quản lý sự kiện được giao'],
  ['event.review', 'Xét duyệt sự kiện'],
  ['event.publish', 'Xuất bản sự kiện'],
  ['event.register', 'Đăng ký tham dự'],
  ['event.checkin', 'Check-in/out trong sự kiện được giao'],
  ['event.export', 'Xuất danh sách sự kiện'],
  ['post.read', 'Xem bài viết CMS'],
  ['post.edit', 'Biên tập bài viết'],
  ['post.review', 'Xét duyệt bài viết'],
  ['post.publish', 'Xuất bản hoặc hẹn lịch bài viết'],
  ['network.manage', 'Quản lý mạng lưới và nhóm'],
  ['partner.manage', 'Quản lý đối tác và quyền sử dụng logo'],
  ['contribution.create', 'Khai báo đóng góp'],
  ['contribution.read', 'Xem đóng góp theo phạm vi'],
  ['contribution.review', 'Xác nhận hoặc từ chối đóng góp'],
  ['certificate.read', 'Xem chứng nhận được phép'],
  ['certificate.issue', 'Cấp chứng nhận'],
  ['certificate.revoke', 'Thu hồi chứng nhận'],
  ['library.read', 'Đọc tài liệu nội bộ'],
  ['library.manage', 'Quản lý thư viện'],
  ['media.read', 'Xem thư viện media'],
  ['media.manage', 'Tải lên và quản lý media'],
  ['contact.read', 'Xem yêu cầu liên hệ'],
  ['contact.manage', 'Phân công và xử lý liên hệ'],
  ['email.read', 'Xem mẫu và lịch sử email'],
  ['email.manage', 'Quản lý mẫu email'],
  ['report.read', 'Xem báo cáo'],
  ['report.export', 'Xuất báo cáo'],
  ['seo.manage', 'Quản lý SEO và chuyển hướng'],
  ['access.read', 'Xem vai trò và phân quyền'],
  ['access.manage', 'Cấp và thu hồi quyền'],
  ['audit.read', 'Xem nhật ký quản trị'],
  ['settings.read', 'Xem cài đặt hệ thống'],
  ['settings.manage', 'Thay đổi cài đặt hệ thống'],
  ['notification.read', 'Đọc thông báo của mình'],
  ['idea.create', 'Gửi đề xuất sáng kiến'],
  ['idea.review', 'Phản hồi đề xuất sáng kiến'],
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
      'project.review',
      'project.publish',
      'event.read',
      'event.review',
      'event.publish',
      'post.read',
      'post.review',
      'post.publish',
      'contribution.read',
      'contribution.review',
      'certificate.read',
      'certificate.issue',
      'report.read',
      'idea.review',
    ],
  },
  {
    code: 'MEMBER_ADMIN',
    name: 'Quản trị thành viên',
    description: 'Duyệt hồ sơ, cấp mã và quản lý mạng lưới.',
    permissions: [
      'system.dashboard',
      'member.read',
      'member.review',
      'member.approve',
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
      'project.application.review',
      'contribution.read',
      'contribution.review',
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
      'certificate.read',
      'certificate.issue',
      'contribution.read',
      'contribution.review',
      'report.read',
    ],
  },
  {
    code: 'EDITOR',
    name: 'Biên tập viên',
    description: 'Soạn nháp nội dung, không tự duyệt bài của mình.',
    permissions: [
      'system.dashboard',
      'page.read',
      'page.edit',
      'post.read',
      'post.edit',
      'media.read',
      'media.manage',
      'seo.manage',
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
      'post.review',
      'post.publish',
      'project.read',
      'project.review',
      'project.publish',
      'event.read',
      'event.review',
      'event.publish',
    ],
  },
  {
    code: 'CHAPTER_COORDINATOR',
    name: 'Điều phối địa phương',
    description: 'Quản lý nhóm/chapter được phân công.',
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
  {
    code: 'MEMBER',
    name: 'Thành viên',
    description: 'Quyền cổng thành viên và dữ liệu của chính mình.',
    permissions: [
      'member.portal',
      'member.self',
      'notification.read',
      'idea.create',
      'contribution.create',
      'project.apply',
      'event.register',
      'library.read',
      'certificate.read',
    ],
  },
] as const;

type SectionSeed = {
  key: string;
  type: string;
  eyebrow?: string;
  title?: string;
  content: Prisma.InputJsonValue;
  ctaLabel?: string;
  ctaHref?: string;
  sortOrder: number;
};

type PageSeed = {
  key: string;
  slug: string;
  title: string;
  description: string;
  status?: PublishStatus;
  sections: SectionSeed[];
};

const pillarItems = [
  {
    title: 'Di sản văn hóa',
    description: 'Gìn giữ, nghiên cứu và lan tỏa các giá trị di sản Việt Nam.',
    href: '/projects?field=heritage',
  },
  {
    title: 'Giáo dục thế hệ trẻ',
    description: 'Đưa tri thức và trải nghiệm văn hóa đến gần hơn với thế hệ trẻ.',
    href: '/projects?field=education',
  },
  {
    title: 'Nghệ thuật & sáng tạo',
    description: 'Khơi mở sáng tạo liên ngành từ mạch nguồn văn hóa dân tộc.',
    href: '/projects?field=arts',
  },
  {
    title: 'Môi trường & bền vững',
    description: 'Hành động có trách nhiệm với môi trường và tương lai chung.',
    href: '/projects?field=environment',
  },
  {
    title: 'Trách nhiệm cộng đồng',
    description: 'Kết nối nguồn lực để tạo ra những giá trị thiết thực cho cộng đồng.',
    href: '/projects?field=community',
  },
];

const navigationSeeds = [
  ['home', NavigationLocation.HEADER, 'Trang chủ', '/', 0],
  ['about', NavigationLocation.HEADER, 'Giới thiệu', '/about', 1],
  ['projects', NavigationLocation.HEADER, 'Dự án', '/projects', 2],
  ['members', NavigationLocation.HEADER, 'Thành viên', '/members', 3],
  ['news', NavigationLocation.HEADER, 'Tin tức', '/news', 4],
  ['events', NavigationLocation.HEADER, 'Sự kiện', '/events', 5],
  ['contact', NavigationLocation.HEADER, 'Liên hệ', '/contact', 6],
  ['footer-about', NavigationLocation.FOOTER_EXPLORE, 'Giới thiệu', '/about', 0],
  ['footer-projects', NavigationLocation.FOOTER_EXPLORE, 'Dự án', '/projects', 1],
  ['footer-members', NavigationLocation.FOOTER_EXPLORE, 'Thành viên', '/members', 2],
  ['footer-news', NavigationLocation.FOOTER_EXPLORE, 'Tin tức', '/news', 3],
  ['footer-events', NavigationLocation.FOOTER_EXPLORE, 'Sự kiện', '/events', 4],
  ['footer-join', NavigationLocation.FOOTER_CONNECT, 'Tham gia GIEO', '/register', 0],
  [
    'footer-partner',
    NavigationLocation.FOOTER_CONNECT,
    'Hợp tác dự án',
    '/contact?need=project',
    1,
  ],
  ['footer-network', NavigationLocation.FOOTER_CONNECT, 'Mạng lưới cộng đồng', '/members', 2],
  ['footer-contact', NavigationLocation.FOOTER_CONNECT, 'Liên hệ', '/contact', 3],
  ['footer-privacy', NavigationLocation.FOOTER_LEGAL, 'Chính sách bảo mật', '/privacy-policy', 0],
  ['footer-terms', NavigationLocation.FOOTER_LEGAL, 'Điều khoản', '/terms', 1],
  ['footer-rules', NavigationLocation.FOOTER_LEGAL, 'Quy chế', '/rules', 2],
] as const;

const pageSeeds: PageSeed[] = [
  {
    key: 'home',
    slug: 'home',
    title: 'GIEO – Hành trình Di sản Văn hóa Cộng đồng',
    description:
      'GIEO – Hành trình Di sản Văn hóa Cộng đồng, kết nối thế hệ trẻ gìn giữ bản sắc Việt Nam, lan tỏa giá trị văn hóa và chủ động kiến tạo tương lai bền vững.',
    status: PublishStatus.PUBLISHED,
    sections: [
      {
        key: 'hero',
        type: 'hero',
        eyebrow: 'HÀNH TRÌNH DI SẢN VĂN HÓA CỘNG ĐỒNG',
        title: 'GIEO GIÁ TRỊ – NỐI DI SẢN – KIẾN TẠO TƯƠNG LAI',
        sortOrder: 0,
        content: {
          body: 'Tiếp nối mạch nguồn văn hóa yêu nước của dân tộc Việt Nam, GIEO kết nối những con người cùng chung khát vọng gìn giữ di sản, lan tỏa giá trị văn hóa, gắn bó với nhân dân và chủ động hành động vì một tương lai phát triển bền vững.',
          primaryLabel: 'Tham gia GIEO',
          primaryHref: '/register',
          secondaryLabel: 'Khám phá hành trình',
          secondaryHref: '/about',
        },
      },
      {
        key: 'introduction',
        type: 'intro',
        eyebrow: 'GIEO LÀ GÌ',
        title: 'Từ những hạt mầm đến những giá trị bền vững',
        sortOrder: 1,
        ctaLabel: 'Tìm hiểu về GIEO',
        ctaHref: '/about',
        content: {
          paragraphs: [
            'GIEO là cộng đồng kết nối các cá nhân, chuyên gia, nhà nghiên cứu, nghệ sĩ và thế hệ trẻ cùng gìn giữ, phát huy và sáng tạo các giá trị di sản văn hóa Việt Nam.',
            'Qua những hành trình thực tiễn, GIEO đưa di sản đến gần đời sống, khơi dậy trách nhiệm xã hội và vai trò chủ động của mỗi người.',
          ],
        },
      },
      {
        key: 'pillars',
        type: 'pillars',
        eyebrow: 'TRỤ CỘT HOẠT ĐỘNG',
        title: 'Năm trụ cột, một hành trình chung',
        sortOrder: 2,
        content: { items: pillarItems },
      },
      {
        key: 'impact',
        type: 'stats',
        eyebrow: 'NHỮNG CON SỐ',
        title: 'Hành trình được đo bằng đóng góp thật',
        sortOrder: 3,
        ctaLabel: 'Xem lộ trình 2026–2030',
        ctaHref: '/about#timeline',
        content: {
          note: 'Số liệu thực tế được tổng hợp từ hồ sơ và hoạt động đã xác nhận. Mục tiêu: 10.000 thành viên năm 2027, 100.000 thành viên năm 2030.',
        },
      },
      {
        key: 'featured-projects',
        type: 'projects',
        eyebrow: 'DỰ ÁN NỔI BẬT',
        title: 'Sáng kiến tiêu biểu của cộng đồng',
        sortOrder: 4,
        ctaLabel: 'Xem tất cả dự án',
        ctaHref: '/projects',
        content: {
          limit: 8,
          emptyMessage:
            'Các dự án sẽ xuất hiện sau khi tên, vai trò của GIEO, trạng thái và quyền công bố được xác nhận.',
        },
      },
      {
        key: 'upcoming-events',
        type: 'events',
        eyebrow: 'ĐANG MỞ ĐĂNG KÝ',
        title: 'Điểm hẹn sắp diễn ra',
        sortOrder: 5,
        ctaLabel: 'Toàn bộ lịch sự kiện',
        ctaHref: '/events',
        content: {
          limit: 4,
          emptyMessage: 'Sự kiện chỉ được công bố khi ngày, địa điểm và quy mô đã được xác nhận.',
        },
      },
      {
        key: 'people',
        type: 'members',
        eyebrow: 'GƯƠNG MẶT GIEO',
        title: 'Cố vấn, sáng lập và thành viên tiêu biểu',
        sortOrder: 6,
        ctaLabel: 'Danh bạ cộng đồng',
        ctaHref: '/members',
        content: {
          limit: 8,
          emptyMessage: 'Chỉ hồ sơ đã được duyệt và đồng ý công khai mới xuất hiện tại đây.',
        },
      },
      {
        key: 'latest-news',
        type: 'posts',
        eyebrow: 'MỚI CẬP NHẬT',
        title: 'Câu chuyện mới từ hành trình',
        sortOrder: 7,
        ctaLabel: 'Đọc tất cả tin tức',
        ctaHref: '/news',
        content: {
          limit: 6,
          emptyMessage: 'Các bài viết đang được biên tập và kiểm chứng trước khi xuất bản.',
        },
      },
      {
        key: 'network',
        type: 'partners',
        eyebrow: 'MẠNG LƯỚI',
        title: 'Đơn vị đồng hành',
        sortOrder: 8,
        content: {
          emptyMessage:
            'Chỉ đơn vị có hoạt động phối hợp thực tế và được phép sử dụng logo mới được hiển thị.',
        },
      },
      {
        key: 'closing-cta',
        type: 'cta',
        eyebrow: 'CÙNG BẮT ĐẦU',
        title: 'Trở thành một hạt mầm GIEO',
        sortOrder: 9,
        content: {
          body: 'Mỗi người đều có thể bắt đầu từ một hành động nhỏ. Hãy cùng GIEO gìn giữ giá trị hôm qua, sáng tạo giá trị hôm nay và kiến tạo giá trị cho mai sau.',
          actions: [
            { label: 'Đăng ký thành viên', href: '/register' },
            { label: 'Kết nối hợp tác', href: '/contact' },
          ],
        },
      },
    ],
  },
  {
    key: 'about',
    slug: 'about',
    title: 'Về Cộng đồng GIEO – Tầm nhìn và Sứ mệnh',
    description:
      'Câu chuyện hình thành, tầm nhìn, sứ mệnh, giá trị cốt lõi, cơ cấu và lộ trình phát triển của Cộng đồng GIEO.',
    status: PublishStatus.PUBLISHED,
    sections: [
      {
        key: 'hero',
        type: 'page-hero',
        eyebrow: 'GIỚI THIỆU',
        title: 'Về Cộng đồng GIEO',
        sortOrder: 0,
        content: {
          body: 'Cộng đồng độc lập, kết nối di sản văn hóa và phát triển bền vững chủ động.',
        },
      },
      {
        key: 'story',
        type: 'story',
        eyebrow: 'CÂU CHUYỆN GIEO',
        title: 'Khát vọng tiếp nối mạch nguồn văn hóa yêu nước',
        sortOrder: 1,
        content: {
          paragraphs: [
            'GIEO – Hành trình Di sản Văn hóa Cộng đồng được hình thành từ khát vọng tiếp nối mạch nguồn văn hóa yêu nước của dân tộc Việt Nam, đưa những giá trị di sản trở thành nguồn lực sống động trong đời sống đương đại.',
            'GIEO không chỉ gìn giữ những giá trị đã được trao truyền qua nhiều thế hệ, mà còn khuyến khích cộng đồng chủ động tìm hiểu, thực hành, sáng tạo và lan tỏa những giá trị ấy bằng hành động cụ thể.',
            'Từ văn hóa, nghệ thuật, giáo dục đến môi trường và các sáng kiến xã hội, GIEO kết nối con người với di sản, con người với cộng đồng và thế hệ hôm nay với tương lai đất nước.',
          ],
        },
      },
      {
        key: 'vision-mission',
        type: 'vision',
        eyebrow: 'TẦM NHÌN & SỨ MỆNH',
        title: 'Định hướng cho chặng đường dài',
        sortOrder: 2,
        content: {
          vision:
            'Trở thành cộng đồng hành động vì di sản văn hóa và phát triển bền vững chủ động có sức lan tỏa rộng khắp Việt Nam, đưa tinh hoa dân tộc đến với thế hệ trẻ và bạn bè quốc tế.',
          mission:
            'Kết nối con người, tri thức và nguồn lực xã hội để bảo tồn, phát huy, sáng tạo giá trị di sản; thúc đẩy tinh thần yêu nước, trách nhiệm cộng đồng và năng lực chủ động kiến tạo tương lai.',
        },
      },
      {
        key: 'values',
        type: 'values',
        eyebrow: 'GIÁ TRỊ CỐT LÕI',
        title: 'Sáu giá trị dẫn dắt mỗi hành động',
        sortOrder: 3,
        content: {
          items: [
            { title: 'Yêu nước', description: 'Tiếp nối mạch nguồn văn hóa dân tộc.' },
            { title: 'Bản sắc', description: 'Trân trọng, gìn giữ và phát huy tinh hoa Việt Nam.' },
            { title: 'Tri thức', description: 'Học hỏi, nghiên cứu, chia sẻ hiểu biết.' },
            { title: 'Sáng tạo', description: 'Đưa di sản vào đời sống đương đại.' },
            { title: 'Cộng đồng', description: 'Gắn bó với nhân dân, kết nối và sẻ chia.' },
            { title: 'Chủ động', description: 'Hành động có trách nhiệm vì tương lai.' },
          ],
        },
      },
      {
        key: 'pillars',
        type: 'pillars',
        eyebrow: 'LĨNH VỰC HOẠT ĐỘNG',
        title: 'Năm trụ cột triển khai',
        sortOrder: 4,
        content: { items: pillarItems, layout: 'list' },
      },
      {
        key: 'timeline',
        type: 'timeline',
        eyebrow: 'LỘ TRÌNH 2026–2030',
        title: 'Từ gieo hạt đến kiến tạo',
        sortOrder: 5,
        content: {
          items: [
            {
              year: '2026',
              title: 'Gieo hạt',
              description: 'Hình thành đội ngũ đầu tiên, mục tiêu 100 thành viên.',
            },
            {
              year: '2027',
              title: 'Kết nối',
              description: 'Mở rộng mạng lưới, mục tiêu 10.000 thành viên.',
            },
            {
              year: '2028–2029',
              title: 'Lan tỏa',
              description: 'Nhân rộng mô hình tới trường học và địa phương.',
            },
            {
              year: '2030',
              title: 'Kiến tạo',
              description: 'Cộng đồng 100.000 thành viên trên khắp Việt Nam.',
            },
          ],
        },
      },
      {
        key: 'organization',
        type: 'organization',
        eyebrow: 'CƠ CẤU TỔ CHỨC',
        title: 'Từ Hội đồng Cố vấn đến từng tình nguyện viên',
        sortOrder: 6,
        content: {
          note: 'Cơ cấu là phương án đề xuất và chỉ được công bố chính thức sau khi nhân sự, danh xưng được phê duyệt.',
          groups: [
            'Hội đồng Cố vấn',
            'Ban Điều hành',
            'Ban Nội dung & Nghiên cứu · Truyền thông · Sự kiện & Dự án',
            'Ban Phát triển Cộng đồng · Đối ngoại · Hành chính',
            'Mạng lưới trường học và địa phương',
            'Thành viên và tình nguyện viên',
          ],
        },
      },
      {
        key: 'goals',
        type: 'goals',
        eyebrow: 'MỤC TIÊU',
        title: 'Phát triển mạng lưới bằng giá trị thật',
        sortOrder: 7,
        content: {
          body: 'Phát triển mạng lưới trường học, địa phương và chuyên gia; triển khai các dự án di sản, giáo dục, nghệ thuật, môi trường và cộng đồng; ghi nhận minh bạch từng đóng góp đã được xác nhận.',
        },
      },
      {
        key: 'join',
        type: 'cta',
        eyebrow: 'THAM GIA GIEO',
        title: 'Cùng viết tiếp hành trình',
        sortOrder: 8,
        content: {
          body: 'Bắt đầu bằng tri thức, kỹ năng hoặc một hành động nhỏ mà bạn có thể chia sẻ.',
          actions: [
            { label: 'Đăng ký thành viên', href: '/register' },
            { label: 'Khám phá dự án', href: '/projects' },
          ],
        },
      },
    ],
  },
  {
    key: 'projects',
    slug: 'projects',
    title: 'Dự án Di sản Văn hóa và Cộng đồng – GIEO',
    description: 'Khám phá các dự án và sáng kiến của cộng đồng GIEO.',
    status: PublishStatus.PUBLISHED,
    sections: [
      {
        key: 'hero',
        type: 'page-hero',
        eyebrow: 'DỰ ÁN',
        title: 'Những hành trình đang được gieo',
        sortOrder: 0,
        content: { body: 'Khám phá các dự án và sáng kiến của cộng đồng GIEO.' },
      },
      {
        key: 'listing',
        type: 'project-list',
        title: 'Danh mục dự án',
        sortOrder: 1,
        content: {
          emptyMessage: 'Chưa có dự án phù hợp. Hãy đặt lại bộ lọc hoặc thử từ khóa khác.',
        },
      },
    ],
  },
  {
    key: 'members',
    slug: 'members',
    title: 'Thành viên và Mạng lưới Cộng đồng GIEO',
    description:
      'Cộng đồng GIEO hội tụ những con người cùng khát vọng gìn giữ và phát huy di sản văn hóa Việt Nam.',
    status: PublishStatus.PUBLISHED,
    sections: [
      {
        key: 'hero',
        type: 'page-hero',
        eyebrow: 'THÀNH VIÊN',
        title: 'Mỗi người là một hạt mầm – Mỗi hành động là một giá trị được gieo',
        sortOrder: 0,
        content: {
          body: 'Cộng đồng GIEO hội tụ những con người cùng khát vọng gìn giữ và phát huy di sản văn hóa Việt Nam. Mỗi thành viên, bằng tri thức, năng lực và hành động của mình, đều có thể đóng góp vào hành trình kiến tạo giá trị bền vững.',
        },
      },
      {
        key: 'directory',
        type: 'member-list',
        title: 'Mạng lưới cộng đồng',
        sortOrder: 1,
        content: {
          emptyMessage:
            'Chưa có hồ sơ đồng ý công khai trong nhóm này. Thông tin liên hệ cá nhân không bao giờ xuất hiện trong danh bạ.',
        },
      },
      {
        key: 'join',
        type: 'cta',
        eyebrow: 'GIA NHẬP GIEO',
        title: 'Đăng ký thành viên GIEO 2027',
        sortOrder: 2,
        content: {
          body: 'Đăng ký tài khoản, xác thực email và gửi hồ sơ. Khi được duyệt, bạn nhận mã thành viên và kích hoạt cổng thành viên.',
          actions: [{ label: 'Đăng ký thành viên', href: '/register' }],
        },
      },
    ],
  },
  {
    key: 'news',
    slug: 'news',
    title: 'Tin tức và Dấu ấn Hành trình GIEO',
    description:
      'Nơi lưu giữ những câu chuyện, hành động và giá trị được gieo trên hành trình GIEO.',
    status: PublishStatus.PUBLISHED,
    sections: [
      {
        key: 'hero',
        type: 'page-hero',
        eyebrow: 'TIN TỨC',
        title: 'Tin tức & Dấu ấn GIEO',
        sortOrder: 0,
        content: {
          body: 'Nơi lưu giữ những câu chuyện, hành động và giá trị được gieo trên hành trình gìn giữ di sản văn hóa, kết nối cộng đồng và chủ động kiến tạo tương lai.',
        },
      },
      {
        key: 'listing',
        type: 'post-list',
        title: 'Bài viết mới nhất',
        sortOrder: 1,
        content: {
          emptyMessage:
            'Chưa có bài viết phù hợp. Các bài khởi tạo đang được biên tập và kiểm chứng trước khi xuất bản.',
        },
      },
    ],
  },
  {
    key: 'events',
    slug: 'events',
    title: 'Sự kiện, Triển lãm và Hoạt động GIEO',
    description: 'Những điểm hẹn kết nối văn hóa, tri thức và cộng đồng.',
    status: PublishStatus.PUBLISHED,
    sections: [
      {
        key: 'hero',
        type: 'page-hero',
        eyebrow: 'SỰ KIỆN',
        title: 'Sự kiện GIEO',
        sortOrder: 0,
        content: {
          body: 'Những điểm hẹn kết nối văn hóa, tri thức và cộng đồng: triển lãm, Unitour, diễn đàn, hội thảo, workshop và hoạt động thiện nguyện.',
        },
      },
      {
        key: 'listing',
        type: 'event-list',
        title: 'Lịch sự kiện',
        sortOrder: 1,
        content: {
          emptyMessage:
            'Chưa có sự kiện phù hợp. Lịch chỉ được công bố khi ngày, địa điểm và quy mô đã được xác nhận.',
        },
      },
    ],
  },
  {
    key: 'contact',
    slug: 'contact',
    title: 'Liên hệ và Đồng hành cùng GIEO',
    description:
      'Kết nối hợp tác tổ chức, đồng hành dự án, chuyên gia, trường học và nguồn lực cùng cộng đồng GIEO.',
    status: PublishStatus.PUBLISHED,
    sections: [
      {
        key: 'hero',
        type: 'page-hero',
        eyebrow: 'LIÊN HỆ',
        title: 'Cùng GIEO những giá trị tốt đẹp',
        sortOrder: 0,
        content: {
          body: 'GIEO luôn rộng mở kết nối với các cá nhân, tổ chức, trường học, doanh nghiệp và chuyên gia có chung khát vọng gìn giữ di sản văn hóa, phát triển cộng đồng và kiến tạo tương lai bền vững. Mỗi sự kết nối là một cơ hội để những giá trị tốt đẹp tiếp tục được gieo và lan tỏa.',
        },
      },
      {
        key: 'contact-form',
        type: 'contact',
        title: 'Gửi nhu cầu kết nối',
        sortOrder: 1,
        content: {
          successMessage:
            'GIEO đã tiếp nhận thông tin kết nối của bạn. Bộ phận phụ trách sẽ phản hồi qua thông tin liên hệ bạn đã cung cấp.',
          needs: [
            'Hợp tác tổ chức',
            'Đồng hành dự án',
            'Kết nối chuyên gia',
            'Mạng lưới trường học',
            'Đóng góp nguồn lực',
            'Báo chí',
            'Khác',
          ],
        },
      },
    ],
  },
  {
    key: 'privacy',
    slug: 'privacy-policy',
    title: 'Chính sách bảo mật',
    description: 'Chính sách xử lý dữ liệu cá nhân của GIEO.',
    sections: [
      {
        key: 'legal',
        type: 'legal',
        title: 'Chính sách bảo mật',
        sortOrder: 0,
        content: { body: '', reviewNote: 'Chờ nội dung được bộ phận pháp lý phê duyệt.' },
      },
    ],
  },
  {
    key: 'terms',
    slug: 'terms',
    title: 'Điều khoản sử dụng',
    description: 'Điều khoản sử dụng nền tảng GIEO.',
    sections: [
      {
        key: 'legal',
        type: 'legal',
        title: 'Điều khoản sử dụng',
        sortOrder: 0,
        content: { body: '', reviewNote: 'Chờ nội dung được bộ phận pháp lý phê duyệt.' },
      },
    ],
  },
  {
    key: 'rules',
    slug: 'rules',
    title: 'Quy chế cộng đồng',
    description: 'Quy chế tham gia và hoạt động cộng đồng GIEO.',
    sections: [
      {
        key: 'legal',
        type: 'legal',
        title: 'Quy chế cộng đồng',
        sortOrder: 0,
        content: { body: '', reviewNote: 'Chờ nội dung được bộ phận pháp lý phê duyệt.' },
      },
    ],
  },
];

const projectSeeds = [
  [
    'GDA001',
    'hanh-trinh-di-san-van-hoa-trong-dong',
    'Hành trình Di sản Cộng đồng – Văn hóa Trống đồng Việt Nam',
    'Nghiên cứu, hệ thống hóa và lan tỏa văn hóa trống đồng bằng tác phẩm Sơn mài Hội họa Công nghệ, tư liệu và triển lãm; hướng đến 350 tác phẩm và tài liệu tương ứng năm 2030.',
    'Di sản văn hóa',
  ],
  [
    'GDA002',
    '100-nam-son-mai-hoi-hoa-viet-nam',
    'Hành trình 100 năm Sơn mài Hội họa Việt Nam (1930–2030)',
    'Kết nối nghệ sĩ, nhà nghiên cứu, sinh viên và cộng đồng qua triển lãm, workshop, hội thảo và sáng tạo liên ngành.',
    'Nghệ thuật & sáng tạo',
  ],
  [
    'GDA003',
    'gieo-unitour',
    'GIEO Unitour',
    'Đưa di sản, tri thức và sáng kiến cộng đồng tới sinh viên thông qua trải nghiệm tại trường đại học, cao đẳng.',
    'Giáo dục thế hệ trẻ',
  ],
  [
    'GDA004',
    'hanh-trinh-di-san-xanh',
    'Hành trình Di sản Xanh',
    'Thúc đẩy trách nhiệm môi trường, phát triển không gian xanh; hướng đến mục tiêu một triệu cây xanh.',
    'Môi trường & bền vững',
  ],
  [
    'GDA005',
    'bo-suu-tap-hoa-van-viet-nam',
    'Bộ sưu tập Hoa văn Việt Nam',
    'Sưu tầm, nghiên cứu, số hóa hoa văn truyền thống phục vụ giáo dục, thiết kế và sản phẩm văn hóa.',
    'Di sản văn hóa',
  ],
  [
    'GDA006',
    'bo-suu-tap-cay-co-hoa-viet-nam',
    'Bộ sưu tập Cây có hoa Việt Nam',
    'Xây dựng tư liệu số về cây có hoa, lan tỏa tri thức thiên nhiên và đa dạng sinh học.',
    'Môi trường & bền vững',
  ],
  [
    'GDA007',
    'hanh-trinh-viet-phuc',
    'Hành trình Việt phục',
    'Lan tỏa giá trị trang phục truyền thống qua diễu hành, trình diễn, nghiên cứu và trải nghiệm.',
    'Di sản văn hóa',
  ],
  [
    'GDA008',
    'viet-nam-tu-te',
    'Việt Nam Tử Tế',
    'Lan tỏa hành động đẹp, sáng kiến xã hội và câu chuyện nhân văn.',
    'Trách nhiệm cộng đồng',
  ],
  [
    'GDA009',
    'ngo-edu',
    'Ngõ Edu',
    'Kết nối tri thức, giáo dục trải nghiệm và cơ hội học tập cho thế hệ trẻ.',
    'Giáo dục thế hệ trẻ',
  ],
  [
    'GDA010',
    'ca-heo-xanh',
    'Cá Heo Xanh',
    'Nâng cao nhận thức và thúc đẩy hành động vì môi trường nước, hệ sinh thái biển.',
    'Môi trường & bền vững',
  ],
  [
    'GDA011',
    'hoa-gieo-thu-vien',
    'Hoa GIEO Thư viện',
    'Kết nối nguồn lực xây dựng không gian đọc, lan tỏa văn hóa đọc và tiếp cận tri thức.',
    'Giáo dục thế hệ trẻ',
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
  ['gieo-unitour-2027', 'GIEO Unitour 2027'],
  ['trien-lam-gieo-son-mai-hoi-hoa-viet-nam', 'Triển lãm GIEO – Sơn mài Hội họa Việt Nam'],
  ['dien-dan-nhan-luc-doi-moi-sang-tao-tre', 'Diễn đàn Nhân lực Đổi mới Sáng tạo Trẻ'],
] as const;

const categorySeeds = [
  ['TT01', CategoryType.POST, 'Tin hoạt động', 'tin-hoat-dong'],
  ['TT02', CategoryType.POST, 'Dấu ấn GIEO', 'dau-an-gieo'],
  ['TT03', CategoryType.POST, 'Câu chuyện GIEO', 'cau-chuyen-gieo'],
  ['TT04', CategoryType.POST, 'Tri thức Di sản', 'tri-thuc-di-san'],
  ['TT05', CategoryType.POST, 'Góc nhìn chuyên gia', 'goc-nhin-chuyen-gia'],
  ['TT06', CategoryType.POST, 'Người GIEO', 'nguoi-gieo'],
  ['TT07', CategoryType.POST, 'Thông báo', 'thong-bao'],
  ['TT08', CategoryType.POST, 'Báo chí nói về GIEO', 'bao-chi-noi-ve-gieo'],
  ['SK01', CategoryType.EVENT, 'Triển lãm', 'trien-lam'],
  ['SK02', CategoryType.EVENT, 'Unitour', 'unitour'],
  ['SK03', CategoryType.EVENT, 'Diễn đàn', 'dien-dan'],
  ['SK04', CategoryType.EVENT, 'Hội thảo', 'hoi-thao'],
  ['SK05', CategoryType.EVENT, 'Talkshow', 'talkshow'],
  ['SK06', CategoryType.EVENT, 'Workshop', 'workshop'],
  ['SK07', CategoryType.EVENT, 'Môi trường', 'moi-truong'],
  ['SK08', CategoryType.EVENT, 'Thiện nguyện', 'thien-nguyen'],
  ['SK09', CategoryType.EVENT, 'Sinh hoạt cộng đồng', 'sinh-hoat-cong-dong'],
] as const;

const groupSeeds = [
  ['ADVISORY', 'Hội đồng Cố vấn'],
  ['FOUNDER', 'Thành viên sáng lập'],
  ['EXECUTIVE_BOARD', 'Ban Điều hành'],
  ['CORE_MEMBER', 'Thành viên nòng cốt'],
  ['AMBASSADOR', 'Đại sứ GIEO'],
  ['NETWORK', 'Mạng lưới trường học/địa phương'],
  ['COMMUNITY_MEMBER', 'Thành viên cộng đồng'],
] as const;

const settingSeeds: Array<{
  key: string;
  value: Prisma.InputJsonValue;
  description: string;
  isPublic?: boolean;
}> = [
  {
    key: 'site',
    description: 'Thông tin nhận diện dùng chung',
    isPublic: true,
    value: {
      name: 'GIEO – Hành trình Di sản Văn hóa Cộng đồng',
      shortName: 'GIEO',
      slogan: 'Gieo giá trị – Nối di sản – Kiến tạo tương lai',
      logoUrl: null,
      defaultLocale: 'VI',
      locales: ['VI', 'EN'],
    },
  },
  {
    key: 'brand',
    description: 'Mô tả nhận diện dùng ở header, footer và auth',
    isPublic: true,
    value: {
      shortDescriptor: 'Di sản · Cộng đồng',
      positioning: 'Cộng đồng độc lập, kết nối di sản văn hóa và phát triển bền vững chủ động.',
    },
  },
  {
    key: 'contact',
    description: 'Thông tin liên hệ công khai; giá trị null được ẩn',
    isPublic: true,
    value: {
      address: null,
      hotline: null,
      email: null,
      website: null,
      fanpage: null,
      tiktok: null,
      youtube: null,
    },
  },
  {
    key: 'theme',
    description: 'Design tokens của website',
    isPublic: true,
    value: {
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
  },
  {
    key: 'membership',
    description: 'Cấu hình đăng ký và pháp lý; chỉ mở sau khi có chính sách được duyệt',
    isPublic: true,
    value: { registrationOpen: false, privacyPolicyVersion: null, publicVerificationEnabled: true },
  },
  {
    key: 'analytics',
    description: 'Không bật analytics khi chưa có cấu hình và đồng ý',
    isPublic: true,
    value: { enabled: false, provider: null, measurementId: null },
  },
];

const emailTemplateSeeds = [
  [
    'verify-email',
    'Xác thực địa chỉ email',
    'Xác thực email tài khoản GIEO',
    'Xin chào {{fullName}},\n\nVui lòng xác thực email bằng đường dẫn sau: {{verificationUrl}}\n\nĐường dẫn có hiệu lực trong {{expiryHours}} giờ.',
    ['fullName', 'verificationUrl', 'expiryHours'],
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
    'Xin chào {{fullName}},\n\nGIEO đã tiếp nhận yêu cầu {{code}}. Bộ phận phụ trách sẽ phản hồi qua thông tin liên hệ bạn đã cung cấp.',
    ['fullName', 'code'],
  ],
  [
    'member-status',
    'Cập nhật hồ sơ thành viên',
    'Cập nhật trạng thái hồ sơ GIEO',
    'Xin chào {{fullName}},\n\nHồ sơ của bạn hiện ở trạng thái {{status}}. {{note}}',
    ['fullName', 'status', 'note'],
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
  for (const [code, type, name, slug] of categorySeeds) {
    await prisma.category.upsert({
      where: { code },
      update: {},
      create: { code, type, name, slug },
    });
  }
  for (const [code, name] of groupSeeds) {
    await prisma.memberGroup.upsert({ where: { code }, update: {}, create: { code, name } });
  }
}

/**
 * `pnpm db:seed -- --sync-content` (or SEED_SYNC_CONTENT=1) overwrites the public page copy of an
 * existing database with the text above. Without the flag, seeding never touches CMS-edited content.
 */
const syncContent =
  process.argv.includes('--sync-content') || process.env.SEED_SYNC_CONTENT === '1';

async function seedContent(adminId: string) {
  for (const setting of settingSeeds) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: {},
      create: {
        key: setting.key,
        value: setting.value,
        description: setting.description,
        isPublic: setting.isPublic ?? false,
      },
    });
  }
  for (const [key, location, label, href, sortOrder] of navigationSeeds) {
    await prisma.navigationItem.upsert({
      where: { key_locale: { key, locale: Locale.VI } },
      update: {},
      create: { key, location, label, href, sortOrder, locale: Locale.VI },
    });
  }
  for (const pageSeed of pageSeeds) {
    const status = pageSeed.status ?? PublishStatus.DRAFT;
    const page = await prisma.page.upsert({
      where: { key_locale: { key: pageSeed.key, locale: Locale.VI } },
      update: syncContent
        ? {
            title: pageSeed.title,
            description: pageSeed.description,
            seoTitle: pageSeed.title,
            seoDescription: pageSeed.description,
          }
        : {},
      create: {
        key: pageSeed.key,
        slug: pageSeed.slug,
        locale: Locale.VI,
        title: pageSeed.title,
        description: pageSeed.description,
        status,
        seoTitle: pageSeed.title,
        seoDescription: pageSeed.description,
        publishedAt: status === PublishStatus.PUBLISHED ? publishedAt : null,
      },
    });
    for (const section of pageSeed.sections) {
      await prisma.pageSection.upsert({
        where: { pageId_key: { pageId: page.id, key: section.key } },
        update: syncContent
          ? {
              type: section.type,
              eyebrow: section.eyebrow ?? null,
              title: section.title ?? null,
              content: section.content,
              ctaLabel: section.ctaLabel ?? null,
              ctaHref: section.ctaHref ?? null,
              sortOrder: section.sortOrder,
            }
          : {},
        create: {
          pageId: page.id,
          key: section.key,
          type: section.type,
          eyebrow: section.eyebrow ?? null,
          title: section.title ?? null,
          content: section.content,
          ctaLabel: section.ctaLabel ?? null,
          ctaHref: section.ctaHref ?? null,
          sortOrder: section.sortOrder,
          isVisible: true,
        },
      });
    }
  }
  for (const [code, name, subject, bodyText, variables] of emailTemplateSeeds) {
    await prisma.emailTemplate.upsert({
      where: { code },
      update: {},
      create: { code, name, subject, bodyText, variables },
    });
  }
  await prisma.certificateTemplate.upsert({
    where: { code: 'DEFAULT_INACTIVE' },
    update: {},
    create: {
      code: 'DEFAULT_INACTIVE',
      name: 'Mẫu chứng nhận chờ phê duyệt',
      content: 'Nội dung xác nhận sẽ được thiết lập sau khi mẫu và người ký được phê duyệt.',
      isActive: false,
    },
  });
  for (const [code, slug, name, summary, field] of projectSeeds) {
    await prisma.project.upsert({
      where: { code },
      update: {},
      create: {
        code,
        slug,
        name,
        summary,
        field,
        translationKey: code,
        content: '',
        publishStatus: PublishStatus.DRAFT,
      },
    });
  }
  for (const [slug, title] of postSeeds) {
    await prisma.post.upsert({
      where: { slug_locale: { slug, locale: Locale.VI } },
      update: {},
      create: {
        slug,
        title,
        translationKey: slug,
        sapo: '',
        content: '',
        authorId: adminId,
        status: PublishStatus.DRAFT,
      },
    });
  }
  for (const [slug, title] of eventSeeds) {
    await prisma.event.upsert({
      where: { slug_locale: { slug, locale: Locale.VI } },
      update: {},
      create: {
        slug,
        title,
        translationKey: slug,
        summary: '',
        content: '',
        publishStatus: PublishStatus.DRAFT,
      },
    });
  }
}

async function main() {
  await seedAccess();
  const admin = await seedAdmin();
  await seedTaxonomy();
  await seedContent(admin.id);
  const [permissions, roles, pages, projects, posts, events] = await Promise.all([
    prisma.permission.count(),
    prisma.role.count(),
    prisma.page.count(),
    prisma.project.count(),
    prisma.post.count(),
    prisma.event.count(),
  ]);
  console.log(
    JSON.stringify(
      { seed: 'completed', admin: admin.email, permissions, roles, pages, projects, posts, events },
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
