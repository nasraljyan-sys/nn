// The public site's forms and what follows from them: a visitor's request reaches the
// team, a clipper's application reaches the database, and every unfinished section says so.
import type { Page } from '@playwright/test';
import { agencyMember, agencyOwner, alertOf, ar, en, expect, makeBrandOwner, makeClipper, setSetting, signIn, stackPool, test, uniqueEmail } from './fixtures';

const inquiriesOf = async (email: string) =>
  (await stackPool().query('select kind, full_name, org_name, phone, details, locale, status, note from public.inquiries where email = $1', [email])).rows;

async function fillCampaignRequest(page: Page, email: string): Promise<void> {
  await page.locator('input[name="full_name"]').fill('سارة العتيبي');
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="org_name"]').fill('قهوة سديم');
  await page.locator('textarea[name="goal"]').fill('تعريف بالمتجر الإلكتروني الجديد');
  await page.locator('input[name="platforms"][value="tiktok"]').check();
  await page.locator('select[name="budget_range"]').selectOption('5k_20k');
  await page.locator('input[name="consent"]').check();
}

test.describe('the public site', () => {
  test('a visitor requests a campaign: mistakes are shown beside their fields, then the request is stored once', async ({ page }) => {
    const email = uniqueEmail('visitor');
    await page.goto('/');
    await page.locator('main').getByRole('link', { name: ar.site.nav.requestCampaign }).first().click();
    await expect(page).toHaveURL(/\/join\/advertiser$/);

    // Sent incomplete: what was typed stays, and each mistake is named beside its field.
    await page.locator('input[name="full_name"]').fill('سارة العتيبي');
    await page.locator('input[name="content_url"]').fill('example');
    await page.getByRole('button', { name: ar.site.joinBrand.submit }).click();
    await expect(page.getByText(ar.fieldErrors.goal)).toBeVisible();
    await expect(page.getByText(ar.fieldErrors.consent)).toBeVisible();
    await expect(page.getByText(ar.fieldErrors.content_url)).toBeVisible();
    await expect(page.locator('input[name="full_name"]')).toHaveValue('سارة العتيبي');
    await expect(page.locator('textarea[name="goal"]')).toHaveAttribute('aria-invalid', 'true');
    expect(await inquiriesOf(email)).toHaveLength(0);

    await page.locator('input[name="content_url"]').fill('');
    await fillCampaignRequest(page, email);
    await page.getByRole('button', { name: ar.site.joinBrand.submit }).click();
    const done = page.getByRole('heading', { name: ar.site.joinBrand.doneTitle });
    await expect(done).toBeVisible();
    await expect(page.locator('form')).toHaveCount(0);

    const stored = await inquiriesOf(email);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      kind: 'campaign',
      full_name: 'سارة العتيبي',
      org_name: 'قهوة سديم',
      locale: 'ar',
      status: 'new',
      details: { goal: 'تعريف بالمتجر الإلكتروني الجديد', platforms: ['tiktok'], budget_range: '5k_20k' },
    });
  });

  test('a message sent from the English contact page is stored with its language', async ({ page }) => {
    const email = uniqueEmail('contact');
    await page.goto('/en/contact');
    await page.locator('input[name="full_name"]').fill('Sara Alotaibi');
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="phone"]').fill('+966 5 0000 0000');
    await page.locator('textarea[name="message"]').fill('When can we start?');
    await page.locator('input[name="consent"]').check();
    await page.getByRole('button', { name: en.site.contact.submit }).click();
    await expect(page.getByRole('heading', { name: en.site.contact.doneTitle })).toBeVisible();
    expect(await inquiriesOf(email)).toMatchObject([{ kind: 'contact', locale: 'en', phone: '+966 5 0000 0000', details: { message: 'When can we start?' } }]);
  });

  test('a request that fills the hidden field is dropped, and too many requests are held back', async ({ page }) => {
    const robot = uniqueEmail('robot');
    await page.goto('/join/advertiser');
    await fillCampaignRequest(page, robot);
    await page.locator('input[name="website"]').evaluate((input: HTMLInputElement) => {
      input.value = 'https://spam.example';
    });
    await page.getByRole('button', { name: ar.site.joinBrand.submit }).click();
    await expect(page.getByRole('heading', { name: ar.site.joinBrand.doneTitle })).toBeVisible(); // answered like a success
    expect(await inquiriesOf(robot)).toHaveLength(0);

    const limits = (await setSetting('rate_limits', {})) as Record<string, unknown>;
    await setSetting('rate_limits', { ...limits, inquiry: { max: 1, window_minutes: 60 } });
    try {
      const first = uniqueEmail('first');
      const second = uniqueEmail('second');
      for (const [email, allowed] of [[first, true], [second, false]] as const) {
        await page.goto('/join/advertiser');
        await fillCampaignRequest(page, email);
        await page.getByRole('button', { name: ar.site.joinBrand.submit }).click();
        if (allowed) await expect(page.getByRole('heading', { name: ar.site.joinBrand.doneTitle })).toBeVisible();
        else await expect(alertOf(page)).toContainText(ar.errors.RATE_LIMITED.split('{')[0]!.trim());
      }
      expect(await inquiriesOf(first)).toHaveLength(1);
      expect(await inquiriesOf(second)).toHaveLength(0);
      // What was typed is still there for another try.
      await expect(page.locator('input[name="org_name"]')).toHaveValue('قهوة سديم');
    } finally {
      await setSetting('rate_limits', limits);
    }
  });

  test('the team follows a request up: start, close with a note, reopen — and only the right roles see it', async ({ page, browser }) => {
    test.setTimeout(180_000);
    const email = uniqueEmail('lead');
    await stackPool().query(
      `select public.cmd_submit_inquiry('campaign', 'خالد الزهراني', $1, null, 'بودكاست مجلس', '{"goal":"زيادة مشاهدات الحلقات"}'::jsonb, 'ar')`,
      [email],
    );

    await agencyOwner(page);
    await expect(page.getByText(ar.panel.admin.home.stageRequests)).toBeVisible();
    await page.getByRole('link', { name: ar.panel.admin.home.openRequests }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.requests.title);

    const row = page.getByRole('row').filter({ hasText: email });
    await expect(row.getByText('زيادة مشاهدات الحلقات')).toBeVisible();
    await expect(row.getByText(ar.status.new, { exact: true })).toBeVisible();

    await row.getByRole('button', { name: ar.requests.start }).click();
    await expect(row.getByText(ar.status.in_progress, { exact: true })).toBeVisible();

    await row.getByRole('button', { name: ar.requests.closeIt }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.locator('textarea[name="note"]').fill('تم الاتصال، والعميل ينتظر العرض');
    await dialog.getByRole('button', { name: ar.requests.closeIt }).click();
    await expect(row.getByText(ar.status.closed, { exact: true })).toBeVisible();
    await expect(row.getByText('تم الاتصال، والعميل ينتظر العرض')).toBeVisible();
    expect(await inquiriesOf(email)).toMatchObject([{ status: 'closed', note: 'تم الاتصال، والعميل ينتظر العرض' }]);

    await row.getByRole('button', { name: ar.requests.reopen }).click();
    await expect(row.getByText(ar.status.new, { exact: true })).toBeVisible();
    const audit = await stackPool().query(`select count(*)::int as n from public.audit_log where action = 'inquiry.updated' and entity_id = (select id from public.inquiries where email = $1)`, [email]);
    expect(audit.rows[0].n).toBe(3);

    // A reviewer has no business with requests: no menu entry, and the address answers "not found".
    const other = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.18.201.7' } });
    const reviewer = await other.newPage();
    await agencyMember(reviewer, ['reviewer']);
    await expect(reviewer.getByRole('link', { name: ar.panel.admin.sections.requests.nav })).toHaveCount(0);
    expect((await reviewer.goto('/admin/requests'))?.status()).toBe(404);
    expect((await reviewer.goto('/admin/settings'))?.status()).toBe(404);
    expect((await reviewer.goto('/admin/review'))?.status()).toBe(200);
    await other.close();
  });

  test('a clipper completes the application, corrects it, and nobody else can open it', async ({ page, browser }) => {
    const clipper = await makeClipper('applied');
    await signIn(page, clipper.email);
    await expect(page.getByText(ar.panel.clipper.home.needApplication)).toBeVisible();
    await page.getByRole('link', { name: ar.panel.clipper.home.completeApplication }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.application.title);

    // Sent without accounts, samples or declarations.
    await page.getByRole('button', { name: ar.application.submit }).click();
    for (const field of ['accounts', 'sample_links', 'age', 'terms'] as const) await expect(page.getByText(ar.fieldErrors[field])).toBeVisible();
    const before = await stackPool().query('select count(*)::int as n from public.clipper_applications where user_id = $1', [clipper.id]);
    expect(before.rows[0].n).toBe(0);

    await page.locator('input[name="city"]').fill('جدة');
    await page.locator('select[name="platform_1"]').selectOption('tiktok');
    await page.locator('input[name="handle_1"]').fill('@rayan.clips');
    await page.locator('input[name="sample_1"]').fill('https://www.tiktok.com/@rayan.clips/video/1');
    await page.locator('input[name="age"]').check();
    await page.locator('input[name="terms"]').check();
    await page.getByRole('button', { name: ar.application.submit }).click();
    await expect(page.getByText(ar.application.saved)).toBeVisible();
    await expect(page.getByText(ar.application.stagePending)).toBeVisible();

    // Sending again corrects the same application instead of adding one.
    await page.reload();
    await expect(page.locator('input[name="handle_1"]')).toHaveValue('rayan.clips');
    await page.locator('select[name="platform_2"]').selectOption('instagram');
    await page.locator('input[name="handle_2"]').fill('rayan.reels');
    await page.locator('input[name="age"]').check();
    await page.locator('input[name="terms"]').check();
    await page.getByRole('button', { name: ar.application.update }).click();
    await expect(page.getByText(ar.application.saved)).toBeVisible();

    const stored = await stackPool().query('select status, sample_links, answers from public.clipper_applications where user_id = $1', [clipper.id]);
    expect(stored.rows).toHaveLength(1);
    expect(stored.rows[0].status).toBe('pending');
    expect(stored.rows[0].sample_links).toEqual(['https://www.tiktok.com/@rayan.clips/video/1']);
    expect(stored.rows[0].answers.accounts).toEqual([
      { platform: 'tiktok', handle: 'rayan.clips' },
      { platform: 'instagram', handle: 'rayan.reels' },
    ]);
    expect(stored.rows[0].answers.age_confirmed_at).toBeTruthy();
    const profile = await stackPool().query('select city, status from public.clipper_profiles where user_id = $1', [clipper.id]);
    expect(profile.rows[0]).toEqual({ city: 'جدة', status: 'applied' }); // sending the application approves nothing

    await page.goto('/clipper');
    await expect(page.getByRole('link', { name: ar.panel.clipper.home.editApplication })).toBeVisible();

    // A brand's owner has no clipper dashboard at all.
    const other = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.18.201.8' } });
    const brandPage = await other.newPage();
    const owner = await makeBrandOwner();
    await signIn(brandPage, owner.email);
    expect((await brandPage.goto('/clipper/application'))?.status()).toBe(404);
    await other.close();
  });

  test('the join page sends each visitor to the right next step', async ({ page, browser }) => {
    await page.goto('/join/clipper');
    await expect(page.locator('main').getByRole('link', { name: ar.site.joinClipper.start })).toHaveAttribute('href', '/signup/clipper');

    const previous = await setSetting('clipper_signup', 'invite');
    try {
      await page.goto('/join/clipper');
      await expect(page.getByText(ar.site.joinClipper.closed)).toBeVisible();
      await expect(page.getByRole('link', { name: ar.site.joinClipper.start })).toHaveCount(0);
    } finally {
      await setSetting('clipper_signup', previous);
    }

    const other = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': '198.18.201.9' } });
    const clipperPage = await other.newPage();
    const clipper = await makeClipper('applied');
    await signIn(clipperPage, clipper.email);
    await clipperPage.goto('/join/clipper');
    await expect(clipperPage.locator('main').getByRole('link', { name: ar.site.joinClipper.continue })).toHaveAttribute('href', '/clipper/application');
    // The site's header now leads to the dashboard instead of the sign-in page.
    await expect(clipperPage.getByRole('link', { name: ar.site.nav.dashboard })).toBeVisible();
    await other.close();
  });

  test('a section that is not built yet says so, and an unknown one is not found', async ({ page }) => {
    const owner = await makeBrandOwner();
    await signIn(page, owner.email);
    await page.getByRole('link', { name: ar.panel.brand.sections.campaigns.nav }).click();
    await expect(page).toHaveURL(/\/brand\/campaigns$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.panel.brand.sections.campaigns.nav);
    await expect(page.getByText(ar.panel.planned.chip)).toBeVisible();
    await expect(page.getByText(ar.panel.brand.sections.campaigns.what)).toBeVisible();
    await expect(page.getByRole('link', { name: ar.panel.brand.sections.campaigns.nav })).toHaveAttribute('aria-current', 'page');

    expect((await page.goto('/brand/nothing-here'))?.status()).toBe(404);
    expect((await page.goto('/admin/campaigns'))?.status()).toBe(404);
    expect((await page.goto('/clipper/earnings'))?.status()).toBe(404);
  });

  test('below the desktop width the dashboard menu opens and closes from one button', async ({ page }) => {
    const owner = await makeBrandOwner();
    await page.setViewportSize({ width: 390, height: 800 });
    await signIn(page, owner.email);
    const team = page.getByRole('link', { name: ar.panel.brand.sections.team.nav });
    await expect(team).toBeHidden();
    const toggle = page.getByRole('button', { name: ar.panel.menuOpen });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(team).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(team).toBeHidden();
    await page.getByRole('button', { name: ar.panel.menuOpen }).click();
    await team.click();
    await expect(page).toHaveURL(/\/brand\/team$/);
    await expect(page.getByRole('link', { name: ar.panel.brand.sections.team.nav })).toBeHidden(); // closes after moving
  });
});
