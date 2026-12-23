// A clip from an unproven account to an accepted clip, each step taken by the person whose
// step it is in their own browser; and the ways it ends otherwise. (BUSINESS-RULES §3.)
import { clipAt, sampleLink, verifiedAccount } from '../support/clip-world';
import { agencyMember, ar, campaignAt, clientMember, clipperPerson, expect, press, signIn, signOut, stateChip, test, visitor } from './fixtures';

const status = ar.clips.status;

test('a clipper proves an account, submits a clip, corrects it, and it is accepted', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const clipper = await clipperPerson();
  const { campaignId } = await campaignAt('joined', { clipper });
  const handle = `saqr_${Date.now().toString().slice(-8)}`;
  const agency = await visitor(browser);
  await agencyMember(agency.page, ['reviewer'], 'هند المراجِعة');
  const cards = page.getByRole('list', { name: ar.accounts.mine.title }).getByRole('listitem').filter({ hasText: handle });

  await test.step('the account is added and its check asked for', async () => {
    await signIn(page, clipper.email);
    await page.goto('/clipper/accounts');
    await page.locator('select[name="platform"]').selectOption('tiktok');
    await page.locator('input[name="handle"]').fill(handle);
    // Without the consent nothing is added.
    await press(page.getByRole('button', { name: ar.accounts.mine.add.submit }));
    await expect(page.locator('input[name="account_consent"]')).toHaveAttribute('aria-invalid', 'true');
    await page.locator('input[name="account_consent"]').check();
    await page.getByRole('button', { name: ar.accounts.mine.add.submit }).click();
    await expect(cards.first()).toContainText(ar.clips.accountState.unverified);
    await press(cards.first().getByRole('button', { name: ar.accounts.mine.card.ask }));
    await expect(cards.first()).toContainText(ar.clips.accountState.waiting);
  });

  await test.step('the agency finds the code and says so', async () => {
    const code = await cards.first().locator('bdi').filter({ hasText: /^CM-/ }).innerText();
    await agency.page.goto('/admin/accounts');
    const row = agency.page.locator('main').getByRole('listitem').filter({ hasText: handle });
    await expect(row).toContainText(code);
    await press(row.getByRole('button', { name: ar.accounts.queue.row.verify }));
    await row.getByRole('button', { name: ar.accounts.queue.row.verify }).click();
    await expect(row).toHaveCount(0);
  });

  const url = sampleLink('tiktok', handle);
  await test.step('the clip is submitted', async () => {
    await page.goto(`/clipper/clips/submit?campaign=${campaignId}`);
    await page.locator('input[name="url"]').fill(url);
    await press(page.getByRole('button', { name: ar.clipperClips.submit.form.submit }));
    await expect(page).toHaveURL(/\/clipper\/clips\/[0-9a-f-]{36}\?done=submitted$/);
    await expect(stateChip(page, status.submitted)).toBeVisible();
  });
  const clipId = new URL(page.url()).pathname.split('/').pop()!;

  const note = 'أضف وسم الإعلان في أول الوصف.';
  await test.step('the reviewer asks for a change', async () => {
    await agency.page.goto('/admin/review');
    await agency.page.locator(`a[href$="/admin/review/${clipId}"]`).first().click();
    await expect(agency.page).toHaveURL(new RegExp(`${clipId}$`));
    await press(agency.page.getByRole('button', { name: ar.adminReview.clip.decide.start_review }));
    await expect(stateChip(agency.page, status.in_review)).toBeVisible();
    await press(agency.page.getByRole('button', { name: ar.adminReview.clip.decide.change }));
    const dialog = agency.page.getByRole('dialog');
    await dialog.locator('select[name="reason_code"]').selectOption('F1');
    await dialog.locator('textarea[name="review_note"]').fill(note);
    await dialog.getByRole('button', { name: ar.adminReview.clip.decide.changeYes }).click();
    await expect(stateChip(agency.page, status.needs_changes)).toBeVisible();
  });

  await test.step('the clipper reads it, corrects the clip and sends it back', async () => {
    await page.goto(`/clipper/clips/${clipId}`);
    await expect(page.locator('main')).toContainText(note);
    // Who decided is the agency's to know (BR-3.9).
    await expect(page.locator('body')).not.toContainText('هند المراجِعة');
    await page.locator('textarea[name="resubmit_note"]').fill('أضفته في أول الوصف.');
    await press(page.getByRole('button', { name: ar.clipperClips.page.fix.submit }));
    // The review goes on where it stopped, with the reviewer who began it.
    await expect(stateChip(page, status.in_review)).toBeVisible();
  });

  await test.step('the reviewer accepts it', async () => {
    await agency.page.goto(`/admin/review/${clipId}`);
    await expect(agency.page.locator('main')).toContainText('أضفته في أول الوصف.');
    await press(agency.page.getByRole('button', { name: ar.adminReview.clip.decide.approve }));
    await agency.page.getByRole('button', { name: ar.adminReview.clip.decide.approve }).last().click();
    await expect(stateChip(agency.page, status.approved)).toBeVisible();
    await page.reload();
    await expect(stateChip(page, status.approved)).toBeVisible();
  });
  expect(agency.problems).toEqual([]);
});

test('a rejection says why, and the same clip is not taken again under another address', async ({ page }) => {
  const note = 'المقطع منشور من حساب آخر.';
  const { clipId, campaignId, url, people } = await clipAt('rejected', { note });
  await signIn(page, people.clipper.email);
  await page.goto(`/clipper/clips/${clipId}`);
  await expect(stateChip(page, status.rejected)).toBeVisible();
  await expect(page.locator('main')).toContainText(note);

  await page.goto(`/clipper/clips/submit?campaign=${campaignId}`);
  await page.locator('input[name="url"]').fill(`${url.replace('https://www.', 'https://m.')}?utm_source=share`);
  await press(page.getByRole('button', { name: ar.clipperClips.submit.form.submit }));
  await expect(page.locator('input[name="url"]')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('main')).toContainText(ar.errors.CLIP_DUPLICATE_own);
});

test('where the campaign asks for it the client gives an opinion, and the clip still waits for the agency', async ({ page, browser }) => {
  test.setTimeout(150_000);
  const { clipId, handle, orgId, people } = await clipAt('submitted', { clientCanReview: true });
  await signIn(page, people.client.email);
  await page.goto('/brand/clips?show=awaiting');
  const row = page.locator('main').getByRole('listitem').filter({ hasText: handle });
  await expect(page.locator('body')).not.toContainText(people.clipper.name);
  await press(row.getByRole('button', { name: ar.brandClips.list.reject }));
  const dialog = page.getByRole('dialog');
  await dialog.locator('select[name="reason_code"]').selectOption({ index: 1 });
  await dialog.locator('textarea[name="review_note"]').fill('اسم المقهى غير ظاهر.');
  await dialog.getByRole('button', { name: ar.brandClips.list.rejectYes }).click();
  await expect(row).toHaveCount(0);
  await page.goto('/brand/clips');
  await expect(row).toContainText(ar.brandClips.list.opinion.reject);
  await expect(row).toContainText(status.submitted);

  // Without the permission: the same clip, and nothing to press.
  const reader = await visitor(browser);
  await signIn(reader.page, (await clientMember(orgId, [])).email);
  await reader.page.goto('/brand/clips');
  const read = reader.page.locator('main').getByRole('listitem').filter({ hasText: handle });
  await expect(read).toBeVisible();
  await expect(read.getByRole('button')).toHaveCount(0);

  const agency = await visitor(browser);
  await agencyMember(agency.page, ['reviewer']);
  await agency.page.goto(`/admin/review/${clipId}`);
  await expect(agency.page.locator('main')).toContainText('اسم المقهى غير ظاهر.');
  await expect(agency.page.getByRole('button', { name: ar.adminReview.clip.decide.approve })).toBeVisible();
});

test('the two queues open to the roles they belong to, and a clip only to its own people', async ({ page, browser }) => {
  test.setTimeout(150_000);
  const { clipId } = await clipAt('submitted');
  const other = await clipperPerson();
  await verifiedAccount(other);
  const opens = async (on: typeof page, path: string) => (await on.goto(path))?.status();

  await agencyMember(page, ['community']);
  expect(await opens(page, '/admin/accounts')).toBe(200);
  expect(await opens(page, '/admin/review')).toBe(404);
  expect(await opens(page, `/admin/review/${clipId}`)).toBe(404);
  await page.goto('/admin');
  await signOut(page);

  const finance = await visitor(browser);
  await agencyMember(finance.page, ['finance']);
  expect(await opens(finance.page, '/admin/accounts')).toBe(404);
  expect(await opens(finance.page, '/admin/review')).toBe(404);

  const clipper = await visitor(browser);
  await signIn(clipper.page, other.email);
  expect(await opens(clipper.page, `/clipper/clips/${clipId}`)).toBe(404);
  expect(await opens(clipper.page, '/admin/review')).toBe(404);
});
