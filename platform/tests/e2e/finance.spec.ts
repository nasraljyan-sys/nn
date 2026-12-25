// Money on its way out and the papers that say where it went (TEST-PLAN r1 and r2): a clipper's
// withdrawal through two people of finance, and a settled campaign whose report agrees with the
// ledger, whose invoice the client opens, and whose remainder goes back.
// Who may call what, and every refusal, is proved in supabase/tests/finance*.test.ts.
import type { Locator, Page } from '@playwright/test';
import { formatAmount } from '../../lib/money';
import { approvedReading, earningClip, runRewardsTask } from '../support/reward-world';
import { agencyMember, ar, campaignAt, expect, press, setUpAuthenticator, signIn, stackPool, stateChip, test, visitor } from './fixtures';

const t = ar.clipperWithdrawals;
const ta = ar.adminWithdrawals;
const main = (page: Page) => page.locator('main');
const alertIn = (page: Page, text: string) => main(page).getByRole('alert').filter({ hasText: text });

/** The card of one request, method or refund on finance's page, found by whose it is. */
const cardOf = (page: Page, text: string): Locator => main(page).locator('ul > li').filter({ hasText: text }).first();

test('a withdrawal is asked for by the clipper, approved by one person and paid by another', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const { clipId, people } = await earningClip();
  await approvedReading(clipId, 60_000);
  await runRewardsTask();
  const name = `كليبر ${clipId.slice(0, 8)}`;
  await stackPool().query('update public.clipper_profiles set display_name = $2 where user_id = $1', [people.clipper.id, name]);
  await signIn(page, people.clipper.email);

  await test.step('no method without the second step, and none is used before finance checks it', async () => {
    await page.goto('/clipper');
    await main(page).getByRole('link', { name: ar.results.home.withdraw }).click();
    await expect(main(page).locator('section').first()).toContainText(formatAmount(30_000));
    await expect(main(page).locator('section').first()).toContainText(ar.common.simulated);
    await expect(main(page)).toContainText(t.why.noMethod);
    await expect(page.locator('input[name="holder_name"]')).toHaveCount(0);
    await main(page).getByRole('link', { name: ar.moneyParts.reauth.setup }).click();
    await setUpAuthenticator(page);
    await expect(page).toHaveURL(/\/clipper\/withdrawals$/);
    await page.locator('input[name="holder_name"]').fill('ر');
    await press(page.getByRole('button', { name: t.method.add }));
    await expect(main(page)).toContainText(ar.fieldErrors.holder_name);
    await page.locator('input[name="holder_name"]').fill('ريان السالم');
    await page.getByRole('button', { name: t.method.add }).click();
    await expect(main(page)).toContainText(t.why.unverified);
    await expect(page.locator('input[name="amount"]')).toHaveCount(0);
  });

  const first = await visitor(browser);
  await agencyMember(first.page, ['finance'], 'هند المالية');
  await test.step('finance checks the name and approves the method', async () => {
    await first.page.goto('/admin/withdrawals?show=methods');
    const method = cardOf(first.page, name);
    await expect(method).toContainText('ريان السالم');
    await expect(method).toContainText(ta.methods.different);
    await press(method.getByRole('button', { name: ta.methods.verify }));
    await expect(main(first.page).getByText(name)).toHaveCount(0);
  });

  await test.step('too little is refused, and a request holds its amount', async () => {
    await page.reload();
    await page.locator('input[name="amount"]').fill('49.99');
    await press(page.getByRole('button', { name: t.request.send }));
    await expect(alertIn(page, ar.errors.WITHDRAWAL_BELOW_MINIMUM)).toBeVisible();
    await page.locator('input[name="amount"]').fill('300.01');
    await page.getByRole('button', { name: t.request.send }).click();
    await expect(alertIn(page, ar.errors.BALANCE_INSUFFICIENT)).toBeVisible();
    await page.locator('input[name="amount"]').fill('120.50');
    await page.getByRole('button', { name: t.request.send }).click();
    await expect(main(page)).toContainText(t.open.requested);
    await expect(main(page).locator('section').first()).toContainText(formatAmount(17_950));
    await expect(page.locator('input[name="amount"]')).toHaveCount(0);
  });

  await test.step('who approves does not pay', async () => {
    await first.page.goto('/admin/withdrawals');
    const item = cardOf(first.page, name);
    await expect(item).toContainText('120.50');
    await press(item.getByRole('button', { name: ta.item.approve }));
    await item.getByRole('button', { name: ta.item.approve }).click();
    await expect(item).toContainText(ta.item.second);
    await expect(item.locator('input[name="reference"]')).toHaveCount(0);
    await page.reload();
    await expect(main(page)).toContainText(t.open.approved);
    await expect(page.getByRole('button', { name: t.cancel.label })).toHaveCount(0);
  });

  await test.step('another person pays, and the clipper reads the reference and no name', async () => {
    const second = await visitor(browser);
    await agencyMember(second.page, ['finance'], 'سعد الدافع');
    await second.page.goto('/admin/withdrawals');
    const item = cardOf(second.page, name);
    await item.locator('input[name="reference"]').fill('SIM-2026-77');
    await press(item.getByRole('button', { name: ta.item.pay }));
    await expect(main(second.page).getByText(name)).toHaveCount(0);
    await second.page.goto('/admin/withdrawals?show=paid');
    await expect(cardOf(second.page, name)).toContainText('سعد الدافع');
    await page.reload();
    await expect(main(page)).toContainText('SIM-2026-77');
    await expect(main(page)).toContainText(t.status.paid);
    for (const who of ['سعد الدافع', 'هند المالية']) await expect(page.locator('body')).not.toContainText(who);
    await page.goto('/clipper');
    await expect(main(page).locator('section').first()).toContainText(formatAmount(12_050));
    expect((await page.request.get('/admin/withdrawals')).status()).toBe(404);
    expect((await page.request.get('/api/v1/exports/ledger.csv?from=2026-01-01&to=2026-01-31')).status()).toBe(404);
    expect([...first.problems, ...second.problems]).toEqual([]);
  });
});

test('a settled campaign: a report the ledger agrees with, an invoice, and the remainder back to the client', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const { campaignId, people } = await campaignAt('settled');
  const name = `عميل ${campaignId.slice(0, 8)}`;
  const { rows } = await stackPool().query<{ code: string }>('select code from public.campaigns where id = $1', [campaignId]);
  await stackPool().query('update public.organizations set name_ar = $2 where id = $1', [people.client.orgId, name]);
  const { code } = rows[0]!;
  await agencyMember(page, ['finance'], 'هند المالية');

  await test.step('the report is final and matches the ledger', async () => {
    await page.goto(`/admin/campaigns/${campaignId}`);
    await main(page).getByRole('link', { name: ar.adminCampaigns.page.report }).click();
    await expect(main(page)).toContainText(ar.reports.final);
    await expect(main(page)).toContainText(ar.reports.matches.replace('{spent}', formatAmount(0)));
    await expect(main(page)).toContainText(formatAmount(1_000_000));
  });

  await test.step('the ledger shows both sides, checks itself and exports what it shows', async () => {
    await page.goto(`/admin/ledger?campaign=${campaignId}`);
    const settled = main(page).locator('ol > li').filter({ hasText: ar.adminLedger.kinds.campaign_settled });
    await settled.locator('summary').click();
    await expect(settled).toContainText(ar.adminLedger.accounts.client_refundable);
    await Promise.all([page.waitForResponse((answer) => answer.request().method() === 'POST'), press(page.getByRole('button', { name: ar.adminLedger.check.run }))]);
    const checked = main(page).locator('section').first();
    await expect(checked.getByRole('button', { name: ar.adminLedger.check.run })).toBeVisible();
    await expect(checked).toContainText(ar.adminLedger.check.at.split('{when}')[0]!);
    // This campaign is in order. One that another journey cancelled before it ran is reported by
    // mistake: docs/redesign/BACKEND-PROPOSAL.md, "A false alarm in the ledger check".
    await expect(checked).not.toContainText(campaignId);
    // The owner's alone.
    await expect(main(page)).not.toContainText(ar.adminLedger.adjust.lead);
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: ar.adminLedger.export.download }).click()]);
    const file = await (await download.createReadStream()).toArray();
    const text = Buffer.concat(file).toString('utf8');
    expect(download.suggestedFilename()).toMatch(/^ledger-\d{4}-\d\d-\d\d-\d{4}-\d\d-\d\d\.csv$/);
    expect(text.split('\r\n').filter((line) => line.includes(code) && line.includes('campaign_settled'))).toHaveLength(2);
    await page.goto('/api/v1/exports/ledger.csv?from=2026-12-02&to=2026-12-01');
    await expect(alertIn(page, ar.adminLedger.export.refused)).toBeVisible();
  });

  await test.step('one person prepares the refund, another completes it', async () => {
    await page.goto('/admin/withdrawals?show=refunds');
    const client = cardOf(page, name);
    await client.locator('summary').click();
    await client.locator('select[name="kind"]').selectOption('refund');
    await client.locator('input[name="amount"]').fill('4000');
    await client.locator('textarea[name="reason"]').fill('طلب العميل إعادة جزء من المتبقي.');
    await press(client.getByRole('button', { name: ta.refunds.prepare, exact: true }));
    await expect(client).toContainText(ta.refunds.hasOpen);
    await expect(main(page)).toContainText(ta.refunds.second);
    const second = await visitor(browser);
    await agencyMember(second.page, ['finance'], 'سعد الدافع');
    await second.page.goto('/admin/withdrawals?show=refunds');
    const refund = main(second.page).locator('section').filter({ hasText: ta.refunds.log }).locator('ul > li').filter({ hasText: name });
    await refund.locator('input[name="reference"]').fill('SIM-REF-9');
    await press(refund.getByRole('button', { name: ta.refunds.complete }));
    await expect(refund).toContainText(ta.refunds.status.completed);
    expect(second.problems).toEqual([]);
  });

  await test.step('the client reads their report, their invoice and what came back, and not the reason', async () => {
    const client = await visitor(browser);
    await signIn(client.page, people.client.email);
    // Their latest report is open in the section itself; its own address shows the same sheet.
    for (const path of ['/brand/reports', `/brand/reports/${campaignId}`]) {
      await client.page.goto(path);
      await expect(stateChip(client.page, ar.campaigns.status.settled)).toBeVisible();
      await expect(main(client.page)).toContainText(ar.reports.final);
      await expect(main(client.page)).not.toContainText(ar.reports.matches.split(':')[0]!);
    }
    await client.page.goto('/brand/billing');
    await expect(main(client.page).locator('section').first()).toContainText(formatAmount(600_000));
    await expect(main(client.page)).toContainText(ar.billing.refundKind.refund);
    await expect(client.page.locator('body')).not.toContainText('طلب العميل إعادة جزء');
    await main(client.page).getByRole('row').filter({ hasText: ar.billing.kind.campaign }).getByRole('link').click();
    await expect(client.page).toHaveURL(/\/brand\/billing\/[0-9a-f-]{36}$/);
    await expect(main(client.page)).toContainText(ar.billing.invoice.notTax);
    await expect(main(client.page)).toContainText(code);
    const invoice = new URL(client.page.url()).pathname;
    const stranger = await visitor(browser);
    await signIn(stranger.page, (await campaignAt('draft')).people.client.email);
    for (const path of [invoice, `/brand/reports/${campaignId}`]) expect((await stranger.page.request.get(path)).status(), path).toBe(404);
    expect(client.problems).toEqual([]);
  });
});
