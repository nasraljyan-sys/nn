// The door of the closed trial: when it asks, when it is shut, and that nobody passes it without the
// code, whatever address they ask for or header they send.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { doorOf, isPass, passFor, TRIAL_COOKIE, TRIAL_NEXT } from '@/lib/trial';

const appEnv = vi.hoisted(() => ({ NEXT_PUBLIC_APP_ENV: 'development' }));
vi.mock('@/lib/env', () => ({ publicEnv: appEnv, isProduction: false }));

/** The language router, standing in: an address without a language is Arabic. */
vi.mock('next-intl/middleware', async () => {
  const { NextResponse } = await import('next/server');
  return { default: () => (request: NextRequest) => NextResponse.rewrite(new URL(`/ar${request.nextUrl.pathname}`, request.url), { request }) };
});

const jar = vi.hoisted(() => ({ set: vi.fn() }));
const countAttempt = vi.hoisted(() => vi.fn());
const redirect = vi.hoisted(() => vi.fn());
vi.mock('next/headers', () => ({ cookies: async () => jar, headers: async () => new Headers({ 'x-forwarded-for': '198.18.0.9, 10.0.0.1' }) }));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'en' }));
vi.mock('@/lib/supabase/system', () => ({ countAttempt }));
vi.mock('@/lib/i18n/navigation', () => ({ redirect }));

const { default: proxy } = await import('@/proxy');
const { enterTrialAction } = await import('@/lib/trial-actions');

const CODE = 'Laqta-2027';

describe('the state of the door', () => {
  it.each([
    [{ code: undefined, appEnv: 'development' }, 'open'],
    [{ code: '', appEnv: 'production' }, 'open'],
    [{ code: CODE, appEnv: 'development' }, 'asks'],
    [{ code: CODE, appEnv: 'staging' }, 'asks'],
    [{ code: CODE, appEnv: 'production' }, 'asks'],
    // The hosted test copy never stands open because a variable was forgotten or is too short.
    [{ code: undefined, appEnv: 'staging' }, 'shut'],
    [{ code: '  ', appEnv: 'staging' }, 'shut'],
    [{ code: 'short', appEnv: 'staging' }, 'shut'],
    [{ code: 'short', appEnv: 'production' }, 'shut'],
  ] as const)('%o is %s', (given, door) => expect(doorOf(given)).toBe(door));
});

describe('the code and the pass', () => {
  it('takes the code as a phone may write it, and nothing else', () => {
    const pass = passFor(CODE, CODE);
    expect(pass).toMatch(/^[0-9a-f]{64}$/);
    for (const same of [' laqta-2027 ', 'LAQTA-2027', 'laqta-\u0662\u0660\u0662\u0667']) expect(passFor(same, CODE)).toBe(pass);
    for (const other of ['', 'laqta-2026', 'laqta-20277', pass!]) expect(passFor(other, CODE)).toBeNull();
  });
  it('gives no pass for a code that is missing or too short', () => {
    for (const code of [undefined, '', 'short']) expect(passFor(code ?? '', code)).toBeNull();
  });
  it('knows the pass of the code in force only', () => {
    const pass = passFor(CODE, CODE)!;
    expect(isPass(pass, CODE)).toBe(true);
    expect(isPass(pass, 'another-code')).toBe(false);
    for (const wrong of [undefined, '', 'x', CODE, `${pass}0`, pass.toUpperCase()]) expect(isPass(wrong, CODE)).toBe(false);
    for (const code of [undefined, '', 'short']) expect(isPass(pass, code)).toBe(false);
  });
});

describe('every request', () => {
  interface Asked { cookie?: string; headers?: Record<string, string>; method?: string }
  const ask = (path: string, { cookie, headers = {}, method = 'GET' }: Asked = {}) =>
    proxy(new NextRequest(`https://laqta.test${path}`, { method, headers: { ...headers, ...(cookie ? { cookie: `${TRIAL_COOKIE}=${cookie}` } : {}) } }));
  const shownAt = (response: Response) => { const to = response.headers.get('x-middleware-rewrite'); return to === null ? null : new URL(to).pathname; };
  const goesOnTo = (response: Response) => response.headers.get(`x-middleware-request-${TRIAL_NEXT}`);

  beforeEach(() => { vi.stubEnv('TRIAL_CODE', CODE); });
  afterEach(() => { vi.unstubAllEnvs(); appEnv.NEXT_PUBLIC_APP_ENV = 'development'; });

  it('without the pass is shown the door at the address it asked for, in its language, and out of search engines', async () => {
    for (const [path, door] of [
      ['/', '/ar/enter'],
      ['/campaigns?sort=reward', '/ar/enter'],
      ['/en', '/en/enter'],
      ['/en/campaigns/cm-0001', '/en/enter'],
      ['/ar/faq', '/ar/enter'],
      ['/english', '/ar/enter'],
      ['/admin', '/ar/enter'],
      ['/auth/confirm?token_hash=abc&type=signup', '/ar/enter'],
    ] as const) {
      const response = await ask(path);
      expect(shownAt(response), path).toBe(door);
      expect(goesOnTo(response), path).toBe(path);
      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
      expect(response.headers.get('content-security-policy')).toContain("default-src 'self'");
      expect(response.headers.get('location')).toBeNull();
    }
  });
  it('is not let in by a header, a method, a wrong pass or the pass of an old code', async () => {
    const tries: Asked[] = [
      { headers: { [TRIAL_NEXT]: '/campaigns' } },
      { method: 'POST', headers: { 'next-action': 'x' } },
      { headers: { rsc: '1', 'next-router-prefetch': '1' } },
      { cookie: CODE },
      { cookie: passFor('another-code', 'another-code')! },
    ];
    for (const request of tries) expect(shownAt(await ask('/campaigns', request))).toBe('/ar/enter');
    expect(goesOnTo(await ask('/campaigns', { headers: { [TRIAL_NEXT]: 'https://elsewhere.test' } }))).toBe('/campaigns');
  });
  it('goes on to the site from the door’s own address', async () => {
    for (const path of ['/enter', '/en/enter', '/ar/enter']) expect(goesOnTo(await ask(path))).toBe('/');
  });
  it('with the pass sees the site as it is, and the private areas still ask for a sign-in', async () => {
    const cookie = passFor(CODE, CODE)!;
    const response = await ask('/campaigns', { cookie, headers: { [TRIAL_NEXT]: '/x' } });
    expect(shownAt(response)).toBe('/ar/campaigns');
    expect(goesOnTo(response)).toBeNull();
    expect((await ask('/admin', { cookie })).headers.get('location')).toBe('https://laqta.test/login?next=%2Fadmin');
  });
  it('is stopped on the hosted test copy as long as no code is set', async () => {
    vi.stubEnv('TRIAL_CODE', '');
    expect(shownAt(await ask('/campaigns'))).toBe('/ar/campaigns');
    appEnv.NEXT_PUBLIC_APP_ENV = 'staging';
    expect(shownAt(await ask('/campaigns', { cookie: passFor(CODE, CODE)! }))).toBe('/ar/enter');
  });
});

describe('giving the code', () => {
  const give = (trial_code: string | null, next = '/campaigns?q=1') => {
    const form = new FormData();
    if (trial_code !== null) form.set('trial_code', trial_code);
    form.set('next', next);
    return enterTrialAction(null, form);
  };
  beforeEach(() => { vi.stubEnv('TRIAL_CODE', CODE); for (const mock of [jar.set, countAttempt, redirect]) mock.mockReset(); countAttempt.mockResolvedValue({ allowed: true }); });
  afterEach(() => { vi.unstubAllEnvs(); });

  it('lets the browser in for a month and takes it where it was going', async () => {
    await give('laqta-2027');
    expect(countAttempt).toHaveBeenCalledWith('clip_submit_attempt', 'trial|198.18.0.9');
    const [name, value, options] = jar.set.mock.calls[0]!;
    expect([name, isPass(value, CODE)]).toEqual([TRIAL_COOKIE, true]);
    expect(options).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/', maxAge: 2_592_000 });
    expect(redirect).toHaveBeenCalledWith({ href: '/campaigns?q=1', locale: 'en' });
  });
  it('never leads to another site', async () => {
    for (const next of ['https://elsewhere.test/', '//elsewhere.test', '/\\elsewhere.test', 'javascript:alert(1)', '']) await give(CODE, next);
    expect(redirect.mock.calls.map(([{ href }]) => href)).toEqual(['/', '/', '/', '/', '/']);
  });
  it('says that a code is wrong or missing, and stops after too many', async () => {
    expect(await give('laqta-2026')).toEqual({ ok: false, code: 'TRIAL_CODE_WRONG' });
    for (const nothing of ['', '  ', null]) expect(await give(nothing)).toMatchObject({ ok: false, code: 'VALIDATION_FAILED', fields: { trial_code: 'TOO_SHORT' } });
    countAttempt.mockResolvedValue({ allowed: false, retryAfterSeconds: 600 });
    expect(await give(CODE)).toEqual({ ok: false, code: 'RATE_LIMITED', retryAfterSeconds: 600 });
    expect(jar.set).not.toHaveBeenCalled();
  });
});
