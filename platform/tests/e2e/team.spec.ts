import type { Browser, Page } from '@playwright/test';
import { createAccount } from '../support/stack';
import { alertOf, ar, expect, followEmailLink, freshCode, grantOwner, makeBrandOwner, PASSWORD, setSetting, setUpAuthenticator, signIn, stackPool, test, uniqueEmail } from './fixtures';

/** Signs in a fresh agency owner and returns their authenticator secret. */
async function agencyOwner(page: Page): Promise<{ email: string; secret: string }> {
  const email = uniqueEmail('owner');
  grantOwner(email);
  const { rows } = await stackPool().query('select id from auth.users where email = $1', [email]);
  // Set the password directly: choosing it through the emailed link is covered in mfa.spec.
  await stackPool().query(`update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')) where id = $1`, [rows[0].id, PASSWORD]);
  await signIn(page, email);
  await expect(page).toHaveURL(/\/mfa\/setup$/);
  const secret = await setUpAuthenticator(page);
  await expect(page).toHaveURL(/\/admin$/);
  return { email, secret };
}

async function invite(page: Page, email: string, roles: string[], permissions: string[] = []): Promise<string> {
  await page.locator('form input[name="email"]').fill(email);
  for (const role of roles) await page.locator(`form input[name="roles"][value="${role}"]`).check();
  for (const permission of permissions) await page.locator(`form input[name="permissions"][value="${permission}"]`).check();
  await page.getByRole('button', { name: ar.team.inviteSubmit }).click();
  const link = page.locator('#invite-link');
  await expect(link).toBeVisible();
  return link.inputValue();
}

async function otherVisitor(browser: Browser, address: string): Promise<Page> {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': address } });
  return context.newPage();
}

/** The invited person creates their account from the invitation link and accepts. */
async function acceptAsNewPerson(page: Page, link: string, email: string, name: string): Promise<void> {
  const started = Date.now();
  await page.goto(link);
  await expect(page.locator('input[name="email_shown"]')).toHaveValue(email);
  await page.locator('input[name="full_name"]').fill(name);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole('button', { name: ar.auth.invite.createAccount }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.checkEmail.signupTitle);
  await followEmailLink(page, email, started);
  // Confirming the email brings them back to the invitation, name already filled in.
  await expect(page).toHaveURL(/\/invite\/[0-9a-f]{64}$/);
  await expect(page.locator('input[name="full_name"]')).toHaveValue(name);
  await page.locator('main form button[type="submit"]').click();
}

test.describe('teams and invitations', () => {
  test('the agency owner builds the team: invite, second step, change roles, remove', async ({ page, browser }) => {
    test.setTimeout(240_000);
    await agencyOwner(page);
    await page.getByRole('link', { name: ar.panel.team }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.team.agencyTitle);

    const reviewerEmail = uniqueEmail('reviewer');
    const link = await invite(page, reviewerEmail, ['reviewer']);
    expect(link).toMatch(/^http:\/\/127\.0\.0\.1:3000\/invite\/[0-9a-f]{64}$/);
    // Only a hash of the token is stored.
    const stored = await stackPool().query('select token_hash from public.invitations where email = $1', [reviewerEmail]);
    expect(link).not.toContain(stored.rows[0].token_hash);
    await page.reload();
    await expect(page.locator('#invite-link')).toHaveCount(0); // shown once
    await expect(page.getByText(reviewerEmail)).toBeVisible(); // listed as pending

    const reviewer = await otherVisitor(browser, '198.51.100.7');
    await acceptAsNewPerson(reviewer, link, reviewerEmail, 'هند المراجِعة');
    // Agency staff: nothing opens before the second step is set up.
    await expect(reviewer).toHaveURL(/\/mfa\/setup$/);
    await reviewer.goto('/admin');
    await expect(reviewer).toHaveURL(/\/mfa\/setup$/);
    await setUpAuthenticator(reviewer);
    await expect(reviewer).toHaveURL(/\/admin$/);
    await expect(reviewer.getByText(ar.roles.reviewer, { exact: true })).toBeVisible();

    // A reviewer sees the team and can change nothing.
    await reviewer.goto('/admin/team');
    await expect(reviewer.getByRole('listitem').filter({ hasText: reviewerEmail })).toContainText('هند المراجِعة');
    await expect(reviewer.getByRole('button', { name: ar.team.edit })).toHaveCount(0);
    await expect(reviewer.getByRole('button', { name: ar.team.inviteSubmit })).toHaveCount(0);

    // The invitation link is spent.
    const again = await otherVisitor(browser, '198.51.100.8');
    await again.goto(link);
    await expect(again.getByRole('heading', { level: 1 })).toHaveText(ar.auth.invite.invalidTitle);

    // The owner gives the reviewer a second role…
    await page.reload();
    const row = page.getByRole('listitem').filter({ hasText: reviewerEmail });
    await row.getByRole('button', { name: ar.team.editLabel.replace('{name}', 'هند المراجِعة') }).click();
    await row.locator('input[name="roles"][value="finance"]').check();
    await row.getByRole('button', { name: ar.team.save, exact: true }).click();
    await expect(row.getByRole('status').filter({ hasText: ar.team.saved })).toBeVisible();
    await reviewer.goto('/admin');
    await expect(reviewer.getByText(ar.roles.finance, { exact: true })).toBeVisible();

    // …and then removes them: the dashboard no longer exists for that person.
    await row.getByRole('button', { name: ar.team.remove }).click();
    await row.getByRole('button', { name: ar.team.removeYes.replace('{name}', 'هند المراجِعة') }).click();
    await expect(page.getByText(reviewerEmail)).toHaveCount(0);
    const gone = await reviewer.goto('/admin');
    expect(gone?.status()).toBe(404);

    const audit = await stackPool().query(
      `select action from public.audit_log where action like 'team.%' and at > now() - interval '5 minutes' order by at`,
    );
    expect(audit.rows.map((row) => row.action)).toEqual(
      expect.arrayContaining(['team.invited', 'team.invite_accepted', 'team.member_updated', 'team.member_removed']),
    );
  });

  test('a sensitive change asks the owner to prove who they are again', async ({ page }) => {
    test.setTimeout(180_000);
    const { secret } = await agencyOwner(page);
    await page.goto('/admin/team');
    const previous = await setSetting('reauth_window_minutes', 0); // every proof counts as too old
    try {
      await page.locator('form input[name="email"]').fill(uniqueEmail('late'));
      await page.locator('form input[name="roles"][value="community"]').check();
      await page.getByRole('button', { name: ar.team.inviteSubmit }).click();
      await expect(alertOf(page)).toHaveText(ar.errors.REAUTH_REQUIRED);
    } finally {
      await setSetting('reauth_window_minutes', previous ?? 15);
    }
    await page.getByRole('link', { name: ar.team.reauthLink }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.mfa.againTitle);
    await page.locator('input[name="code"]').fill(await freshCode(secret));
    await page.getByRole('button', { name: ar.auth.mfa.submit }).click();
    await expect(page).toHaveURL(/\/admin\/team$/);
    await invite(page, uniqueEmail('after-proof'), ['community']);
  });

  test('a brand owner invites a member with chosen permissions; the wrong account cannot take the invitation', async ({ page, browser }) => {
    const owner = await makeBrandOwner('قهوة سديم');
    const stranger = await makeBrandOwner('علامة أخرى');
    await signIn(page, owner.email);
    await page.goto('/brand/team');

    const memberEmail = uniqueEmail('member');
    const link = await invite(page, memberEmail, ['brand_member'], ['review_clips']);

    // Someone else signed in opens the link: told which account is expected, nothing more.
    const wrong = await otherVisitor(browser, '198.51.100.20');
    await signIn(wrong, stranger.email);
    await wrong.goto(link);
    await expect(wrong.getByRole('status')).toContainText(memberEmail);
    await expect(wrong.locator('main form button[type="submit"]')).toHaveText(ar.auth.common.signOut);

    const member = await otherVisitor(browser, '198.51.100.21');
    await acceptAsNewPerson(member, link, memberEmail, 'فهد العضو');
    await expect(member).toHaveURL(/\/brand$/);
    await member.goto('/brand/team');
    await expect(member.getByText(ar.permissions.review_clips.label)).toBeVisible();
    await expect(member.getByRole('button', { name: ar.team.inviteSubmit })).toHaveCount(0);
    await expect(member.getByRole('button', { name: ar.team.edit })).toHaveCount(0);

    // The owner cannot leave the brand without an owner.
    await page.reload();
    const own = page.getByRole('listitem').filter({ hasText: owner.email });
    await own.getByRole('button', { name: ar.team.editLabel.replace('{name}', owner.name) }).click();
    await own.getByRole('button', { name: ar.team.remove }).click();
    await own.getByRole('button', { name: ar.team.removeYes.replace('{name}', owner.name) }).click();
    await expect(alertOf(page)).toHaveText(ar.errors.LAST_OWNER);
  });

  test('a withdrawn invitation stops working; inviting a current member is refused', async ({ page, browser }) => {
    const owner = await makeBrandOwner();
    await signIn(page, owner.email);
    await page.goto('/brand/team');
    const email = uniqueEmail('withdrawn');
    const link = await invite(page, email, ['brand_member']);
    await page.reload();
    await page.getByRole('button', { name: ar.team.revoke }).click();
    await expect(page.getByText(ar.team.pendingEmpty)).toBeVisible();

    const visitor = await otherVisitor(browser, '198.51.100.30');
    await visitor.goto(link);
    await expect(visitor.getByRole('heading', { level: 1 })).toHaveText(ar.auth.invite.invalidTitle);

    await page.locator('form input[name="email"]').fill(owner.email);
    await page.getByRole('button', { name: ar.team.inviteSubmit }).click();
    await expect(alertOf(page)).toHaveText(ar.errors.ALREADY_MEMBER);
  });

  test('a member allowed to invite can hand out no more than they hold', async ({ page }) => {
    const owner = await makeBrandOwner();
    // A delegate: member with manage_team and review_clips.
    const delegateEmail = uniqueEmail('delegate');
    const delegateId = await createAccount(delegateEmail);
    await stackPool().query(`insert into public.profiles (id, full_name) values ($1, 'ليلى المفوَّضة')`, [delegateId]);
    await stackPool().query(
      `insert into public.memberships (user_id, org_id, roles, permissions) values ($1, $2, '{brand_member}', '{"manage_team": true, "review_clips": true}')`,
      [delegateId, owner.orgId],
    );
    await signIn(page, delegateEmail);
    await page.goto('/brand/team');
    // Offered: the member role only, and only the permissions they hold themselves.
    await expect(page.locator('form input[name="roles"][value="brand_owner"]')).toHaveCount(0);
    await expect(page.locator('form input[name="permissions"][value="view_billing"]')).toHaveCount(0);
    await expect(page.locator('form input[name="permissions"][value="review_clips"]')).toHaveCount(1);
    await expect(page.getByRole('button', { name: ar.team.edit })).toHaveCount(0);
    await invite(page, uniqueEmail('by-delegate'), ['brand_member'], ['review_clips']);
  });
});
