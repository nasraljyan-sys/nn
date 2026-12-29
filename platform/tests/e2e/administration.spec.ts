// The agency runs itself: its limits, its log, and a clipper's file (BUSINESS-RULES §1, §8, §11).
// What a setting changes and who may call what is proved in supabase/tests/administration.test.ts.
import { agencyMember, agencyOwner, ar, expect, makeClipper, setSetting, signIn, stackPool, stateChip, test, visitor } from './fixtures';

test.describe('the agency’s administration', () => {
  test('the owner changes a limit: out of range is refused, and the log says who and from what', async ({ page }) => {
    const before = await setSetting('social_accounts_max', 10);
    try {
      const { email } = await agencyOwner(page);
      await page.goto('/admin/settings');
      // The row says the value and opens onto its form.
      await page.locator('summary').filter({ hasText: ar.adminSettings.items.social_accounts_max.label }).click();
      const field = page.getByLabel(ar.adminSettings.items.social_accounts_max.label, { exact: true });
      const form = page.locator('form').filter({ has: field });
      const save = form.getByRole('button');
      await expect(field).toHaveValue('10');
      await field.fill('5000');
      await save.click();
      await expect(form.getByText(ar.fieldErrors.value)).toBeVisible();
      await expect(field).toHaveValue('5000');

      await field.fill('12');
      await save.click();
      await expect(form.getByText(ar.adminSettings.form.saved)).toBeVisible();
      await page.reload();
      await expect(field).toHaveValue('12');

      await page.goto('/admin/audit');
      await page.getByLabel(ar.adminAudit.filter.group, { exact: true }).selectOption('setting');
      await page.getByRole('button', { name: ar.adminAudit.filter.apply }).click();
      await expect(page).toHaveURL(/group=setting/);
      const entry = page.locator('main ol > li').first();
      await expect(entry.getByRole('heading')).toHaveText(ar.adminAudit.actions.setting_updated);
      await entry.locator('summary').click();
      await expect(entry).toContainText('social_accounts_max');
      await expect(entry).toContainText('12');
      const { rows } = await stackPool().query(
        `select a.before ->> 'value' as was from public.audit_log a join auth.users u on u.id = a.actor_id
          where a.action = 'setting.updated' and u.email = $1`,
        [email],
      );
      expect(rows).toEqual([{ was: '10' }]);
    } finally {
      await setSetting('social_accounts_max', before);
    }
  });

  test('a campaign manager bans from the clipper’s file, the clipper is told, and only the owner lifts it', async ({ page, browser }) => {
    test.setTimeout(150_000);
    const clipper = await makeClipper('approved');
    await agencyMember(page, ['campaign_manager']);
    await page.goto('/admin/clippers');
    await page.getByRole('link', { name: ar.adminClippers.clippers.open.replace('{person}', 'ريان الكليبر') }).first().click();
    await expect(page).toHaveURL(/\/admin\/clippers\/[0-9a-f-]{36}$/);
    await page.goto(`/admin/clippers/${clipper.id}`);
    const words = ar.adminClipper.standing;
    await page.getByRole('button', { name: words.ban, exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('textbox').fill('مشاهدات مشتراة في أكثر من مقطع');
    await dialog.getByRole('button', { name: words.banYes }).click();
    await expect(stateChip(page, ar.campaigns.clipperStatus.banned)).toBeVisible();
    await expect(page.getByRole('button', { name: words.unban })).toHaveCount(0);
    for (const path of ['/admin/settings', '/admin/audit']) expect((await page.goto(path))?.status(), path).toBe(404);

    const { page: theirs } = await visitor(browser);
    await signIn(theirs, clipper.email);
    await expect(theirs.getByText(ar.panel.clipper.status.banned).first()).toBeVisible();
    await theirs.context().close();

    const { page: owner } = await visitor(browser);
    await agencyOwner(owner);
    await owner.goto(`/admin/clippers/${clipper.id}`);
    await owner.getByRole('button', { name: words.unban, exact: true }).click();
    const lifting = owner.getByRole('dialog');
    await lifting.getByRole('button', { name: words.unbanYes }).click();
    await expect(lifting.getByText(ar.fieldErrors.reason)).toBeVisible();
    await lifting.getByRole('textbox').fill('تبيّن أن البلاغ يخص حساباً آخر');
    await lifting.getByRole('button', { name: words.unbanYes }).click();
    await expect(stateChip(owner, ar.campaigns.clipperStatus.suspended)).toBeVisible();
    await owner.context().close();
  });
});
