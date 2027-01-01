import { readdirSync } from 'node:fs';
import { unstable_doesMiddlewareMatch as runs } from 'next/experimental/testing/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/env', () => ({ publicEnv: { NEXT_PUBLIC_APP_ENV: 'development' }, isProduction: false }));
vi.mock('next-intl/middleware', () => ({ default: () => () => undefined }));
const { config } = await import('@/proxy');

const meets = (url: string) => runs({ config, url, nextConfig: {} });

describe('the door stands in front of every page', () => {
  it.each(['/', '/ar', '/en/campaigns', '/ar.rsc', '/ar/campaigns.rsc', '/ar/campaigns/cm-0003.rsc', '/ar/campaigns.segments/_tree.segment.rsc', '/ar/invite/a.b', '/ar/invite/a.png', '/api/login', '/apix/login', '/_vercel/login', '/_next/login', '/media/login', '/media/invite/a.png'])('%s', (url) => expect(meets(url)).toBe(true));
});
describe('files and API routes are served without it', () => {
  it.each(['/_next/static/chunks/x.js', '/_next/image', '/api/v1/health', '/api/v1/cron/upkeep', '/api/files/x', '/api/covers/x', '/api/session/expired', '/robots.txt', '/sitemap.xml', '/icon.svg', '/apple-icon.png', '/manifest.webmanifest', ...readdirSync('public/media').map((f) => `/media/${f}`)])('%s', (url) => expect(meets(url)).toBe(false));
});
