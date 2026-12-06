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
  '/quen-mat-khau': '/forgot-password',
  '/admin/du-an/:path*': '/admin/projects/:path*',
  '/admin/su-kien/:path*': '/admin/events/:path*',
  '/admin/tin-tuc/:path*': '/admin/news/:path*',
  '/admin/mang-luoi/:path*': '/admin/network/:path*',
  '/admin/doi-tac/:path*': '/admin/partners/:path*',
  '/admin/lien-he/:path*': '/admin/contact/:path*',
  '/admin/bao-cao/:path*': '/admin/reports/:path*',
  '/admin/phan-quyen/:path*': '/admin/access/:path*',
  '/admin/cai-dat/:path*': '/admin/settings/:path*',
};

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  poweredByHeader: false,
  reactStrictMode: true,
  // VS Code port forwarding serves the dev site from *.devtunnels.ms (used to test on phones).
  allowedDevOrigins: ['localhost', '127.0.0.1', '**.devtunnels.ms'],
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
  async rewrites() {
    const api = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(
      /\/+$/u,
      '',
    );
    return {
      beforeFiles: [
        // The browser calls the API through this origin (see apiOrigin in lib/api.ts).
        { source: '/api/v1/:path*', destination: api + '/:path*' },
      ],
    };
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
      {
        // Attendance scanning reads registration QR codes with the camera. Later entries win.
        source: '/admin/:path*',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=(), payment=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
