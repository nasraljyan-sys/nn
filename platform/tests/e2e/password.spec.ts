import { alertOf, ar, attemptSignIn, expect, followEmailLink, latestEmail, makeBrandOwner, PASSWORD, signIn, test } from './fixtures';

test.describe('password reset', () => {
  test('the owner of the address chooses a new password; the old one stops working', async ({ page }) => {
    const owner = await makeBrandOwner();
    const newPassword = 'a brand new long password';
    const started = Date.now();

    await page.goto('/login');
    await page.getByRole('link', { name: ar.auth.login.forgot }).click();
    // Wait for the new page: the sign-in page has an email field of its own.
    await expect(page).toHaveURL(/\/forgot-password$/);
    await page.locator('input[name="email"]').fill(owner.email);
    await page.getByRole('button', { name: ar.auth.forgot.submit }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.checkEmail.resetTitle);

    await followEmailLink(page, owner.email, started);
    await expect(page).toHaveURL(/\/reset-password$/);

    await page.locator('input[name="password"]').fill('short');
    await page.getByRole('button', { name: ar.auth.reset.submit }).click();
    await expect(page.getByText(ar.fieldErrors.password)).toBeVisible();

    await page.locator('input[name="password"]').fill(newPassword);
    await page.getByRole('button', { name: ar.auth.reset.submit }).click();
    await expect(page).toHaveURL(/\/brand$/);

    await page.getByRole('button', { name: ar.panel.signOut }).click();
    await attemptSignIn(page, owner.email, PASSWORD);
    await expect(alertOf(page)).toHaveText(ar.errors.INVALID_CREDENTIALS);
    await signIn(page, owner.email, newPassword);
    await expect(page).toHaveURL(/\/brand$/);
  });

  test('an unknown address gets the same screen and no email', async ({ page }) => {
    const email = `nobody-${Date.now()}@example.test`;
    await page.goto('/forgot-password');
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole('button', { name: ar.auth.forgot.submit }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.checkEmail.resetTitle);
    await expect(latestEmail(email, 0)).rejects.toThrow(/no email arrived/);
  });

  test('the reset page is closed to someone who did not come through the emailed link', async ({ page }) => {
    await page.goto('/reset-password');
    await expect(page).toHaveURL(/\/login\?next=%2Freset-password$/);
  });

  test('asking again and again for the same address is limited', async ({ page }) => {
    const owner = await makeBrandOwner();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await page.goto('/forgot-password');
      await page.locator('input[name="email"]').fill(owner.email);
      await page.getByRole('button', { name: ar.auth.forgot.submit }).click();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.checkEmail.resetTitle);
    }
    await page.goto('/forgot-password');
    await page.locator('input[name="email"]').fill(owner.email);
    await page.getByRole('button', { name: ar.auth.forgot.submit }).click();
    await expect(alertOf(page)).toContainText(ar.errors.RATE_LIMITED.split('{minutes}')[0]!.trim());
  });
});
