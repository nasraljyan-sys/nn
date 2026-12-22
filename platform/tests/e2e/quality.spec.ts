// Every screen of this module, in both languages and at both ends of the width range:
// automated accessibility rules, direction, no sideways scrolling, no console or
// content-security errors. (TEST-PLAN §6 and §7.)
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, grantOwner, makeBrandOwner, makeClipper, PASSWORD, setUpAuthenticator, signIn, stackPool, test, uniqueEmail, watchConsole } from './fixtures';

const WIDTHS = [360, 768, 1440];

async function check(page: Page, path: string, locale: 'ar' | 'en'): Promise<void> {
  const problems = watchConsole(page);
  const response = await page.goto(locale === 'en' ? `/en${path === '/' ? '' : path}` : path);
  expect(response?.status(), `${locale} ${path}`).toBeLessThan(400);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
  await expect(page.locator('h1')).toHaveCount(1);

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${locale} ${path} at ${width}px scrolls sideways`).toBeLessThanOrEqual(0);
  }

  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(
    results.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`),
    `${locale} ${path}`,
  ).toEqual([]);
  expect(problems, `${locale} ${path}`).toEqual([]);
}

const everyLocale = ['ar', 'en'] as const;

test.describe('quality of every screen', () => {
  for (const locale of everyLocale) {
    test(`public screens (${locale})`, async ({ page }) => {
      for (const path of ['/', '/login', '/signup', '/signup/brand', '/signup/clipper', '/forgot-password', '/check-email', '/auth/confirm', '/invite/not-a-real-invitation']) {
        await check(page, path, locale);
      }
    });

    test(`brand screens (${locale})`, async ({ page }) => {
      const owner = await makeBrandOwner();
      await stackPool().query(
        `insert into public.invitations (org_id, email, roles, token_hash, expires_at, invited_by)
         values ($1, $2::text, '{brand_member}', encode(extensions.digest($2::text, 'sha256'), 'hex'), now() + interval '7 days', $3)`,
        [owner.orgId, uniqueEmail('pending'), owner.id],
      );
      await signIn(page, owner.email);
      for (const path of ['/brand', '/brand/team', '/account', '/mfa/setup']) await check(page, path, locale);
      // With the editor open and the authenticator set-up showing its code.
      await page.goto(locale === 'en' ? '/en/brand/team' : '/brand/team');
      await page.getByRole('listitem').filter({ hasText: owner.email }).getByRole('button').first().click();
      const editor = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(editor.violations.map((violation) => violation.id)).toEqual([]);
    });

    test(`clipper and agency screens (${locale})`, async ({ page, browser }) => {
      const clipper = await makeClipper('applied');
      await signIn(page, clipper.email);
      for (const path of ['/clipper', '/account']) await check(page, path, locale);

      const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.18.200.200' } });
      const admin = await context.newPage();
      const email = uniqueEmail('owner');
      grantOwner(email);
      await stackPool().query(`update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')) where email = $1`, [email, PASSWORD]);
      await signIn(admin, email);
      await check(admin, '/mfa/setup', locale);
      await admin.locator('main form button[type="submit"]').first().click();
      await expect(admin.locator('code')).toBeVisible();
      const setup = await new AxeBuilder({ page: admin }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(setup.violations.map((violation) => violation.id)).toEqual([]);
      await admin.goto('/mfa/setup');
      await setUpAuthenticator(admin);
      await expect(admin).toHaveURL(/\/admin$/);
      for (const path of ['/admin', '/admin/team', '/account', '/mfa']) await check(admin, path, locale);
      await context.close();
    });
  }

  test('the keyboard alone completes sign-in, and focus is always visible', async ({ page }) => {
    const owner = await makeBrandOwner();
    await page.goto('/login');
    await page.keyboard.press('Tab'); // skip link
    await expect(page.locator(':focus')).toHaveAttribute('href', '#main');
    for (let i = 0; i < 12; i += 1) {
      const name = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.name ?? '');
      if (name === 'email') break;
      await page.keyboard.press('Tab');
    }
    await page.keyboard.type(owner.email);
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement!);
      return `${style.outlineStyle} ${style.outlineWidth} ${style.boxShadow}`;
    });
    expect(outline).not.toBe('none 0px none');
    await page.keyboard.press('Tab');
    await page.keyboard.type(PASSWORD);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/brand$/);
  });

  test('every response carries the security headers, with a fresh nonce each time', async ({ request }) => {
    const nonces = new Set<string>();
    for (const path of ['/', '/login', '/en/signup', '/admin', '/nothing-here']) {
      const response = await request.get(path, { maxRedirects: 0 });
      const headers = response.headers();
      const policy = headers['content-security-policy'] ?? '';
      expect(policy, path).toContain("default-src 'self'");
      expect(policy, path).toContain("frame-ancestors 'none'");
      expect(policy, path).toContain("connect-src 'self'");
      expect(policy, path).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=_-]{16,}' 'strict-dynamic'/);
      expect(policy, path).not.toContain("'unsafe-eval'");
      expect(policy.match(/script-src[^;]*/)![0], path).not.toContain("'unsafe-inline'");
      nonces.add(policy.match(/'nonce-([^']+)'/)![1]!);
      expect(headers['x-content-type-options'], path).toBe('nosniff');
      expect(headers['x-frame-options'], path).toBe('DENY');
      expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
      expect(headers['strict-transport-security'], path).toContain('max-age=');
      expect(headers['permissions-policy'], path).toBeTruthy();
      expect(headers['x-powered-by'], path).toBeUndefined();
    }
    expect(nonces.size).toBe(5);
  });

  test('a form posted from another site is refused', async ({ request }) => {
    const response = await request.post('/login', {
      headers: { origin: 'https://evil.example', 'next-action': 'x'.repeat(40), 'content-type': 'text/plain;charset=UTF-8' },
      data: '[]',
      maxRedirects: 0,
    });
    expect(response.status()).toBeGreaterThanOrEqual(400);
  });
});
