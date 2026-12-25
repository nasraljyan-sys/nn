import type { Page } from '@playwright/test';
import { alertOf, ar, expect, followEmailLink, freshCode, grantOwner, makeBrandOwner, PASSWORD, setUpAuthenticator, signIn, signOut, stackPool, test, uniqueEmail } from './fixtures';

/** Sends a code and waits for the server's answer (the field empties when it arrives). */
async function submitCode(page: Page, code: string): Promise<void> {
  const field = page.locator('input[name="code"]');
  await field.fill(code);
  const answered = page.waitForResponse((response) => response.request().method() === 'POST');
  await page.getByRole('button', { name: ar.auth.mfa.submit }).click();
  await answered;
}

test.describe('two-step verification', () => {
  test('a brand owner turns it on, is asked for a code at the next sign-in, and can turn it off', async ({ page }) => {
    const owner = await makeBrandOwner();
    await signIn(page, owner.email);
    await page.goto('/account');
    await expect(page.getByText(ar.account.mfaOff, { exact: true })).toBeVisible();
    await page.getByRole('link', { name: ar.account.mfaEnable }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.mfa.setupTitle);
    const secret = await setUpAuthenticator(page);
    await expect(page).toHaveURL(/\/brand$/);

    await signOut(page);
    // Asking for a private page while signed out leads to sign-in, and the address asked for is
    // carried on to the second step.
    await page.goto('/brand/team');
    await expect(page).toHaveURL(/\/login\?next=%2Fbrand%2Fteam$/);
    await page.locator('input[name="email"]').fill(owner.email);
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.locator('main form button[type="submit"]').click();
    await expect(page).toHaveURL(/\/mfa\?next=%2Fbrand%2Fteam$/);
    // The password alone opens no page.
    for (const path of ['/brand', '/brand/team', '/account']) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/mfa(\?next=.*)?$/);
    }
    await submitCode(page, '000000');
    await expect(alertOf(page)).toHaveText(ar.errors.INVALID_CODE);
    await submitCode(page, '12');
    await expect(alertOf(page)).toHaveText(ar.errors.INVALID_CODE);

    await page.locator('input[name="code"]').fill(await freshCode(secret));
    await page.getByRole('button', { name: ar.auth.mfa.submit }).click();
    await expect(page).toHaveURL(/\/brand$/);

    await page.goto('/account');
    await expect(page.getByText(ar.account.mfaOn, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: ar.account.mfaDisable }).click();
    await expect(page.getByText(ar.account.mfaDisableQuestion)).toBeVisible();
    await page.getByRole('button', { name: ar.account.mfaDisableYes }).click();
    await expect(page.getByText(ar.account.mfaOff, { exact: true })).toBeVisible();
    const { rows } = await stackPool().query('select count(*)::int as n from auth.mfa_factors where user_id = $1', [owner.id]);
    expect(rows[0].n).toBe(0);
  });

  test('guessing codes is limited to five attempts', async ({ page }) => {
    const owner = await makeBrandOwner();
    await signIn(page, owner.email);
    await page.goto('/mfa/setup');
    const secret = await setUpAuthenticator(page);
    await expect(page).toHaveURL(/\/brand$/);
    await signOut(page);
    await signIn(page, owner.email);
    // One attempt was used by the set-up itself; four wrong ones remain.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await submitCode(page, `00000${attempt}`);
      await expect(alertOf(page)).toHaveText(ar.errors.INVALID_CODE);
    }
    await submitCode(page, '000009');
    await expect(alertOf(page)).toContainText(ar.errors.RATE_LIMITED.split('{minutes}')[0]!.trim());
    // Even the right code has to wait now.
    await submitCode(page, await freshCode(secret));
    await expect(alertOf(page)).toContainText(ar.errors.RATE_LIMITED.split('{minutes}')[0]!.trim());
    const { rows } = await stackPool().query(
      `select count(*)::int as n from public.rate_limit_events where bucket = 'mfa_verify' and subject_hash = encode(extensions.digest($1, 'sha256'), 'hex')`,
      [owner.id],
    );
    expect(rows[0].n).toBe(5);
  });

  test('the first agency owner: granted from the console, chooses a password, must set up the second step', async ({ page }) => {
    const email = uniqueEmail('owner');
    const output = grantOwner(email);
    expect(output).toContain('Agency owner role granted');
    // Granting twice changes nothing.
    expect(grantOwner(email)).toContain('Agency owner role granted');

    const started = Date.now();
    await page.goto('/forgot-password');
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole('button', { name: ar.auth.forgot.submit }).click();
    await followEmailLink(page, email, started);
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.getByRole('button', { name: ar.auth.reset.submit }).click();

    // No way around the second step for agency staff.
    await expect(page).toHaveURL(/\/mfa\/setup$/);
    await expect(page.getByText(ar.auth.mfa.setupLeadStaff)).toBeVisible();
    for (const path of ['/admin', '/admin/team', '/account']) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/mfa\/setup$/);
    }
    await setUpAuthenticator(page);
    await expect(page).toHaveURL(/\/admin$/);
    // Beside the name in the side menu, and among the roles at the head of the page.
    await expect(page.locator('main').getByText(ar.roles.agency_owner)).toBeVisible();

    // Staff cannot switch it off.
    await page.goto('/account');
    await expect(page.getByText(ar.account.mfaLeadStaff)).toBeVisible();
    await expect(page.getByRole('button', { name: ar.account.mfaDisable })).toHaveCount(0);
  });
});
