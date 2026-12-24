// What a clipper and a client read of their results, and the two journeys the dashboards end:
// a clip's reward from counted to available (TEST-PLAN r2, as far as the withdrawal), and a
// rejection appealed and judged by somebody else (r3).
import type { Page } from '@playwright/test';
import { formatAmount } from '../../lib/money';
import { clipAt } from '../support/clip-world';
import { approvedReading, earningClip, runRewardsTask } from '../support/reward-world';
import { agencyMember, ar, expect, makeBrandOwner, press, signIn, stackPool, stateChip, test, visitor } from './fixtures';

const one = async <T>(sql: string, params: unknown[]): Promise<T> => (await stackPool().query(sql, params)).rows[0] as T;

/** Every view count on the page, and beside each where it came from and when it was read (D8). */
async function figuresAreSourced(page: Page): Promise<number> {
  const figures = await page.locator('main p').evaluateAll((all) =>
    all.filter((p) => /^[\d,]+\s*مشاهدة( معتمدة)?$/.test((p.textContent ?? '').trim())).map((p) => p.parentElement?.textContent ?? ''),
  );
  for (const text of figures) {
    expect(text).toMatch(new RegExp(`${ar.rewards.source.manual}|${ar.rewards.source.api}|${ar.results.source.mixed}`));
    expect(text).toMatch(/قُرئت|آخر قراءة/);
  }
  return figures.length;
}

test('BR-4.6 a reward goes from pending to available, and both sides read the views with their source', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const { clipId, campaignId, handle, people } = await earningClip('approved', { campaign: { terms: { hold_days: 2 } } });
  const main = page.locator('main');
  await signIn(page, people.clipper.email);

  await test.step('before a reading there is no number, and it says so', async () => {
    await page.goto(`/clipper/clips/${clipId}`);
    await expect(main).toContainText(ar.results.clip.none);
    expect(await figuresAreSourced(page)).toBe(0);
    await page.goto('/clipper/earnings');
    await expect(main).toContainText(ar.results.earnings.empty);
  });

  await approvedReading(clipId, 12_500);
  const { amount } = await one<{ amount: string }>('select amount from public.reward_holds where clip_id = $1', [clipId]);
  const shown = formatAmount(Number(amount));

  await test.step('an approved reading: the reward waits, with its date, and is not available yet', async () => {
    await page.goto('/clipper/earnings');
    const row = main.getByRole('listitem').filter({ hasText: shown });
    await expect(row).toContainText(ar.results.reward.status.held);
    await expect(row).toContainText('12,500');
    await expect(row).toContainText(ar.common.simulated);
    await expect(main.locator('section').first()).toContainText('0.00');
    expect(await figuresAreSourced(page)).toBeGreaterThan(1);
    for (const path of ['/clipper', '/clipper/clips', `/clipper/clips/${clipId}`]) {
      await page.goto(path);
      expect(await figuresAreSourced(page), path).toBeGreaterThan(0);
    }
  });

  await test.step('once its time has passed it is available', async () => {
    // Nobody can wait two days, and a hold is never rewritten: its guard is lifted for this one line.
    const db = await stackPool().connect();
    try {
      await db.query(`set session_replication_role = replica`);
      await db.query(`update public.reward_holds set release_at = now() - interval '1 minute' where clip_id = $1`, [clipId]);
    } finally {
      await db.query(`set session_replication_role = origin`);
      db.release();
    }
    await runRewardsTask();
    await page.goto('/clipper');
    await expect(main.locator('section').first()).toContainText(shown);
    await page.goto('/clipper/earnings?show=released');
    await expect(main.getByRole('listitem').filter({ hasText: shown })).toContainText(ar.results.reward.status.released);
  });

  await test.step('the client reads what it cost, and nothing of the clipper but the account', async () => {
    const client = await visitor(browser);
    await signIn(client.page, people.client.email);
    for (const path of ['/brand', '/brand/clips', `/brand/campaigns/${campaignId}`]) {
      await client.page.goto(path);
      expect(await figuresAreSourced(client.page), path).toBeGreaterThan(0);
      await expect(client.page.locator('main'), path).toContainText(handle);
      await expect(client.page.locator('body'), path).not.toContainText(people.clipper.email);
    }
    await expect(client.page.locator('#performance')).toContainText(shown);
    expect((await client.page.request.get('/admin/appeals')).status()).toBe(404);
    expect(client.problems).toEqual([]);
  });
});

test('a rejection is appealed, and judged by a manager who did not take it', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const { clipId, handle, people } = await clipAt('in_review');
  const t = ar.appeals;
  const clipper = await visitor(browser);
  await signIn(clipper.page, people.clipper.email);
  const mine = clipper.page.locator('#appeal');
  await agencyMember(page, ['campaign_manager'], 'ريم التي رفضت');

  await test.step('the first manager rejects the clip', async () => {
    await page.goto(`/admin/review/${clipId}`);
    await press(page.locator('main').getByRole('button', { name: ar.adminReview.clip.decide.reject, exact: true }));
    const dialog = page.getByRole('dialog');
    await dialog.locator('select[name="reason_code"]').selectOption('R1');
    await dialog.locator('textarea[name="review_note"]').fill('المقطع من خارج المحتوى المعتمد.');
    await dialog.locator('button[type="submit"]').click();
    await expect.poll(async () => (await one<{ status: string }>('select status from public.clips where id = $1', [clipId])).status).toBe('rejected');
  });

  await test.step('the clipper reads the reason and appeals; a word is not enough', async () => {
    await clipper.page.goto(`/clipper/clips/${clipId}`);
    await expect(clipper.page.locator('main')).toContainText('المقطع من خارج المحتوى المعتمد.');
    await mine.locator('textarea').fill('خطأ');
    await press(mine.getByRole('button', { name: t.mine.submit }));
    await expect(mine).toContainText(ar.fieldErrors.body);
    await mine.locator('textarea').fill('المقطع من الدقيقة 12 من الحلقة المعتمدة نفسها.');
    await mine.getByRole('button', { name: t.mine.submit }).click();
    await expect(mine).toContainText(t.status.open);
    await expect(mine.locator('textarea')).toHaveCount(0);
  });

  await test.step('who rejected it reads the appeal and cannot judge it', async () => {
    await page.goto('/admin/appeals');
    const item = page.locator('main').getByRole('listitem').filter({ hasText: handle }).first();
    await expect(item).toContainText('الدقيقة 12');
    await expect(item).toContainText(t.admin.own);
    await expect(item.getByRole('button', { name: t.admin.accept })).toHaveCount(0);
  });

  await test.step('another manager accepts it, and the clipper reads the answer and not the name', async () => {
    const other = await visitor(browser);
    await agencyMember(other.page, ['campaign_manager'], 'طلال الذي قبل');
    await other.page.goto('/admin/appeals');
    const item = other.page.locator('main').getByRole('listitem').filter({ hasText: handle }).first();
    await press(item.getByRole('button', { name: t.admin.accept }));
    const dialog = other.page.getByRole('dialog');
    await dialog.locator('textarea').fill('تأكدنا من المصدر، والمقطع صحيح.');
    await dialog.getByRole('button', { name: t.admin.accept }).click();
    await expect(other.page.locator('main').getByText('الدقيقة 12')).toHaveCount(0);
    await clipper.page.reload();
    await expect(stateChip(clipper.page, ar.clips.status.approved)).toBeVisible();
    await expect(mine).toContainText(t.status.overturned);
    await expect(mine).toContainText('تأكدنا من المصدر');
    for (const name of ['طلال الذي قبل', 'ريم التي رفضت']) await expect(clipper.page.locator('body')).not.toContainText(name);
    expect([...other.problems, ...clipper.problems]).toEqual([]);
  });
});

test('somebody in two client organisations moves between them, and only between their own', async ({ page }) => {
  const [first, second, third] = [await makeBrandOwner('جهة الأولى'), await makeBrandOwner('جهة الثانية'), await makeBrandOwner('جهة غريبة')];
  await stackPool().query(`insert into public.memberships (org_id, user_id, roles) values ($1, $2, '{brand_owner}')`, [second.orgId, first.id]);
  await signIn(page, first.email);
  const other = page.locator('aside').getByRole('button', { name: 'جهة الثانية' });
  const eyebrow = page.locator('main header');
  await page.goto('/brand');
  const before = await eyebrow.textContent();
  await press(page.locator('aside').getByRole('button', { name: before?.includes('جهة الأولى') ? 'جهة الثانية' : 'جهة الأولى' }));
  await expect(eyebrow).toContainText(before?.includes('جهة الأولى') ? 'جهة الثانية' : 'جهة الأولى');
  // A choice is only a choice among one's own.
  await page.context().addCookies([{ name: 'cm_org', value: third.orgId, url: new URL(page.url()).origin }]);
  await page.goto('/brand');
  await expect(eyebrow).not.toContainText('جهة غريبة');
  await expect(other).toBeVisible();

  // The owner changes the organisation's own details.
  await page.goto('/brand/team');
  await page.locator('input[name="name_ar"]').fill('جهة باسم جديد');
  await press(page.getByRole('button', { name: ar.adminClients.form.save }));
  await expect(page.getByText(ar.adminClients.form.saved)).toBeVisible();
  await page.goto('/brand');
  await expect(eyebrow).toContainText('جهة باسم جديد');
});
