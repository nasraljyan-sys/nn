// The proof of a clip's audience (BR-4.7), and an account erased at its owner's own request
// (BR §10): each step by the person whose step it is.
import { clipAt } from '../support/clip-world';
import { samples } from '../support/sample-files';
import { agencyMember, agencyOwner, ar, attemptSignIn, expect, makeClipper, press, signIn, stackPool, test, visitor } from './fixtures';

test('a clipper proves a clip’s audience, is asked for a better proof, and the second is accepted', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const t = ar.audience;
  const { clipId, campaignId, people } = await clipAt('submitted');
  await stackPool().query(`update public.campaigns set audience_rule = '"نصف المشاهدين على الأقل في السعودية"' where id = $1`, [campaignId]);
  const card = page.locator('#audience');
  const agency = await visitor(browser);
  const judged = agency.page.locator('#audience');
  const send = async () => {
    await card.locator('input[type="file"]').setInputFiles(samples['image/png']);
    await expect(card.locator('input[name="proof"]')).toHaveValue(new RegExp(`^${clipId}/`));
    await card.getByRole('button', { name: t.form.submit }).click();
    await expect(card).toContainText(t.status.waiting);
    await expect(card.locator('form')).toHaveCount(0);
  };

  await test.step('the clipper reads the condition and sends a file, never an empty form', async () => {
    await signIn(page, people.clipper.email);
    await page.goto(`/clipper/clips/${clipId}`);
    await expect(card).toContainText('نصف المشاهدين على الأقل في السعودية');
    await press(card.getByRole('button', { name: t.form.submit }));
    await expect(card).toContainText(ar.fieldErrors.proof);
    await send();
  });

  await test.step('the reviewer opens it and says what is missing', async () => {
    await agencyMember(agency.page, ['reviewer'], 'هند المراجِعة');
    await agency.page.goto(`/admin/review/${clipId}`);
    const file = await judged.getByRole('link').first().getAttribute('href').then(String);
    expect((await agency.page.request.get(file, { maxRedirects: 0 })).status()).toBe(303);
    expect((await page.request.get(file, { maxRedirects: 0 })).status()).not.toBe(303);
    await press(judged.getByRole('button', { name: t.refuse }));
    const dialog = agency.page.getByRole('dialog');
    await dialog.locator('textarea').fill('التاريخ لا يظهر');
    await dialog.getByRole('button', { name: t.refuse }).click();
    await expect(judged).toContainText(t.status.refused);
  });

  await test.step('the clipper reads why and sends another, which is accepted', async () => {
    await page.reload();
    await expect(card).toContainText('التاريخ لا يظهر');
    await send();
    await agency.page.reload();
    await press(judged.getByRole('button', { name: t.accept }));
    await judged.getByRole('button', { name: t.accept }).click();
    await expect(judged).toContainText(t.status.accepted);
    await page.reload();
    await expect(card).toContainText(t.status.accepted);
    await expect(card.locator('form')).toHaveCount(0);
  });
  expect(agency.problems).toEqual([]);
});

test('a person asks for their account to be erased, and once the owner has done it nothing opens it', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const clipper = await makeClipper('approved', 'هيا المغادرة');
  const card = page.locator('#erase');
  const t = ar.account.erase;

  await test.step('they ask, take it back, and ask again', async () => {
    await signIn(page, clipper.email);
    await page.goto('/account');
    for (const [label, answer] of [[t.ask, t.yes], [t.cancel, null], [t.ask, t.yes]] as const) {
      await press(card.getByRole('button', { name: label }));
      if (answer) await card.getByRole('button', { name: answer }).click();
      await expect(card.getByRole('button', { name: answer ? t.cancel : t.ask })).toBeVisible();
    }
  });

  const owner = await visitor(browser);
  await test.step('the owner carries it out', async () => {
    await agencyOwner(owner.page);
    await owner.page.goto('/admin/deletions');
    const row = owner.page.getByRole('listitem').filter({ hasText: clipper.email });
    await press(row.getByRole('button', { name: ar.deletions.erase }));
    await row.getByRole('button', { name: ar.deletions.erase }).click();
    await expect(row).toHaveCount(0);
    await expect(owner.page.locator('main')).toContainText(ar.deletions.loginClosed);
    await expect(owner.page.locator('main')).not.toContainText(ar.deletions.loginOpen);
    await expect(owner.page.locator('main')).not.toContainText('هيا المغادرة');
  });

  await test.step('the open session and the password are both worth nothing', async () => {
    await page.goto('/clipper');
    await expect(page).not.toHaveURL(/\/clipper$/);
    await page.context().clearCookies();
    await attemptSignIn(page, clipper.email);
    await expect(page.locator('main').getByRole('alert')).toBeVisible();
    const { rows } = await stackPool().query('select u.email, p.full_name, (select count(*)::int from auth.sessions s where s.user_id = u.id) as sessions from auth.users u join public.profiles p on p.id = u.id where u.id = $1', [clipper.id]);
    expect(rows).toEqual([{ email: expect.not.stringContaining(clipper.email), full_name: 'حساب محذوف', sessions: 0 }]);
  });
  expect(owner.problems).toEqual([]);
});
