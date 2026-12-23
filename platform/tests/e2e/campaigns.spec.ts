// A campaign from the client's first draft to a running campaign with a clipper in it, each
// step taken by the person whose step it is, in their own browser; and the way out before it
// runs. (docs/specs/TEST-PLAN.md, journey R1.)
import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { todayInRiyadh } from '../../lib/dates';
import { formatPercent } from '../../lib/format';
import { formatAmount } from '../../lib/money';
import { samples } from '../support/sample-files';
import {
  agencyMember,
  agencyPerson,
  ar,
  as,
  campaignAt,
  clientWithOwner,
  en,
  expect,
  makeApplicant,
  makeBrandMember,
  makeBrandOwner,
  makeClipper,
  press,
  say,
  signIn,
  stateChip,
  tabTo,
  test,
  visitor,
  watchConsole,
} from './fixtures';

const inDays = (days: number) => todayInRiyadh(new Date(Date.now() + days * 24 * 60 * 60 * 1000));
/** What a money field takes: riyals, where the system counts halalas. */
const riyals = (halalas: number) => String(halalas / 100);

test('a campaign goes from the first draft to a clipper joining it', async ({ page, browser }) => {
  test.setTimeout(300_000);
  // Every test run leaves its campaigns behind, and an open one is listed to every clipper.
  const title = `حلقات الصباح ${Date.now().toString().slice(-7)}`;
  const footage = 'الحلقة 12 كاملة';
  const rewards = 1_000_000;
  const fee = 200_000;
  const total = rewards + fee;

  const owner = await makeBrandOwner('قهوة الضحى');
  const member = await makeBrandMember(owner.orgId);
  const clipper = await makeClipper('approved', 'سلمان القصّاص');

  const problems = watchConsole(page);
  const cm = await visitor(browser);
  const fn = await visitor(browser);
  const cl = await visitor(browser, { viewport: { width: 360, height: 800 } });

  const status = ar.campaigns.status;
  const content = page.locator('#content');
  const itemOf = (on: Page, name: string) => on.locator('#content').getByRole('listitem').filter({ hasText: name });
  let path = '';
  let manager = { name: '' };

  await test.step('1. the client saves a draft', async () => {
    await signIn(page, owner.email);
    await page.goto('/brand/campaigns');
    await page.locator('main').getByRole('link', { name: ar.brandCampaigns.list.new }).first().click();
    await expect(page).toHaveURL(/\/brand\/campaigns\/new$/);
    await page.locator('input[name="title_ar"]').fill(title);
    await page.locator('input[name="platforms"][value="tiktok"]').check();
    await page.locator('input[name="platforms"][value="youtube"]').check();
    await page.locator('textarea[name="objective"]').fill('أن يعرف محبّو القهوة ببرنامجنا الصباحي.');
    await page.locator('input[name="requested_budget"]').fill(riyals(rewards));
    await page.getByRole('button', { name: ar.campaignParts.draft.create }).click();
    await expect(page).toHaveURL(/\/brand\/campaigns\/[0-9a-f-]{36}\?done=created$/);
    path = new URL(page.url()).pathname;
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(stateChip(page, status.draft)).toBeVisible();
    await expect(page.locator('main').getByRole('status').filter({ hasText: ar.brandCampaigns.page.done.created })).toBeVisible();
  });

  await test.step('2. it cannot be sent without footage', async () => {
    await press(page.locator('#send').getByRole('button', { name: ar.brandCampaigns.page.send.send }));
    const refusal = page.locator('#send').getByRole('alert');
    await expect(refusal).toContainText(ar.errors.CAMPAIGN_INCOMPLETE);
    await expect(refusal.getByRole('listitem')).toHaveText([ar.campaigns.missing.raw_content]);
    await expect(stateChip(page, status.draft)).toBeVisible();
  });

  await test.step('3. the client uploads a video and adds a link', async () => {
    const video = samples['video/mp4'];
    // The file is held on its way for as long as it takes to see the row say so.
    let letGo = () => {};
    const seen = new Promise<void>((resolve) => (letGo = resolve));
    const toStorage = '**/storage/v1/object/upload/sign/**';
    await page.route(toStorage, async (route) => {
      await seen;
      await route.continue();
    });
    const uploader = content.locator('form', { has: page.locator('input[type="file"]') });
    await uploader.locator('select[name="kind"]').selectOption('raw');
    await uploader.locator('input[name="title"]').fill(footage);
    await uploader.locator('input[type="file"]').setInputFiles(video);
    await press(uploader.getByRole('button', { name: ar.campaignParts.upload.submit }));
    const row = content.getByRole('group', { name: ar.campaignParts.upload.list }).getByRole('listitem').filter({ hasText: video.name });
    await expect(row.getByText(ar.campaignParts.upload.state.sending, { exact: true })).toBeVisible();
    letGo();
    await expect(row.getByText(ar.campaignParts.upload.state.added, { exact: true })).toBeVisible();
    await page.unroute(toStorage);

    const links = content.locator('form', { has: page.locator('input[name="asset_url"]') });
    await links.locator('input[name="asset_url"]').fill('https://example.com/brief/morning-show');
    await links.locator('select[name="asset_kind"]').selectOption('brief');
    await links.locator('input[name="asset_title"]').fill('الموجز');
    await press(links.getByRole('button', { name: ar.campaignParts.link.submit }));
    await expect(links.getByRole('status')).toContainText(ar.campaignParts.link.added);

    const addedBy = say('ar', 'campaignParts.content.addedBy', { person: owner.name, side: ar.campaigns.side.brand });
    for (const [name, kind] of [[footage, ar.campaigns.kind.raw], ['الموجز', ar.campaigns.kind.brief]] as const) {
      const item = itemOf(page, name);
      await expect(item).toContainText(addedBy);
      await expect(item.getByText(kind, { exact: true })).toBeVisible();
      await expect(item.getByRole('button', { name: ar.campaignParts.content.remove })).toBeVisible();
    }
  });

  await test.step('4. it is sent for review with the keyboard alone', async () => {
    await page.goto(path);
    await tabTo(page, page.locator('#send').getByRole('button', { name: ar.brandCampaigns.page.send.send }));
    await page.keyboard.press('Enter');
    await expect(stateChip(page, status.in_review)).toBeVisible();
    await expect(page.locator('#request form')).toHaveCount(0);
    await expect(itemOf(page, footage)).toBeVisible();
    await expect(page.getByRole('button', { name: ar.campaignParts.content.remove })).toHaveCount(0);
  });

  const note = 'اذكروا في الهدف المدينة التي تريدون الوصول إليها.';
  await test.step('5. the campaign manager finds it and returns it with a note', async () => {
    manager = await agencyMember(cm.page, ['campaign_manager'], 'سارة مديرة الحملات');
    await cm.page.goto('/admin/campaigns');
    await cm.page.getByRole('navigation', { name: ar.adminCampaigns.list.filter }).getByRole('link', { name: status.in_review, exact: true }).click();
    await expect(cm.page).toHaveURL(/\?status=in_review$/);
    await cm.page.getByRole('row').filter({ hasText: title }).getByRole('link').click();
    await expect(cm.page).toHaveURL(new RegExp(`${path.replace('/brand/', '/admin/')}$`));
    await expect(stateChip(cm.page, status.in_review)).toBeVisible();
    await press(cm.page.locator('#request').getByRole('button', { name: ar.adminCampaigns.page.request.return }));
    const dialog = cm.page.getByRole('dialog');
    await dialog.locator('textarea[name="reason"]').fill(note);
    await dialog.getByRole('button', { name: ar.adminCampaigns.page.request.returnYes }).click();
    await expect(dialog).toBeHidden();
    await expect(stateChip(cm.page, status.draft)).toBeVisible();
  });
  const adminPath = path.replace('/brand/', '/admin/');

  await test.step('6. the client reads the note, corrects the request and sends it again', async () => {
    await page.reload();
    await expect(stateChip(page, status.draft)).toBeVisible();
    await expect(page.getByRole('heading', { name: ar.brandCampaigns.page.notes.returned })).toBeVisible();
    await expect(page.locator('main').getByRole('blockquote').filter({ hasText: note }).first()).toBeVisible();
    await expect(page.locator('main').getByText(manager.name).first()).toBeVisible();
    const form = page.locator('#request form');
    await form.locator('textarea[name="objective"]').fill('أن يعرف محبّو القهوة في الرياض ببرنامجنا الصباحي.');
    await press(form.getByRole('button', { name: ar.campaignParts.draft.save }));
    await expect(form.getByRole('status')).toHaveText(ar.campaignParts.draft.saved);
    await press(page.locator('#send').getByRole('button', { name: ar.brandCampaigns.page.send.send }));
    await expect(stateChip(page, status.in_review)).toBeVisible();
    await expect(page.locator('#request')).toContainText('في الرياض');
  });

  await test.step('7. it cannot be approved without terms and instructions', async () => {
    await cm.page.goto(adminPath);
    const approval = cm.page.locator('#approval');
    await press(approval.getByRole('button', { name: ar.adminCampaigns.page.approval.approve }));
    await expect(approval.getByText(ar.adminCampaigns.page.approval.ask)).toBeFocused();
    await approval.getByRole('button', { name: ar.adminCampaigns.page.approval.yes }).click();
    await expect(approval.getByRole('alert')).toContainText(ar.errors.TERMS_INCOMPLETE);
    await expect(approval.getByRole('alert').getByRole('listitem')).toHaveText([ar.campaigns.missing.commercial_terms, ar.campaigns.missing.instructions]);
    await expect(stateChip(cm.page, status.in_review)).toBeVisible();
  });

  await test.step('8. the campaign manager sets the terms, publishes the instructions and approves', async () => {
    const terms = cm.page.locator('#terms');
    // Both rewards and the fee with a minimum: between them these choices use every figure but the fixed fee.
    await terms.locator('select[name="pricing_model"]').selectOption('hybrid');
    await terms.locator('select[name="fee_type"]').selectOption('percent_min');
    await expect(terms.locator('input[name="fee_fixed"]')).toBeHidden();
    const typed = {
      rate_per_1000: '5',
      fixed_reward: '20',
      rewards_budget: riyals(rewards),
      fee_percent: '20',
      fee_minimum: '500',
      min_views: '1000',
      clip_cap: '500',
      clipper_cap: '1500', // not the fee's figure: a clipper may read this one
      starts_on: inDays(0),
      ends_on: inDays(30),
      review_reserve_pct: '10',
      close_submissions_pct: '90',
      earning_window_days: '30',
      hold_days: '3',
    };
    for (const [name, value] of Object.entries(typed)) await terms.locator(`input[name="${name}"]`).fill(value);
    await terms.locator('input[name="client_can_review"]').check();
    await terms.locator('textarea[name="audience_rule"]').fill('حساب أغلب متابعيه من السعودية.');
    await press(terms.getByRole('button', { name: ar.adminCampaignDeal.terms.save }));
    await expect(terms.getByRole('status')).toHaveText(say('ar', 'adminCampaignDeal.terms.saved', { amount: `${formatAmount(fee)} ${ar.common.currency}` }));
    await expect(terms.locator('dl').first()).toContainText(formatAmount(fee));

    const instructions = cm.page.locator('#instructions');
    await instructions.locator('textarea[name="body_ar"]').fill('قصّ المقطع كما هو دون تغيير في كلام الضيف، واذكر اسم البرنامج.');
    await instructions.locator('textarea[name="body_en"]').fill('Cut the clip as it is, without changing what the guest says, and name the show.');
    await instructions.locator('input[name="hashtags"]').fill('#morning_coffee');
    await instructions.locator('input[name="disclosure"]').check();
    await press(instructions.getByRole('button', { name: say('ar', 'adminCampaignDeal.instructions.publish', { version: 1 }) }));
    await expect(instructions.getByRole('status')).toHaveText(say('ar', 'adminCampaignDeal.instructions.published', { version: 1 }));
    await expect(instructions.getByText(say('ar', 'campaignParts.instructions.version', { version: 1 }), { exact: true })).toBeVisible();

    const approval = cm.page.locator('#approval');
    await press(approval.getByRole('button', { name: ar.adminCampaigns.page.approval.approve }));
    await approval.getByRole('button', { name: ar.adminCampaigns.page.approval.yes }).click();
    await expect(stateChip(cm.page, status.approved)).toBeVisible();
  });

  await test.step('9. the client reads the terms and the funding in English', async () => {
    await page.reload();
    await page.getByRole('link', { name: ar.common.switchLanguage }).click();
    await expect(page).toHaveURL(new RegExp(`/en${path}$`));
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(stateChip(page, en.campaigns.status.approved)).toBeVisible();
    const terms = page.locator('#terms');
    await expect(terms).toContainText(formatAmount(rewards));
    await expect(terms.locator('input, select, textarea, button')).toHaveCount(0);
    const funding = page.locator('#funding');
    const due = funding.locator('dl').first();
    await expect(due).toContainText(en.brandCampaigns.page.funding.total);
    await expect(due).toContainText(formatAmount(total));
    await expect(due.getByText(en.common.simulated, { exact: true }).last()).toBeVisible();
    await expect(due).toContainText(en.campaigns.vatBase.undecided);
    // The client may still leave: the database allows it until the campaign runs.
    await expect(page.locator('#cancel').getByRole('button', { name: en.brandCampaigns.page.actions.cancel })).toBeVisible();
  });

  await test.step('10. a member without permissions reads, and is offered nothing', async () => {
    const other = await visitor(browser);
    await signIn(other.page, member.email);
    await other.page.goto(path);
    await expect(stateChip(other.page, status.approved)).toBeVisible();
    await expect(other.page.locator('#terms')).toContainText(formatAmount(rewards));
    await expect(other.page.locator('#activity').getByText(ar.campaigns.activity.created)).toBeVisible();
    for (const section of ['#funding', '#send', '#cancel', '#pause', '#request form', '#content form']) await expect(other.page.locator(section), section).toHaveCount(0);
    await expect(other.page.locator('main').getByRole('button')).toHaveCount(0);
    await expect(other.page.locator('main')).not.toContainText(formatAmount(total));
    expect(other.problems).toEqual([]);
    await other.page.context().close();
  });

  await test.step('11. finance records the payment and confirms the funding', async () => {
    await agencyMember(fn.page, ['finance'], 'ماجد من المالية');
    await fn.page.goto(adminPath);
    const funding = fn.page.locator('#funding');
    await funding.locator('input[name="amount"]').fill(riyals(total));
    await press(funding.getByRole('button', { name: ar.adminCampaignDeal.funding.record, exact: true }));
    await expect(funding.getByRole('status').filter({ hasText: ar.adminCampaignDeal.funding.recorded })).toBeVisible();
    const record = funding.getByRole('row').filter({ hasText: formatAmount(total) });
    await expect(record).toContainText(ar.campaigns.method.simulated);
    await expect(record).toContainText(ar.campaigns.record.pending);
    await press(funding.getByRole('button', { name: ar.adminCampaignDeal.funding.confirm }));
    await funding.getByRole('button', { name: ar.adminCampaignDeal.funding.confirmYes }).click();
    await expect(funding.getByRole('status').filter({ hasText: ar.adminCampaignDeal.funding.confirmed })).toBeVisible();
    await expect(record).toContainText(ar.campaigns.record.confirmed);
    await expect(funding.getByText(ar.campaigns.funding.funded, { exact: true })).toBeVisible();
    await expect(fn.page.getByRole('button', { name: ar.adminCampaigns.page.lifecycle.activate })).toHaveCount(0);
  });

  await test.step('12. the campaign manager activates it', async () => {
    await cm.page.reload();
    await press(cm.page.locator('#lifecycle').getByRole('button', { name: ar.adminCampaigns.page.lifecycle.activate }));
    await expect(stateChip(cm.page, status.active)).toBeVisible();
  });

  /** Neither what the client set aside nor what the agency takes may reach a clipper's page, shown or not. */
  const hidesTheMoney = async () => {
    const html = await cl.page.content();
    for (const amount of [rewards, fee, total]) {
      expect(html.includes(formatAmount(amount)), `the page holds ${formatAmount(amount)}`).toBe(false);
      expect(new RegExp(`\\b${amount}\\b`).test(html), `the page holds ${amount}`).toBe(false);
    }
  };

  await test.step('13. a clipper sees it on a phone: what a clip earns and a share of the budget', async () => {
    await signIn(cl.page, clipper.email);
    await cl.page.goto('/clipper/campaigns');
    const card = cl.page.getByRole('listitem').filter({ has: cl.page.getByRole('link', { name: title }) });
    await expect(card).toContainText(formatAmount(500));
    await expect(card).toContainText(formatAmount(2000));
    await expect(card.getByRole('progressbar', { name: ar.clipperCampaigns.card.budget })).toHaveAttribute('value', '100');
    await expect(card).toContainText(formatPercent(100, 'ar'));
    await hidesTheMoney();
  });

  await test.step('14. the clipper joins with the keyboard alone, after accepting the terms', async () => {
    await tabTo(cl.page, cl.page.getByRole('link', { name: title }));
    await cl.page.keyboard.press('Enter');
    await expect(cl.page.getByRole('heading', { level: 1 })).toHaveText(title);
    const join = cl.page.locator('#join');
    const accept = join.locator('input[name="accept_terms"]');
    const submit = join.getByRole('button', { name: ar.clipperCampaigns.page.join.submit });
    await tabTo(cl.page, submit);
    await cl.page.keyboard.press('Enter');
    await expect(join.getByText(ar.fieldErrors.accept_terms)).toBeVisible();
    await expect(accept).toBeFocused();
    await cl.page.keyboard.press('Space');
    await expect(accept).toBeChecked();
    await tabTo(cl.page, submit);
    await cl.page.keyboard.press('Enter');
    await expect(cl.page.locator('main').getByRole('status').filter({ hasText: say('ar', 'clipperCampaigns.page.join.done', { version: 1 }) })).toBeVisible();
    await expect(cl.page.locator('main').getByRole('status').filter({ hasText: ar.clipperCampaigns.page.state.joined.title })).toBeVisible();
    await expect(join).toHaveCount(0);
    await hidesTheMoney();
  });

  await test.step('15. the clipper downloads the footage', async () => {
    const started = cl.page.waitForEvent('download');
    await cl.page.getByRole('link', { name: `${ar.campaignParts.file.download} ${footage}` }).click();
    expect((await started).suggestedFilename()).toBe(`${footage}.mp4`);
  });

  await test.step('16. the agency sees who joined, the client only how many', async () => {
    await cm.page.reload();
    const row = cm.page.locator('#participants').getByRole('row').filter({ hasText: clipper.name });
    await expect(row).toContainText(ar.campaigns.participant.joined);
    await page.reload();
    await expect(page.locator('main').getByText(say('en', 'brandCampaigns.page.stage.clippers', { count: 1 }))).toBeVisible();
    expect((await page.content()).includes(clipper.name), "the clipper's name is in the client's page").toBe(false);
  });

  await test.step('17. a pause and its end are seen by all three', async () => {
    const reason = 'نراجع مادة الحلقة مع الضيف.';
    await press(cm.page.locator('#lifecycle').getByRole('button', { name: ar.adminCampaigns.page.lifecycle.pause }));
    const dialog = cm.page.getByRole('dialog');
    await dialog.locator('textarea[name="reason"]').fill(reason);
    await dialog.getByRole('button', { name: ar.adminCampaigns.page.lifecycle.pause }).click();
    await expect(stateChip(cm.page, status.paused)).toBeVisible();

    await page.goto(path);
    await expect(stateChip(page, status.paused)).toBeVisible();
    await expect(page.getByRole('heading', { name: ar.brandCampaigns.page.notes.paused })).toBeVisible();
    await expect(page.locator('main blockquote').filter({ hasText: reason }).first()).toBeVisible();
    await cl.page.reload();
    await expect(stateChip(cl.page, status.paused)).toBeVisible();
    await expect(cl.page.getByText(ar.clipperCampaigns.page.state.line.paused)).toBeVisible();
    // The reason is written for the client; a clipper is told only that the campaign is paused.
    expect((await cl.page.content()).includes(reason), "the reason is in the clipper's page").toBe(false);

    await press(cm.page.locator('#lifecycle').getByRole('button', { name: ar.adminCampaigns.page.lifecycle.resume }));
    await expect(stateChip(cm.page, status.active)).toBeVisible();
    await page.reload();
    await expect(stateChip(page, status.active)).toBeVisible();
    await cl.page.reload();
    await expect(stateChip(cl.page, status.active)).toBeVisible();
    await expect(cl.page.getByText(ar.clipperCampaigns.page.state.line.paused)).toHaveCount(0);
  });

  await test.step('18. an applicant is told where they stand, and shown no campaign', async () => {
    const applicant = await visitor(browser);
    await signIn(applicant.page, (await makeApplicant()).email);
    await applicant.page.goto('/clipper/campaigns');
    await expect(applicant.page.getByRole('heading', { name: ar.clipperCampaigns.standing.pending.title })).toBeVisible();
    await expect(applicant.page.getByRole('list', { name: ar.clipperCampaigns.list.campaigns })).toHaveCount(0);
    expect((await applicant.page.content()).includes(title), "the campaign is in the applicant's page").toBe(false);
    expect(applicant.problems).toEqual([]);
    await applicant.page.context().close();
  });

  expect(problems, "the client's pages").toEqual([]);
  expect(cm.problems, "the campaign manager's pages").toEqual([]);
  expect(fn.problems, "finance's pages").toEqual([]);
  expect(cl.problems, "the clipper's pages").toEqual([]);
});

test('a client cancels an approved campaign, and what was paid is theirs again', async ({ page, browser }) => {
  test.setTimeout(150_000);
  const title = 'إطلاق النادي الصيفي';
  const reason = 'تأجّل الإطلاق إلى الموسم القادم.';
  const owner = await clientWithOwner('مكتبة النخيل');
  const { campaignId } = await campaignAt('approved', { client: owner, title });
  const finance = await agencyPerson(['finance']);
  const { due } = await as<{ due: { total: number } }>(finance, 'campaign_funding', { p_campaign: campaignId });
  await as(finance, 'cmd_funding_record', { p_campaign: campaignId, p_amount: due.total, p_method: 'simulated', p_provider_ref: null, p_idempotency_key: randomUUID() });
  await as(finance, 'cmd_funding_confirm', { p_campaign: campaignId });

  const problems = watchConsole(page);
  const texts = ar.brandCampaigns.page;
  await signIn(page, owner.email);
  await page.goto(`/brand/campaigns/${campaignId}`);
  await expect(stateChip(page, ar.campaigns.status.approved)).toBeVisible();
  await expect(page.locator('#funding').getByText(ar.campaigns.funding.funded, { exact: true })).toBeVisible();

  await press(page.locator('#cancel').getByRole('button', { name: texts.actions.cancel }));
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText(texts.actions.cancelBody);
  await expect(dialog).toContainText(texts.actions.cancelFunded);
  await dialog.locator('textarea[name="reason"]').fill(reason);
  await dialog.getByRole('button', { name: texts.actions.cancel }).click();

  await expect(stateChip(page, ar.campaigns.status.cancelled)).toBeVisible();
  await expect(page.getByRole('heading', { name: texts.notes.cancelled })).toBeVisible();
  await expect(page.locator('main blockquote').filter({ hasText: reason }).first()).toBeVisible();
  await expect(page.locator('#funding')).toContainText(texts.funding.returned);
  await expect(page.locator('#funding dl').last()).toContainText(formatAmount(due.total));
  await expect(page.locator('#cancel')).toHaveCount(0);
  expect(problems).toEqual([]);

  // Finance reads the same balance on the agency's side.
  const agency = await visitor(browser);
  await agencyMember(agency.page, ['finance']);
  await agency.page.goto(`/admin/campaigns/${campaignId}`);
  await expect(stateChip(agency.page, ar.campaigns.status.cancelled)).toBeVisible();
  const funding = agency.page.locator('#funding');
  await expect(funding).toContainText(ar.adminCampaignDeal.settle.refunded);
  const balance = funding.locator('dl').last();
  await expect(balance).toContainText(ar.adminCampaignDeal.settle.refundable);
  await expect(balance).toContainText(formatAmount(due.total));
  await expect(funding.getByRole('button', { name: ar.adminCampaignDeal.settle.settle })).toHaveCount(0);
  expect(agency.problems).toEqual([]);
  await agency.page.context().close();
});
