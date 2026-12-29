import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./lib/i18n/request.ts');

// Baseline security headers. The Content-Security-Policy (with a per-request nonce) is
// added together with authentication in Module 2 — see docs/specs/SECURITY-PLAN.md §3.4.
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

// Only the site that is open to the public belongs in a search engine. A copy for trying things out says
// so with every answer. robots.txt does not close it as well: a crawler that is kept out never reads this.
const isProduction = process.env.NEXT_PUBLIC_APP_ENV === 'production';
const unlisted = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];

const nextConfig: NextConfig = {
  // The repository also holds the previous site with its own lockfile; pin the root here.
  turbopack: { root: import.meta.dirname },
  poweredByHeader: false,
  reactStrictMode: true,
  // The pictures of published clips (content/homepage-clips.ts, demo-campaigns.ts, content-fields.ts) are fetched, made
  // small and served by this server, so a visitor's browser never fetches a picture from a platform.
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' },
      { protocol: 'https', hostname: '**.tiktokcdn.com' },
      { protocol: 'https', hostname: '**.tiktokcdn-us.com' },
      { protocol: 'https', hostname: '**.tiktokcdn-eu.com' },
      { protocol: 'https', hostname: '**.cdninstagram.com' },
      { protocol: 'https', hostname: '**.fbcdn.net' },
    ],
  },
  // The page of one invented campaign gave way to the campaigns themselves (December 2026).
  async redirects() {
    return [
      { source: '/example-campaign', destination: '/campaigns', permanent: false },
      { source: '/en/example-campaign', destination: '/en/campaigns', permanent: false },
    ];
  },
  async headers() {
    return [
      { source: '/:path*', headers: [...securityHeaders, ...(isProduction ? [] : unlisted)] },
      // The download route redirects to a signed address in private storage: nothing about
      // the page the person came from goes with it. A later entry wins for the same header.
      { source: '/api/files/:id', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
    ];
  },
};

export default withNextIntl(nextConfig);
