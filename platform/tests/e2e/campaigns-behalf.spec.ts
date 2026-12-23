// The agency runs a campaign for a client: it adds the client, invites its owner, writes the
// request on the client's behalf, and the client takes it from there — with every step under
// the name of whoever took it. Then the client is suspended and comes back.
// (docs/specs/TEST-PLAN.md, journey R5.)
import type { Page } from '@playwright/test';
import { samples } from '../support/sample-files';
import { agencyMember, ar, en, expect, followEmailLink, PASSWORD, press, say, stateChip, test, uniqueEmail, visitor, watchConsole } from './fixtures';

test('the agency creates a client and its campaign, and the client takes over', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const suffix = Date.now().toString().slice(-7);
  const client = `دار الرواية ${suffix}`;
  const clientEn = `Riwaya House ${suffix}`;
  const ownerName = 'عبير صاحبة الدار';
  const ownerEmail = uniqueEmail('first-owner');
  const firstTitle = `معرض الكتاب ${suffix}`;
  const secondTitle = `معرض الكتاب والقرّاء ${suffix}`;

  // The campaign manager is on `page`; the client's owner on their own.
  const problems = watchConsole(page);
  const own = await visitor(browser);
  const manager = await agencyMember(page, ['campaign_manager'], 'سارة مديرة الحملات');
  let clientPath = '';
  let campaignId = '';

  await test.step('1. the campaign manager adds the client', async () => {
    await page.goto('/admin/clients');
    const form = page.locator('#new form');
    await form.locator('input[name="name_ar"]').fill(client);
    await form.locator('input[name="name_en"]').fill(clientEn);
    await press(form.getByRole('button', { name: ar.adminClients.form.create }));
    await expect(page).toHaveURL(/\/admin\/clients\/[0-9a-f-]{36}\?done=created$/);
    clientPath = new URL(page.url()).pathname;
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(client);
    await expect(page.locator('main').getByRole('status').filter({ hasText: ar.adminClients.done.created })).toBeVisible();
  });

  let link = '';
  await test.step('2. and invites its first owner: the link is shown once', async () => {
    const team = page.locator('#team');
    await team.locator('form input[name="email"]').fill(ownerEmail);
    await team.locator('form input[name="roles"][value="brand_owner"]').check();
    await press(team.getByRole('button', { name: ar.team.inviteSubmit }));
    await expect(page.locator('#invite-link')).toBeVisible();
    link = await page.locator('#invite-link').inputValue();
    expect(link).toMatch(/\/invite\/[0-9a-f]{64}$/);
    await page.goto(clientPath);
    await expect(team.getByText(ownerEmail)).toBeVisible(); // still waiting, without its link
    await expect(page.locator('#invite-link')).toHaveCount(0);
  });

  await test.step('3. a new person accepts and owns the client', async () => {
    const started = Date.now();
    await own.page.goto(link);
    await expect(own.page.locator('input[name="email_shown"]')).toHaveValue(ownerEmail);
    await own.page.locator('input[name="full_name"]').fill(ownerName);
    await own.page.locator('input[name="password"]').fill(PASSWORD);
    await own.page.getByRole('button', { name: ar.auth.invite.createAccount }).click();
    await expect(own.page.getByRole('heading', { level: 1 })).toHaveText(ar.auth.checkEmail.signupTitle);
    await followEmailLink(own.page, ownerEmail, started);
    await expect(own.page).toHaveURL(/\/invite\/[0-9a-f]{64}$/);
    await own.page.locator('main form button[type="submit"]').click();
    await expect(own.page).toHaveURL(/\/brand$/);
    await own.page.goto('/brand/team');
    const me = own.page.getByRole('listitem').filter({ hasText: ownerEmail });
    await expect(me).toContainText(ar.roles.brand_owner);
    await own.page.goto('/brand/campaigns');
    await expect(own.page.getByRole('heading', { name: ar.brandCampaigns.list.stage.first })).toBeVisible();
    await expect(own.page.locator('main').getByRole('heading', { name: ar.brandCampaigns.list.empty.title })).toBeVisible();
    await expect(own.page.locator('main').getByRole('row')).toHaveCount(0);
  });

  const itemOf = (on: Page, name: string) => on.locator('#content').getByRole('listitem').filter({ hasText: name });
  const entryOf = (on: Page, text: string) => on.locator('#activity').getByRole('listitem').filter({ hasText: text });

  await test.step('4. the campaign manager writes the request for this client', async () => {
    await page.goto(clientPath);
    await page.locator('#campaigns').getByRole('link', { name: ar.adminClients.campaigns.new }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/campaigns/new\\?client=${clientPath.split('/').pop()}$`));
    await expect(page.locator('select[name="org_id"] option:checked')).toHaveText(client);
    await page.locator('input[name="title_ar"]').fill(firstTitle);
    await page.locator('input[name="platforms"][value="instagram"]').check();
    await page.locator('textarea[name="objective"]').fill('دعوة القرّاء إلى جناح الدار في المعرض.');
    await page.locator('input[name="requested_budget"]').fill('8,000');
    await press(page.getByRole('button', { name: ar.campaignParts.draft.create }));
    await expect(page).toHaveURL(/\/admin\/campaigns\/[0-9a-f-]{36}\?done=created$/);
    campaignId = new URL(page.url()).pathname.split('/').pop()!;
    await expect(stateChip(page, ar.campaigns.status.draft)).toBeVisible();

    const brief = samples['application/pdf'];
    const uploader = page.locator('#content form', { has: page.locator('input[type="file"]') });
    await uploader.locator('select[name="kind"]').selectOption('brief');
    await uploader.locator('input[name="title"]').fill('موجز المعرض');
    await uploader.locator('input[type="file"]').setInputFiles(brief);
    await press(uploader.getByRole('button', { name: ar.campaignParts.upload.submit }));
    const row = page.locator('#content').getByRole('group', { name: ar.campaignParts.upload.list }).getByRole('listitem').filter({ hasText: brief.name });
    await expect(row.getByText(ar.campaignParts.upload.state.added, { exact: true })).toBeVisible();

    const links = page.locator('#content form', { has: page.locator('input[name="asset_url"]') });
    await links.locator('input[name="asset_url"]').fill('https://example.com/raw/book-fair');
    await links.locator('select[name="asset_kind"]').selectOption('raw');
    await links.locator('input[name="asset_title"]').fill('لقاء الكاتب');
    await press(links.getByRole('button', { name: ar.campaignParts.link.submit }));
    await expect(links.getByRole('status')).toContainText(ar.campaignParts.link.added);

    const addedBy = say('ar', 'campaignParts.content.addedBy', { person: manager.name, side: ar.campaigns.side.agency });
    for (const name of ['موجز المعرض', 'لقاء الكاتب']) await expect(itemOf(page, name)).toContainText(addedBy);
  });

  await test.step('5. the owner finds it, and who made it', async () => {
    await own.page.reload();
    await own.page.getByRole('row').filter({ hasText: firstTitle }).getByRole('link').click();
    await expect(own.page).toHaveURL(new RegExp(`/brand/campaigns/${campaignId}$`));
    const created = entryOf(own.page, ar.campaigns.activity.created_on_behalf);
    await expect(created).toContainText(manager.name);
    await expect(created.getByText(ar.campaigns.side.agency, { exact: true })).toBeVisible();
    const addedBy = say('ar', 'campaignParts.content.addedBy', { person: manager.name, side: ar.campaigns.side.agency });
    for (const name of ['موجز المعرض', 'لقاء الكاتب']) await expect(itemOf(own.page, name)).toContainText(addedBy);
  });

  await test.step('6. the owner changes the title and sends the request', async () => {
    const form = own.page.locator('#request form');
    await form.locator('input[name="title_ar"]').fill(secondTitle);
    await press(form.getByRole('button', { name: ar.campaignParts.draft.save }));
    await expect(form.getByRole('status')).toHaveText(ar.campaignParts.draft.saved);
    await expect(own.page.getByRole('heading', { level: 1 })).toHaveText(secondTitle);
    await press(own.page.locator('#send').getByRole('button', { name: ar.brandCampaigns.page.send.send }));
    await expect(stateChip(own.page, ar.campaigns.status.in_review)).toBeVisible();
    for (const text of [ar.campaigns.activity.draft_updated, ar.campaigns.activity.state]) {
      const entry = entryOf(own.page, text);
      await expect(entry).toContainText(ownerName);
      await expect(entry.getByText(ar.campaigns.side.brand, { exact: true })).toBeVisible();
    }
  });

  await test.step('7. the same history in English', async () => {
    const arabic = await own.page.locator('#activity').getByRole('listitem').count();
    await own.page.getByRole('link', { name: ar.common.switchLanguage }).click();
    await expect(own.page).toHaveURL(new RegExp(`/en/brand/campaigns/${campaignId}$`));
    await expect(own.page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(own.page.locator('#activity').getByRole('listitem')).toHaveCount(arabic);
    for (const [text, person, side] of [
      [en.campaigns.activity.created_on_behalf, manager.name, en.campaigns.side.agency],
      [en.campaigns.activity.draft_updated, ownerName, en.campaigns.side.brand],
      [en.campaigns.activity.state, ownerName, en.campaigns.side.brand],
    ] as const) {
      const entry = entryOf(own.page, text);
      await expect(entry).toContainText(person);
      await expect(entry.getByText(side, { exact: true })).toBeVisible();
    }
  });

  await test.step('8. the campaign manager suspends the client', async () => {
    await page.goto(clientPath);
    await press(page.locator('#state').getByRole('button', { name: ar.adminClients.state.suspend }));
    const dialog = page.getByRole('dialog');
    await dialog.locator('textarea[name="reason"]').fill('طلب العميل إيقاف حسابه حتى نهاية الموسم.');
    await dialog.getByRole('button', { name: ar.adminClients.state.suspend }).click();
    await expect(stateChip(page, ar.campaigns.clientStatus.suspended)).toBeVisible();
    await expect(page.locator('#team')).toContainText(ar.adminClients.team.closed);
    await expect(page.locator('#team').getByRole('button', { name: ar.team.inviteSubmit })).toHaveCount(0);
  });

  await test.step('9. its owner is told so, by the name of the organisation', async () => {
    await own.page.goto('/brand/campaigns');
    await expect(own.page).toHaveURL(/\/account\/suspended$/);
    await expect(own.page.locator('main')).toContainText(say('ar', 'auth.suspended.orgBody', { org: client }));
    await expect(own.page.locator('main')).not.toContainText(secondTitle);
  });

  await test.step('10. reactivated, the client is back where it was', async () => {
    const state = page.locator('#state');
    await press(state.getByRole('button', { name: ar.adminClients.state.activate }));
    await expect(state.getByText(ar.adminClients.state.activateAsk)).toBeFocused();
    await state.getByRole('button', { name: ar.adminClients.state.activate }).click();
    await expect(stateChip(page, ar.campaigns.clientStatus.active)).toBeVisible();
    await expect(page.locator('#team').getByRole('button', { name: ar.team.inviteSubmit })).toBeVisible();
    await own.page.goto('/brand/campaigns');
    await expect(own.page).toHaveURL(/\/brand\/campaigns$/);
    const row = own.page.getByRole('row').filter({ hasText: secondTitle });
    await expect(row.getByText(ar.campaigns.status.in_review, { exact: true })).toBeVisible();
  });

  expect(problems, "the campaign manager's pages").toEqual([]);
  expect(own.problems, "the owner's pages").toEqual([]);
});
