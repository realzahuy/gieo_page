import type { NextConfig } from 'next';

const legacyRoutes: Record<string, string> = {
  '/gioi-thieu': '/about',
  '/du-an/:path*': '/projects/:path*',
  '/thanh-vien/:path*': '/members/:path*',
  '/tin-tuc/:path*': '/news/:path*',
  '/su-kien/:path*': '/events/:path*',
  '/lien-he': '/contact',
  '/tim-kiem': '/search',
  '/dang-nhap': '/login',
  '/dang-ky': '/register',
  '/quen-mat-khau': '/forgot-password',
  '/xac-thuc-email': '/verify-email',
  '/xac-thuc/chung-nhan/:path*': '/verify/certificate/:path*',
  '/xac-thuc/the-thanh-vien/:path*': '/verify/member-card/:path*',
  '/xac-thuc/:path*': '/verify/:path*',
  '/chinh-sach-bao-mat': '/privacy-policy',
  '/dieu-khoan': '/terms',
  '/quy-che': '/rules',
  '/portal/ho-so': '/portal/profile',
  '/portal/the-thanh-vien': '/portal/member-card',
  '/portal/du-an': '/portal/projects',
  '/portal/su-kien': '/portal/events',
  '/portal/dong-gop': '/portal/contributions',
  '/portal/gio-cong-dong': '/portal/community-hours',
  '/portal/chung-nhan': '/portal/certificates',
  '/portal/thu-vien': '/portal/library',
  '/portal/thong-bao': '/portal/notifications',
  '/portal/mang-luoi': '/portal/network',
  '/portal/sang-kien': '/portal/ideas',
  '/portal/bao-mat': '/portal/security',
  '/admin/thanh-vien': '/admin/members',
  '/admin/du-an/:path*': '/admin/projects/:path*',
  '/admin/su-kien/:path*': '/admin/events/:path*',
  '/admin/tin-tuc/:path*': '/admin/news/:path*',
  '/admin/mang-luoi/:path*': '/admin/network/:path*',
  '/admin/doi-tac/:path*': '/admin/partners/:path*',
  '/admin/dong-gop/:path*': '/admin/contributions/:path*',
  '/admin/chung-nhan/:path*': '/admin/certificates/:path*',
  '/admin/thu-vien/:path*': '/admin/library/:path*',
  '/admin/lien-he/:path*': '/admin/contact/:path*',
  '/admin/bao-cao/:path*': '/admin/reports/:path*',
  '/admin/phan-quyen/:path*': '/admin/access/:path*',
  '/admin/nhat-ky/:path*': '/admin/audit/:path*',
  '/admin/cai-dat/:path*': '/admin/settings/:path*',
};

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  poweredByHeader: false,
  reactStrictMode: true,
  allowedDevOrigins: ['localhost', '127.0.0.1'],
  transpilePackages: ['@gieo/ui'],
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  async redirects() {
    return Object.entries(legacyRoutes).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
  },
  async headers() {
    const api = new URL(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1');
    const scriptPolicy =
      process.env.NODE_ENV === 'production'
        ? "'self' 'unsafe-inline'"
        : "'self' 'unsafe-inline' 'unsafe-eval'";
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
          {
            key: 'Content-Security-Policy',
            value: `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: https:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src ${scriptPolicy}; connect-src 'self' ${api.origin};`,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
