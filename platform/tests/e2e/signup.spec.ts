import { alertOf, ar, en, expect, followEmailLink, latestEmail, PASSWORD, setSetting, stackPool, test, uniqueEmail, watchConsole } from './fixtures';

test.describe('sign-up', () => {
  test('a brand signs up in Arabic, confirms the email and lands in its dashboard as owner', async ({ page }) => {
    const problems = watchConsole(page);
    const email = uniqueEmail('new-brand');
    const started = Date.now();

    await page.goto('/signup');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.getByRole('link', { name: ar.auth.signup.brandTitle }).click();
    await page.locator('input[name="full_name"]').fill('سارة العتيبي');
    await page.locator('input[name="org_name"]').fill('قهوة سديم');
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.getByRole('button', { name: ar.auth.signupBrand.submit }).click();

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.checkEmail.signupTitle);
    // Nothing is open before the email is confirmed.
    await page.goto('/brand');
    await expect(page).toHaveURL(/\/login\?next=%2Fbrand$/);

    const mail = await latestEmail(email, started);
    expect(mail.subject).toContain('Clip Mode');
    await followEmailLink(page, email, started);

    await expect(page).toHaveURL(/\/brand$/);
    await expect(page.getByRole('heading', { name: ar.panel.greeting.replace('{name}', 'سارة العتيبي') })).toBeVisible();
    await expect(page.getByText(ar.roles.brand_owner)).toBeVisible();

    await page.getByRole('link', { name: ar.panel.brand.sections.team.nav }).click();
    await expect(page.getByText(email)).toBeVisible();
    await expect(page.getByText(`· ${ar.team.you}`)).toBeVisible();

    const { rows } = await stackPool().query(
      `select o.name_ar, m.roles::text from public.memberships m join public.organizations o on o.id = m.org_id
        join auth.users u on u.id = m.user_id where u.email = $1`,
      [email],
    );
    expect(rows).toEqual([{ name_ar: 'قهوة سديم', roles: '{brand_owner}' }]);

    // The confirmation link works once.
    await page.getByRole('button', { name: ar.panel.signOut }).click();
    await expect(page).toHaveURL(/\/login$/);
    const link = mail.links.find((href) => href.includes('/auth/confirm'))!;
    await page.goto(link);
    await page.locator('main form button[type="submit"]').click();
    await expect(alertOf(page)).toHaveText(ar.errors.LINK_INVALID);
    expect(problems).toEqual([]);
  });

  test('a clipper signs up in English, is asked to complete the application, and has no other dashboard', async ({ page }) => {
    const email = uniqueEmail('new-clipper');
    const started = Date.now();
    await page.goto('/en/signup/clipper');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await page.locator('input[name="full_name"]').fill('Rayan Q');
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.getByRole('button', { name: en.auth.signupClipper.submit }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.auth.checkEmail.signupTitle);

    await followEmailLink(page, email, started);
    await expect(page).toHaveURL(/\/en\/clipper$/);
    await expect(page.getByText(en.panel.clipper.home.needApplication)).toBeVisible();
    await expect(page.getByRole('link', { name: en.panel.clipper.home.completeApplication })).toHaveAttribute('href', '/en/clipper/application');

    for (const other of ['/en/brand', '/en/admin', '/en/admin/team', '/en/brand/team']) {
      const response = await page.goto(other);
      expect(response?.status(), other).toBe(404);
    }
  });

  test('an error keeps what was typed, sits under its field, and says how to fix it', async ({ page }) => {
    await page.goto('/signup/brand');
    await page.locator('input[name="full_name"]').fill('سارة');
    await page.locator('input[name="org_name"]').fill('قهوة سديم');
    await page.locator('input[name="email"]').fill('not-an-email');
    await page.locator('input[name="password"]').fill('short');
    await page.getByRole('button', { name: ar.auth.signupBrand.submit }).click();

    const emailField = page.locator('input[name="email"]');
    await expect(emailField).toHaveAttribute('aria-invalid', 'true');
    const describedBy = (await emailField.getAttribute('aria-describedby'))!.split(' ')[0]!;
    await expect(page.locator(`#${describedBy}`)).toHaveText(ar.fieldErrors.email);
    await expect(page.getByText(ar.fieldErrors.password)).toBeVisible();
    await expect(page.locator('input[name="full_name"]')).toHaveValue('سارة');
    await expect(page.locator('input[name="org_name"]')).toHaveValue('قهوة سديم');
    await expect(emailField).toHaveValue('not-an-email');
    await expect(page.locator('input[name="password"]')).toHaveValue(''); // a password is never sent back
  });

  test('signing up with an address that already has an account reveals nothing and sends nothing', async ({ page }) => {
    const email = uniqueEmail('twice');
    const first = Date.now();
    for (const round of [1, 2]) {
      await page.goto('/signup/brand');
      await page.locator('input[name="full_name"]').fill('سارة');
      await page.locator('input[name="org_name"]').fill('قهوة سديم');
      await page.locator('input[name="email"]').fill(email);
      await page.locator('input[name="password"]').fill(PASSWORD);
      await page.getByRole('button', { name: ar.auth.signupBrand.submit }).click();
      await expect(page.getByRole('heading', { level: 1 }), `round ${round}`).toHaveText(ar.auth.checkEmail.signupTitle);
      if (round === 1) await followEmailLink(page, email, first);
      if (round === 1) await page.getByRole('button', { name: ar.panel.signOut }).click();
    }
    const { rows } = await stackPool().query('select count(*)::int as n from auth.users where email = $1', [email]);
    expect(rows[0].n).toBe(1);
  });

  test('clipper sign-up closes when the setting says invitation only', async ({ page }) => {
    const previous = await setSetting('clipper_signup', 'invite');
    try {
      await page.goto('/signup/clipper');
      await expect(page.getByText(ar.auth.signupClipper.closed)).toBeVisible();
      await expect(page.locator('input[name="email"]')).toHaveCount(0);
    } finally {
      await setSetting('clipper_signup', previous ?? 'application');
    }
    await page.goto('/signup/clipper');
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });

  test('the eleventh sign-up from one address within the hour is refused', async ({ page }) => {
    const submit = async () => {
      await page.goto('/signup/clipper');
      await page.locator('input[name="full_name"]').fill('ريان');
      await page.locator('input[name="email"]').fill(uniqueEmail('flood'));
      await page.locator('input[name="password"]').fill(PASSWORD);
      await page.getByRole('button', { name: ar.auth.signupClipper.submit }).click();
    };
    for (let i = 0; i < 10; i += 1) {
      await submit();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.checkEmail.signupTitle);
    }
    await submit();
    await expect(alertOf(page)).toContainText(ar.errors.RATE_LIMITED.split('{minutes}')[0]!.trim());
  });
});
