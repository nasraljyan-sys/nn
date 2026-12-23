// A clip's views from the number somebody read to money the clipper may count on, and a clip
// whose numbers were questioned until its reward was taken back: each step by the person
// whose step it is, two different people where two are required. (BUSINESS-RULES §4, §5, §7.)
import { formatAmount } from '../../lib/money';
import { refusal } from '../support/campaign-world';
import { sharedReviewer } from '../support/clip-world';
import { approvedReading, earningClip, runRewardsTask, secondReviewer } from '../support/reward-world';
import { samples } from '../support/sample-files';
import { agencyMember, ar, expect, press, signIn, stackPool, stateChip, test, visitor } from './fixtures';

const one = async <T>(sql: string, params: unknown[]): Promise<T> => (await stackPool().query(sql, params)).rows[0] as T;
/** A minute ago in Riyadh, as the form takes it. */
const riyadh = () => new Date(Date.now() + 3 * 60 * 60_000 - 60_000).toISOString();

test('a reading is entered with its proof, approved by another person, and its reward becomes available', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const { clipId, handle, people } = await earningClip();
  const enterer = await visitor(browser);
  const first = await agencyMember(enterer.page, ['reviewer'], 'هند المُدخِلة');
  await agencyMember(page, ['reviewer'], 'سعد المعتمِد');
  const form = enterer.page.locator('#enter form');
  const t = ar.adminViews;

  await test.step('a form without its number and proof is refused beside each', async () => {
    await enterer.page.goto('/admin/views?show=due');
    await enterer.page.locator('main').getByRole('listitem').filter({ hasText: handle }).getByRole('link', { name: t.row.enter }).click();
    await expect(enterer.page).toHaveURL(new RegExp(clipId));
    await form.locator('input[name="views"]').fill('12.500');
    await press(form.getByRole('button', { name: t.form.submit }));
    await expect(form).toContainText(ar.fieldErrors.views);
    await expect(form).toContainText(ar.fieldErrors.proof);
  });

  await test.step('the first person enters it; nothing counts yet, and they cannot approve it', async () => {
    const at = riyadh();
    await form.locator('input[name="views"]').fill('12,500');
    await form.locator('input[name="captured_day"]').fill(at.slice(0, 10));
    await form.locator('input[name="captured_time"]').fill(at.slice(11, 16));
    await form.locator('input[type="file"]').setInputFiles(samples['image/png']);
    await expect(form.locator('input[name="proof"]')).toHaveValue(new RegExp(`^${clipId}/`));
    await form.getByRole('button', { name: t.form.submit }).click();
    await expect(form).toContainText(t.form.done);
    const main = enterer.page.locator('main');
    await expect(main).toContainText(ar.rewards.views.none);
    await expect(main).toContainText(t.actions.why.own_entry);
    await expect(main.getByRole('button', { name: t.actions.approve })).toHaveCount(0);
  });

  const reading = await one<{ id: string; evidence_file_id: string }>('select id, evidence_file_id from public.view_snapshots where clip_id = $1', [clipId]);
  await test.step('the second person sees the number, its source and its proof, and approves it', async () => {
    await page.goto('/admin/views');
    const row = page.locator('main').getByRole('listitem').filter({ hasText: handle });
    await expect(row).toContainText('12,500');
    await expect(row).toContainText('هند المُدخِلة');
    const file = await page.request.get(await row.getByRole('link', { name: ar.rewards.views.proof }).getAttribute('href').then(String), { maxRedirects: 0 });
    expect(file.status()).toBeGreaterThanOrEqual(302);
    expect(file.status()).toBeLessThan(308);
    await press(row.getByRole('button', { name: t.actions.approve }));
    await row.getByRole('button', { name: t.actions.approve }).click();
    await expect(row).toHaveCount(0);
    await page.goto(`/admin/views/${clipId}`);
    await expect(page.locator('main')).toContainText('12,500 مشاهدة معتمدة');
  });

  const { amount } = await one<{ amount: string }>('select amount from public.reward_holds where clip_id = $1', [clipId]);
  const shown = formatAmount(Number(amount));
  const finance = await visitor(browser);
  await test.step('finance sees it on hold, then available, always marked as simulated', async () => {
    await agencyMember(finance.page, ['finance'], 'منى المالية');
    await finance.page.goto('/admin/rewards');
    // The page's own upkeep may have released it already: the hold of this campaign lasts no time.
    await runRewardsTask();
    await finance.page.goto('/admin/rewards?show=released');
    const row = finance.page.locator('main').getByRole('listitem').filter({ hasText: handle });
    await expect(row).toContainText(shown);
    await expect(row).toContainText(ar.rewards.hold.released);
    await expect(row).toContainText(ar.common.simulated);
    const told = await one<{ n: number }>(`select count(*)::int as n from public.notifications where kind = 'reward.released' and user_id = $1`, [people.clipper.id]);
    expect(told.n).toBe(1);
  });

  await test.step('nobody outside the agency opens the proof, and each section is for its own people', async () => {
    for (const email of [people.clipper.email, people.client.email]) {
      const outside = await visitor(browser);
      await signIn(outside.page, email);
      expect((await outside.page.request.get(`/api/files/${reading.evidence_file_id}`, { maxRedirects: 0 })).status()).toBe(404);
      expect((await outside.page.request.get('/admin/views')).status()).toBe(404);
      await outside.page.context().close();
    }
    const status = async (who: typeof page, path: string) => (await who.request.get(path)).status();
    expect([await status(page, '/admin/rewards'), await status(page, '/admin/flags')]).toEqual([404, 200]);
    expect([await status(finance.page, '/admin/views'), await status(finance.page, `/admin/views/${clipId}`), await status(finance.page, '/admin/flags')]).toEqual([404, 404, 404]);
  });
  expect(first.id).not.toBe('');
  expect([...enterer.problems, ...finance.problems]).toEqual([]);
});

test('a drop raises a flag by itself; the clip is put on hold and its reward taken back by two people', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const { clipId, campaignId, handle, people } = await earningClip();
  await approvedReading(clipId, 20_000);
  await approvedReading(clipId, 15_000);
  const t = ar.adminFlags;
  const main = page.locator('main');
  const decide = async (who: typeof page, trigger: string, confirm: string, note: string) => {
    await press(who.locator('main').getByRole('button', { name: trigger }).first());
    const dialog = who.getByRole('dialog');
    await dialog.locator('textarea').fill(note);
    await dialog.getByRole('button', { name: confirm }).click();
  };
  await agencyMember(page, ['campaign_manager'], 'ريم المديرة');

  await test.step('the system’s flag is in the queue; the first manager adds one and puts the clip on hold', async () => {
    await page.goto('/admin/flags');
    const row = main.getByRole('listitem').filter({ hasText: handle });
    await expect(row).toContainText(ar.rewards.signal.views_dropped);
    await expect(row).toContainText(ar.rewards.system);
    await row.getByRole('link', { name: t.row.open }).click();
    const raise = main.locator('form').filter({ has: page.locator('select[name="signal"]') });
    await raise.locator('select[name="signal"]').selectOption('engagement_ratio');
    await raise.locator('select[name="severity"]').selectOption('high');
    await raise.locator('textarea[name="reason"]').fill('مشاهدات بلا تعليقات');
    await press(main.getByRole('button', { name: t.raise.submit }));
    await expect(main).toContainText('مشاهدات بلا تعليقات');
    await decide(page, t.freeze.suspend, t.freeze.suspend, 'ملاحظة لا يقرؤها الكليبر');
    await expect(stateChip(page, ar.clips.status.suspended)).toBeVisible();
    const waiting = await one<{ n: number }>(`select count(*)::int as n from public.reward_holds where clip_id = $1 and status = 'held'`, [clipId]);
    await runRewardsTask();
    expect(waiting.n).toBe(1);
  });

  await test.step('no reading is approved meanwhile, and whoever raised a flag does not confirm it', async () => {
    const cases = main.getByRole('listitem').filter({ hasText: 'مشاهدات بلا تعليقات' });
    await expect(cases).toContainText(t.case.why.own_flag);
    await expect(cases.getByRole('button', { name: t.case.confirm })).toHaveCount(0);
    const flag = await one<{ id: string }>(`select id from public.fraud_flags where clip_id = $1 and signal = 'engagement_ratio'`, [clipId]);
    expect(await refusal(await secondReviewer(), 'cmd_fraud_flag_resolve', { p_flag: flag.id, p_outcome: 'confirmed', p_note: 'محاولة' })).toBe('FORBIDDEN');
    expect(await refusal(await sharedReviewer(), 'cmd_clip_reverse', { p_flag: flag.id, p_reason_code: 'X1', p_note: 'محاولة', p_idempotency_key: 'attempt-1' })).toBe('FORBIDDEN');
    const system = main.getByRole('listitem').filter({ hasText: ar.rewards.signal.views_dropped }).last();
    await press(system.getByRole('button', { name: t.case.clear }));
    await page.getByRole('dialog').locator('textarea').fill('تصحيح من المنصة');
    await page.getByRole('dialog').getByRole('button', { name: t.case.clear }).click();
    await expect(system).toContainText('تصحيح من المنصة');
  });

  const { amount } = await one<{ amount: string }>('select accrued as amount from public.reward_accruals where clip_id = $1', [clipId]);
  await test.step('the second manager confirms it and reverses the reward', async () => {
    const other = await visitor(browser);
    await agencyMember(other.page, ['campaign_manager'], 'طلال المدير');
    await other.page.goto(`/admin/flags/${clipId}`);
    await decide(other.page, t.case.confirm, t.case.confirm, 'ثبت التلاعب');
    await expect(other.page.locator('main')).toContainText('ثبت التلاعب');
    await press(other.page.locator('main').getByRole('button', { name: t.case.reverse }));
    const dialog = other.page.getByRole('dialog');
    await expect(dialog).toContainText(formatAmount(Number(amount)));
    await dialog.locator('select[name="reason_code"]').selectOption('X1');
    await dialog.locator('textarea[name="review_note"]').fill('مشاهدات مصطنعة من حسابات آلية');
    await dialog.getByRole('button', { name: t.case.reverse }).click();
    await expect(stateChip(other.page, ar.clips.status.reversed)).toBeVisible();
    await expect(other.page.locator('main')).toContainText(ar.rewards.money.reversed);
    expect(other.problems).toEqual([]);
  });

  await test.step('the budget is whole again, and the clipper reads the reason and nothing of the flag', async () => {
    const { left, budget } = await one<{ left: string; budget: string }>(
      `select internal.ledger_balance_of('campaign_budget', null, $1) as left, (select rewards_budget from public.campaigns where id = $1) as budget`, [campaignId]);
    expect(left).toBe(budget);
    const clipper = await visitor(browser);
    await signIn(clipper.page, people.clipper.email);
    await clipper.page.goto(`/clipper/clips/${clipId}`);
    await expect(clipper.page.locator('main')).toContainText('مشاهدات مصطنعة من حسابات آلية');
    for (const secret of ['ملاحظة لا يقرؤها الكليبر', 'مشاهدات بلا تعليقات', 'ثبت التلاعب', 'ريم المديرة']) await expect(clipper.page.locator('body')).not.toContainText(secret);
  });
});
