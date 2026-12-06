import type { NextConfig } from 'next';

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
  async rewrites() {
    const api = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1').replace(
      /\/+$/u,
      '',
    );
    const site = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/u, '');
    // Shared-domain deployments route /api/v1 at the Vercel project level. On Vercel a rewrite
    // to this deployment's own /api/v1 would proxy Next back into itself (infinite loop).
    if (
      process.env.VERCEL ||
      process.env.GIEO_API_SERVICE_URL ||
      (site && api === site + '/api/v1')
    )
      return [];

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
