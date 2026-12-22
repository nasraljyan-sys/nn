import { alertOf, ar, attemptSignIn, en, expect, makeBrandOwner, makeClipper, PASSWORD, signIn, stackPool, test, watchConsole } from './fixtures';

test.describe('sign-in and route protection', () => {
  test('a wrong password and an unknown address get the same answer, and the email stays typed', async ({ page }) => {
    const owner = await makeBrandOwner();
    await attemptSignIn(page, owner.email, 'this is not my password');
    await expect(alertOf(page)).toHaveText(ar.errors.INVALID_CREDENTIALS);
    await expect(page.locator('input[name="email"]')).toHaveValue(owner.email);
    await expect(page.locator('input[name="password"]')).toHaveValue('');

    await attemptSignIn(page, 'nobody-here@example.test', 'this is not my password');
    await expect(alertOf(page)).toHaveText(ar.errors.INVALID_CREDENTIALS);
  });

  test('five wrong attempts lock the address for a while — even the right password is then refused', async ({ page }) => {
    const owner = await makeBrandOwner();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await attemptSignIn(page, owner.email, `wrong password ${attempt}`);
      await expect(alertOf(page)).toHaveText(ar.errors.INVALID_CREDENTIALS);
    }
    await attemptSignIn(page, owner.email, PASSWORD);
    await expect(alertOf(page)).toContainText(ar.errors.RATE_LIMITED.split('{minutes}')[0]!.trim());
    await page.goto('/brand');
    await expect(page).toHaveURL(/\/login\?next=%2Fbrand$/);
  });

  test('a private page sends a signed-out visitor to sign in, then back where they were going', async ({ page }) => {
    const owner = await makeBrandOwner();
    await page.goto('/brand/team');
    await expect(page).toHaveURL(/\/login\?next=%2Fbrand%2Fteam$/);
    await page.locator('input[name="email"]').fill(owner.email);
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.getByRole('button', { name: ar.auth.login.submit }).click();
    await expect(page).toHaveURL(/\/brand\/team$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.team.brandTitle);
  });

  for (const target of ['https://example.com/phish', '//example.com/phish', '/\\example.com', 'javascript:alert(1)']) {
    test(`sign-in never forwards to another site (next=${target})`, async ({ page }) => {
      const owner = await makeBrandOwner();
      await page.goto(`/login?next=${encodeURIComponent(target)}`);
      await page.locator('input[name="email"]').fill(owner.email);
      await page.locator('input[name="password"]').fill(PASSWORD);
      await page.getByRole('button', { name: ar.auth.login.submit }).click();
      await expect(page).toHaveURL(/127\.0\.0\.1:3000\/brand$/);
    });
  }

  test('each dashboard answers "not found" to people of another kind, in both languages', async ({ page }) => {
    const owner = await makeBrandOwner();
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/brand$/);
    for (const other of ['/admin', '/admin/team', '/clipper', '/en/admin', '/en/clipper']) {
      const response = await page.goto(other);
      expect(response?.status(), other).toBe(404);
    }
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.notFound.title);

    const context = await page.context().browser()!.newContext();
    const clipperPage = await context.newPage();
    const clipper = await makeClipper();
    await signIn(clipperPage, clipper.email);
    await expect(clipperPage).toHaveURL(/\/clipper$/);
    await expect(clipperPage.getByText(ar.panel.clipper.status.approved)).toBeVisible();
    for (const other of ['/admin', '/brand', '/brand/team']) {
      const response = await clipperPage.goto(other);
      expect(response?.status(), other).toBe(404);
    }
    await context.close();
  });

  test('signing out closes the session; the session cookie is not readable by scripts', async ({ page, context }) => {
    const problems = watchConsole(page);
    const owner = await makeBrandOwner();
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/brand$/);

    const cookies = (await context.cookies()).filter((cookie) => cookie.name.startsWith('sb-'));
    expect(cookies.length).toBeGreaterThan(0);
    for (const cookie of cookies) {
      expect(cookie.httpOnly, cookie.name).toBe(true);
      expect(cookie.sameSite, cookie.name).toBe('Lax');
    }
    expect(await page.evaluate(() => document.cookie)).not.toContain('sb-');
    // The browser holds no key and never talks to the database host.
    expect(await page.evaluate(() => JSON.stringify(Object.keys(localStorage)))).toBe('[]');

    await page.getByRole('button', { name: ar.panel.signOut }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect((await context.cookies()).filter((cookie) => cookie.name.startsWith('sb-') && cookie.value !== '')).toEqual([]);
    await page.goto('/brand');
    await expect(page).toHaveURL(/\/login\?next=%2Fbrand$/);
    expect(problems).toEqual([]);
  });

  test('a session left idle too long is ended, with an explanation', async ({ page, context }) => {
    const owner = await makeBrandOwner();
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/brand$/);
    await stackPool().query(`update public.session_activity set last_seen_at = now() - interval '31 days' where user_id = $1`, [owner.id]);

    await page.goto('/brand');
    await expect(page).toHaveURL(/\/login\?reason=expired$/);
    await expect(page.locator('main').getByRole('status')).toHaveText(ar.auth.login.expired);
    expect((await context.cookies()).filter((cookie) => cookie.name.startsWith('sb-') && cookie.value !== '')).toEqual([]);

    // The address that ends idle sessions cannot be used to sign out an active one.
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/brand$/);
    await page.goto('/api/session/expired');
    await page.goto('/brand');
    await expect(page).toHaveURL(/\/brand$/);
  });

  test('a suspended account is told so and reaches nothing', async ({ page }) => {
    const owner = await makeBrandOwner();
    await stackPool().query(`update public.profiles set status = 'suspended' where id = $1`, [owner.id]);
    await signIn(page, owner.email);
    await expect(page).toHaveURL(/\/account\/suspended$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.suspended.title);
    await page.goto('/brand');
    await expect(page).toHaveURL(/\/account\/suspended$/);
  });

  test('someone already signed in is taken from the sign-in page to their dashboard', async ({ page }) => {
    const clipper = await makeClipper('applied');
    await signIn(page, clipper.email, PASSWORD, '/en');
    await expect(page).toHaveURL(/\/en\/clipper$/);
    await page.goto('/en/login');
    await expect(page).toHaveURL(/\/en\/clipper$/);
  });
});
