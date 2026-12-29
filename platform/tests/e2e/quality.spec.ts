// Every screen of this module, in both languages and at both ends of the width range:
// automated accessibility rules, direction, no sideways scrolling, no console or
// content-security errors. (TEST-PLAN §6 and §7.)
import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { campaignScenes } from '../support/campaign-scenes';
import { clipAt, verifiedAccount } from '../support/clip-world';
import { approvedReading, earningClip, enterReading, runRewardsTask } from '../support/reward-world';
import { supportScene } from '../support/support-world';
import { agencyMember, ar, as, campaignAt, en, expect, grantOwner, makeApplicant, makeBrandOwner, makeClipper, PASSWORD, press, reachesTheSite, setUpAuthenticator, signIn, stackPool, test, uniqueEmail, visitor, watchConsole } from './fixtures';

const WIDTHS = [360, 768, 1440];

async function check(page: Page, path: string, locale: 'ar' | 'en'): Promise<void> {
  const problems = watchConsole(page);
  const response = await page.goto(locale === 'en' ? `/en${path === '/' ? '' : path}` : path);
  expect(response?.status(), `${locale} ${path}`).toBeLessThan(400);
  // Not some other page it led to.
  expect(new URL(page.url()).pathname).toBe((locale === 'en' ? `/en${path === '/' ? '' : path}` : path).split('?')[0]);
  await expect(page.locator('html')).toHaveAttribute('lang', locale);
  await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr');
  await expect(page.locator('h1')).toHaveCount(1);
  // What opens on demand is part of the screen: a form under "change", an earlier version.
  await page.locator('main details').evaluateAll((folds) => folds.forEach((fold) => ((fold as HTMLDetailsElement).open = true)));

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${locale} ${path} at ${width}px scrolls sideways`).toBeLessThanOrEqual(0);
  }

  expect(await violations(page), `${locale} ${path}`).toEqual([]);
  expect(problems, `${locale} ${path}`).toEqual([]);
}

async function violations(page: Page): Promise<string[]> {
  // A dialog fades in; colours measured half-way through would be reported as too faint.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        // One that repeats, or stands paused such as a slide's timer, has no end to wait for.
        .filter((animation) => animation.playState === 'running' && animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => null)),
    ),
  );
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return results.violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`);
}

/** Opens the dialog of a section of a campaign's page and checks it as it stands open. */
async function dialogIsSound(page: Page, path: string, section: string, locale: 'ar' | 'en'): Promise<void> {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(locale === 'en' ? `/en${path}` : path);
  await press(page.locator(`${section} [aria-haspopup="dialog"]`));
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await violations(page), `${locale} ${path} with its dialog open`).toEqual([]);
}

const everyLocale = ['ar', 'en'] as const;

test.describe('quality of every screen', () => {
  for (const locale of everyLocale) {
    test(`public screens (${locale})`, async ({ page }) => {
      for (const path of ['/login', '/signup', '/signup/brand', '/signup/clipper', '/forgot-password', '/check-email', '/auth/confirm', '/invite/not-a-real-invitation']) {
        await check(page, path, locale);
      }
    });

    test(`the public site (${locale})`, async ({ page, request }) => {
      test.setTimeout(240_000);
      // With a campaign of the platform among the demo ones, and its own page.
      const { campaigns } = await campaignScenes();
      const { rows } = await stackPool().query<{ page: string }>(`select '/campaigns/' || lower(code) as page from public.campaigns where id = $1`, [campaigns.open]);
      const open = rows[0]!.page;
      await reachesTheSite(async () => expect(await (await request.get('/campaigns')).text()).toContain(open));
      for (const path of ['/', '/campaigns', open, '/campaigns/drb7h-stream-moments', '/how-it-works', '/advertisers', '/clippers', '/faq', '/contact', '/join/advertiser', '/join/clipper', '/terms', '/privacy']) {
        await check(page, path, locale);
      }
      // Trying a demo campaign out, in its window.
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(`${locale === 'en' ? '/en' : ''}/campaigns/abu-julia-recipes`);
      await press(page.getByRole('button', { name: (locale === 'en' ? en : ar).market.try.short }));
      await expect(page.getByRole('dialog')).toBeVisible();
      expect(await violations(page), `${locale} trying a campaign out`).toEqual([]);
      // Forms showing their errors, and the site's menu open on a phone.
      await page.setViewportSize({ width: 1440, height: 800 });
      for (const path of ['/join/advertiser', '/contact']) {
        await page.goto(locale === 'en' ? `/en${path}` : path);
        await page.locator('main form button[type="submit"]').click();
        await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible();
        expect(await violations(page), `${locale} ${path} with errors`).toEqual([]);
      }
      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(locale === 'en' ? '/en' : '/');
      await page.locator('header button[aria-haspopup="dialog"]:visible').click();
      expect(await violations(page), `${locale} site menu open`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });

    test(`the component gallery and the admin model (${locale})`, async ({ page }) => {
      for (const path of ['/dev/components', '/dev/admin-model']) await check(page, path, locale);
      // An open dialog, and a toast.
      await page.setViewportSize({ width: 1440, height: 800 });
      await page.goto(locale === 'en' ? '/en/dev/components' : '/dev/components');
      await page.locator('main [aria-haspopup="dialog"]').first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      expect(await violations(page), `${locale} dialog open`).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
    });

    test(`brand screens (${locale})`, async ({ page }) => {
      const owner = await makeBrandOwner();
      await stackPool().query(
        `insert into public.invitations (org_id, email, roles, token_hash, expires_at, invited_by)
         values ($1, $2::text, '{brand_member}', encode(extensions.digest($2::text, 'sha256'), 'hex'), now() + interval '7 days', $3)`,
        [owner.orgId, uniqueEmail('pending'), owner.id],
      );
      await signIn(page, owner.email);
      for (const path of ['/brand', '/brand/team', '/brand/campaigns', '/brand/reports', '/brand/billing', '/brand/messages', '/account', '/mfa/setup']) await check(page, path, locale);
      // With the editor open and the authenticator set-up showing its code.
      await page.goto(locale === 'en' ? '/en/brand/team' : '/brand/team');
      await page.getByRole('listitem').filter({ hasText: owner.email }).getByRole('button').first().click();
      const editor = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(editor.violations.map((violation) => violation.id)).toEqual([]);
    });

    test(`the client's campaigns (${locale})`, async ({ page, browser }) => {
      test.setTimeout(150_000);
      const { client, suspended, campaigns } = await campaignScenes();
      await signIn(page, client.email);
      const all = ['draft', 'returned', 'proposed', 'approved', 'active', 'cancelled'] as const;
      for (const path of ['/brand/campaigns', '/brand/campaigns/new', ...all.map((name) => `/brand/campaigns/${campaigns[name]}`)]) await check(page, path, locale);
      await dialogIsSound(page, `/brand/campaigns/${campaigns.approved}`, '#cancel', locale);

      const { page: closed } = await visitor(browser);
      await signIn(closed, suspended.email);
      await check(closed, '/account/suspended', locale);
      await closed.context().close();
    });

    test(`the agency's clients, clippers and campaigns (${locale})`, async ({ page, browser }) => {
      test.setTimeout(240_000);
      const { client, campaigns } = await campaignScenes();
      await agencyMember(page, ['campaign_manager']);
      const seen = ['inReview', 'proposed', 'active'] as const;
      for (const path of ['/admin/clients', `/admin/clients/${client.orgId}`, '/admin/campaigns', '/admin/campaigns/new', ...seen.map((name) => `/admin/campaigns/${campaigns[name]}`)]) await check(page, path, locale);
      await dialogIsSound(page, `/admin/campaigns/${campaigns.inReview}`, '#request', locale);

      const { page: finance } = await visitor(browser);
      await agencyMember(finance, ['finance']);
      for (const name of ['approved', 'completed'] as const) await check(finance, `/admin/campaigns/${campaigns[name]}`, locale);
      await finance.context().close();

      await makeApplicant();
      await makeClipper('suspended');
      const { page: community } = await visitor(browser);
      await agencyMember(community, ['community']);
      await check(community, '/admin/clippers', locale);
      await community.context().close();
    });

    test(`a clipper's campaigns (${locale})`, async ({ page, browser }) => {
      test.setTimeout(150_000);
      const { clipper, campaigns } = await campaignScenes();
      await signIn(page, clipper.email);
      const all = ['open', 'active', 'termsChanged', 'removed', 'completed'] as const;
      for (const path of ['/clipper/campaigns', ...all.map((name) => `/clipper/campaigns/${campaigns[name]}`)]) await check(page, path, locale);

      const { page: applicant } = await visitor(browser);
      await signIn(applicant, (await makeApplicant()).email);
      await check(applicant, '/clipper/campaigns', locale);
      await applicant.context().close();
    });

    test(`clips and accounts, for all three (${locale})`, async ({ page, browser }) => {
      test.setTimeout(240_000);
      const { campaignId, clipId: waiting, people, orgId } = await clipAt('submitted', { opinion: 'reject' });
      const world = { campaignId, orgId, people } as never;
      const { clipId: toFix } = await clipAt('needs_changes', { world });
      const { clipId: rejected } = await clipAt('rejected', { world });
      await verifiedAccount(people.clipper, 'youtube');
      const add = (platform: string, handle: string) => as<{ account_id: string }>(people.clipper, 'cmd_social_account_add', { p_platform: platform, p_handle: handle, p_consent_version: 'test' });
      await add('snapchat', `snap_${Date.now().toString().slice(-8)}`);
      const { account_id: asked } = await add('instagram', `insta_${Date.now().toString().slice(-8)}`);
      await as(people.clipper, 'cmd_social_account_request_check', { p_account: asked });

      // The campaign asks about the audience: one clip with an empty form, one with a proof to judge.
      await stackPool().query(`update public.campaigns set audience_rule = '"نصف المشاهدين على الأقل في السعودية"' where id = $1`, [campaignId]);
      await stackPool().query(
        `with f as (insert into public.files (bucket, path, campaign_id, mime, size_bytes, purpose) values ('view-proofs', $1 || '/quality', $2, 'video/mp4', 1000, 'audience_proof') returning id)
         insert into public.audience_proofs (clip_id, file_id, note) select $1::uuid, id, 'آخر 28 يوماً' from f`,
        [waiting, campaignId],
      );
      await signIn(page, people.clipper.email);
      for (const path of ['/clipper/clips', `/clipper/clips/${waiting}`, '/clipper/clips/submit', `/clipper/clips/${toFix}`, `/clipper/clips/${rejected}`, '/clipper/accounts', `/clipper/campaigns/${campaignId}`]) await check(page, path, locale);

      const { page: client } = await visitor(browser);
      await signIn(client, people.client.email);
      await check(client, '/brand/clips', locale);
      await client.context().close();

      const { page: reviewer } = await visitor(browser);
      await agencyMember(reviewer, ['reviewer']);
      for (const path of ['/admin/review', `/admin/review/${waiting}`, '/admin/accounts']) await check(reviewer, path, locale);
      await reviewer.setViewportSize({ width: 360, height: 800 });
      await reviewer.goto(`${locale === 'en' ? '/en' : ''}/admin/review/${waiting}`);
      await press(reviewer.locator('main [aria-haspopup="dialog"]').last());
      await expect(reviewer.getByRole('dialog')).toBeVisible();
      expect(await violations(reviewer), `${locale} rejection dialog`).toEqual([]);
      await reviewer.context().close();
    });

    test(`views, flags and rewards (${locale})`, async ({ page, browser }) => {
      test.setTimeout(240_000);
      const { clipId } = await earningClip();
      await approvedReading(clipId, 20_000);
      await approvedReading(clipId, 15_000);
      await enterReading(clipId, 31_000);
      await agencyMember(page, ['campaign_manager', 'reviewer']);
      for (const path of ['/admin/views', '/admin/views?show=due', `/admin/views/${clipId}`, '/admin/flags', `/admin/flags/${clipId}`]) await check(page, path, locale);
      const { page: finance } = await visitor(browser);
      await agencyMember(finance, ['finance']);
      await check(finance, '/admin/rewards?show=all', locale);
      await finance.context().close();
    });

    test(`results and appeals (${locale})`, async ({ page, browser }) => {
      test.setTimeout(240_000);
      const { clipId, campaignId, orgId, people } = await earningClip();
      await approvedReading(clipId, 212_000);
      const { clipId: second } = await earningClip('approved', { world: { campaignId, orgId, people } as never, platform: 'youtube' });
      await approvedReading(second, 61_200);
      const { clipId: rejected } = await clipAt('rejected', { world: { campaignId, orgId, people } as never });
      await signIn(page, people.clipper.email);
      await check(page, `/clipper/clips/${rejected}`, locale);
      await as(people.clipper, 'cmd_appeal_open', { p_clip: rejected, p_body: 'المقطع من الحلقة المعتمدة نفسها.' });
      for (const path of ['/clipper', '/clipper/earnings', '/clipper/clips', `/clipper/clips/${clipId}`, `/clipper/clips/${rejected}`]) await check(page, path, locale);
      const { page: client } = await visitor(browser);
      await signIn(client, people.client.email);
      for (const path of ['/brand', '/brand/clips', `/brand/campaigns/${campaignId}`, '/brand/team']) await check(client, path, locale);
      await client.context().close();
      const { page: manager } = await visitor(browser);
      await agencyMember(manager, ['campaign_manager']);
      for (const path of ['/admin/appeals', '/admin', `/admin/clippers/${people.clipper.id}`]) await check(manager, path, locale);
      await manager.goto(`${locale === 'en' ? '/en' : ''}/admin/appeals`);
      await press(manager.locator('main [aria-haspopup="dialog"]').first());
      await expect(manager.getByRole('dialog')).toBeVisible();
      expect(await violations(manager), `${locale} appeal dialog`).toEqual([]);
      await manager.context().close();
    });

    test(`notifications, support and guides (${locale})`, async ({ page, browser }) => {
      test.setTimeout(240_000);
      const clipper = await makeClipper('approved');
      const owner = await makeBrandOwner();
      const written = await supportScene({ clipperId: clipper.id, clientId: owner.id, orgId: owner.orgId });
      await signIn(page, clipper.email);
      for (const path of ['/clipper/notifications', '/clipper/support', `/clipper/support/${written.clipperTicket}`, '/clipper/learn', `/clipper/learn/${written.slug}`]) await check(page, path, locale);
      const { page: client } = await visitor(browser);
      await signIn(client, owner.email);
      for (const path of ['/brand/notifications', '/brand/messages', `/brand/messages/${written.clientTicket}`]) await check(client, path, locale);
      await client.context().close();
      const { page: agency } = await visitor(browser);
      await agencyMember(agency, ['agency_owner']);
      for (const path of ['/admin/notifications', '/admin/notifications/templates', '/admin/notifications/templates/clip_approved', '/admin/support?show=pending', `/admin/support/${written.clipperTicket}`, '/admin/content', '/admin/content/new', `/admin/content/${written.article}`])
        await check(agency, path, locale);
      await agency.context().close();
    });

    test(`withdrawals, refunds, billing and reports (${locale})`, async ({ page, browser }) => {
      test.setTimeout(240_000);
      const { clipId, campaignId, people } = await earningClip();
      await approvedReading(clipId, 60_000);
      await runRewardsTask();
      const settled = await campaignAt('settled');
      const prefix = locale === 'en' ? '/en' : '';
      await signIn(page, people.clipper.email);
      await check(page, '/clipper/withdrawals', locale);
      await page.goto(`${prefix}/mfa/setup?next=${prefix}/clipper/withdrawals`);
      await setUpAuthenticator(page);
      await expect(page).toHaveURL(/\/clipper\/withdrawals$/);
      await page.locator('input[name="holder_name"]').fill('ريان السالم');
      await press(page.locator('form:has(input[name="holder_name"]) button[type="submit"]'));
      await expect(page.locator('input[name="holder_name"]')).toBeHidden();
      const { page: finance } = await visitor(browser);
      await agencyMember(finance, ['agency_owner']);
      await check(finance, '/admin/withdrawals?show=methods', locale);
      await stackPool().query(`update public.payout_methods set verified = true where clipper_id = $1`, [people.clipper.id]);
      await page.reload();
      await page.locator('input[name="amount"]').fill('100');
      await press(page.locator('form:has(input[name="amount"]) button[type="submit"]'));
      await expect(page.locator('input[name="amount"]')).toHaveCount(0);
      await check(page, '/clipper/withdrawals', locale);
      const invoice = (await stackPool().query(`select id from public.invoices where campaign_id = $1 order by issued_at limit 1`, [settled.campaignId])).rows[0].id;
      for (const path of ['/admin/withdrawals', '/admin/withdrawals?show=refunds', '/admin/ledger', '/admin/reports', `/admin/reports/${campaignId}`, `/admin/invoices/${invoice}`]) await check(finance, path, locale);
      await finance.goto(`${prefix}/admin/withdrawals`);
      await press(finance.locator('main [aria-haspopup="dialog"]').first());
      await expect(finance.getByRole('dialog')).toBeVisible();
      expect(await violations(finance), `${locale} refusal dialog`).toEqual([]);
      await finance.context().close();
      const { page: client } = await visitor(browser);
      await signIn(client, settled.people.client.email);
      for (const path of ['/brand/billing', `/brand/billing/${invoice}`, '/brand/reports', `/brand/reports/${settled.campaignId}`]) await check(client, path, locale);
      await client.context().close();
    });

    test(`clipper and agency screens (${locale})`, async ({ page, browser }) => {
      const clipper = await makeClipper('applied');
      await signIn(page, clipper.email);
      for (const path of ['/clipper', '/clipper/application', '/clipper/earnings', '/account']) await check(page, path, locale);
      await page.setViewportSize({ width: 1440, height: 800 });
      await page.goto(locale === 'en' ? '/en/clipper/application' : '/clipper/application');
      await page.locator('main form button[type="submit"]').click();
      await expect(page.locator('main').getByRole('alert').first()).toBeVisible();
      expect(await violations(page), `${locale} application with errors`).toEqual([]);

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
      await stackPool().query(
        `select public.cmd_submit_inquiry('campaign', 'سارة العتيبي', $1, '+966500000000', 'قهوة سديم',
           '{"goal":"تعريف بالمتجر","platforms":["tiktok","x"],"budget_range":"5k_20k","content_url":"https://example.com/a-long-address/that-must-wrap"}'::jsonb, 'ar')`,
        [uniqueEmail('lead')],
      );
      await stackPool().query('insert into public.erasure_requests (user_id) values ($1)', [clipper.id]);
      for (const path of ['/admin', '/admin/requests', '/admin/team', '/admin/campaigns', '/admin/settings', '/admin/audit', '/admin/deletions', '/account', '/mfa']) await check(admin, path, locale);
      await admin.setViewportSize({ width: 1440, height: 800 });
      await admin.goto(locale === 'en' ? '/en/admin/requests' : '/admin/requests');
      await admin.locator('main [aria-haspopup="dialog"]').first().click();
      await expect(admin.getByRole('dialog')).toBeVisible();
      expect(await violations(admin), `${locale} close-request dialog`).toEqual([]);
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
    // Files travel between the browser and storage, so a page may talk to that one other place.
    const storage = new URL(process.env.SUPABASE_URL!).origin;
    const nonces = new Set<string>();
    for (const path of ['/', '/login', '/en/signup', '/admin', '/nothing-here']) {
      const response = await request.get(path, { maxRedirects: 0 });
      const headers = response.headers();
      const policy = headers['content-security-policy'] ?? '';
      expect(policy, path).toContain("default-src 'self'");
      expect(policy, path).toContain("frame-ancestors 'none'");
      expect(policy.split(';').map((directive) => directive.trim()), path).toContain(`connect-src 'self' ${storage}`);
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

  test('the address of a file is neither stored nor passed on', async ({ request }) => {
    // Without a session: the answer leads to the sign-in page, under the headers every answer of this address has.
    const response = await request.get(`/api/files/${randomUUID()}`, { maxRedirects: 0 });
    expect(response.status()).toBe(303);
    expect(new URL(response.headers().location!, 'http://127.0.0.1').pathname).toBe('/login');
    expect(response.headers()['referrer-policy']).toBe('no-referrer');
    expect(response.headers()['cache-control']).toBe('no-store');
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
