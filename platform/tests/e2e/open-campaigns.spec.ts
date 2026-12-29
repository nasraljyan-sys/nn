// A campaign of the platform, seen by everybody: what is said of it and what is not, the cover the
// agency chose for it, and that it is gone from the site with the campaign.
import type { Page } from '@playwright/test';
import { samples } from '../support/sample-files';
import { addFile, agencyMember, ar, as, campaignAt, clientWithOwner, en, expect, press, reachesTheSite, stackPool, test, visitor, watchConsole } from './fixtures';

const text = ar.market;
const parts = ar.campaignParts;
const cardOf = (page: Page, title: string) => page.locator('main article').filter({ hasText: title });

test('an open campaign is on the site with its cover, without its budget and its client, until it closes', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const mark = Date.now().toString(36);
  const title = `مقاطع القهوة ${mark}`;
  const client = await clientWithOwner(`محمصة ${mark}`, `Roastery ${mark}`);
  const { campaignId, people } = await campaignAt('active', { client, title, titleEn: `Coffee clips ${mark}`, category: 'مطاعم وطبخ', terms: { pricing_model: 'hybrid', fixed_reward: 2_500, rewards_budget: 1_234_500 } });
  await addFile(people.manager!, campaignId, samples['image/jpeg'], { kind: 'brand', title: 'صورة المحمصة' });
  await addFile(people.manager!, campaignId, samples['image/png'], { kind: 'brand', title: 'شعار المحمصة' });
  const { rows } = await stackPool().query<{ code: string; cover: string; other: string }>(
    `select c.code, max(f.id::text) filter (where f.mime = 'image/jpeg') as cover, max(f.id::text) filter (where f.mime = 'image/png') as other
       from public.campaigns c join public.campaign_assets a on a.campaign_id = c.id join public.files f on f.id = a.file_id where c.id = $1 group by c.code`, [campaignId]);
  const { code, cover, other } = rows[0]!;
  const address = `/campaigns/${code.toLowerCase()}`;
  const someone = await visitor(browser);

  await test.step('no picture of it is public until the agency says who allowed it', async () => {
    expect((await someone.page.request.get(`/api/covers/${cover}`)).status()).toBe(404);
    await agencyMember(page, ['campaign_manager']);
    await page.goto(`/admin/campaigns/${campaignId}`);
    const picture = page.locator('#content li').filter({ hasText: 'صورة المحمصة' });
    await press(picture.getByRole('button', { name: parts.cover.set }));
    const dialog = page.getByRole('dialog', { name: parts.cover.title });
    await dialog.getByRole('button', { name: parts.cover.confirm }).click();
    await expect(dialog).toContainText(ar.fieldErrors.cover_allowed_by);
    await dialog.getByLabel(parts.cover.allowedBy).fill('هدى صاحبة المحمصة');
    await dialog.getByRole('button', { name: parts.cover.confirm }).click();
    await expect(dialog).toBeHidden();
    await expect(picture).toContainText(parts.cover.chip);
    await expect(picture).toContainText('هدى صاحبة المحمصة');
  });

  await test.step('the picture opens for anybody, as a picture and nothing else; the others do not', async () => {
    const got = await someone.page.request.get(`/api/covers/${cover}`);
    expect(got.status()).toBe(200);
    expect(got.headers()).toMatchObject({ 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" });
    expect((await got.body()).equals(samples['image/jpeg'].buffer)).toBe(true);
    for (const wrong of [other, campaignId, 'x', `${cover}.jpg`]) expect((await someone.page.request.get(`/api/covers/${wrong}`)).status(), wrong).toBe(404);
    const small = await someone.page.request.get(`/_next/image?url=${encodeURIComponent(`/api/covers/${cover}`)}&w=640&q=75`);
    expect([small.status(), small.headers()['content-type']?.split('/')[0]]).toEqual([200, 'image']);
  });

  await test.step('the list shows it first, says what it is, and leads to its page', async () => {
    const { page: site } = someone;
    await reachesTheSite(async () => {
      await site.goto('/campaigns');
      await expect(cardOf(site, title)).toBeVisible({ timeout: 1_000 });
    });
    const card = cardOf(site, title);
    await expect(site.locator('main article').first()).toContainText(title);
    await expect(card).toContainText(text.open);
    await expect(card).not.toContainText(text.demo);
    await expect(card.getByText('5', { exact: true }).first()).toBeVisible();
    await expect(card).toContainText(text.plusClip.replace('{amount}', '25'));
    await expect(card).toContainText('100%');
    await expect(card.locator(`img[src*="${cover}"]`)).toBeVisible();
    await site.getByRole('searchbox').fill(mark);
    await expect(site.locator('main article')).toHaveCount(1);
    await card.getByRole('link', { name: text.details }).click();
    await expect(site).toHaveURL(new RegExp(`${address}$`));
    await expect(site.getByRole('heading', { level: 1, name: title })).toBeVisible();
  });

  await test.step('its page counts the reward, and says nothing of its budget or its client, even in its source', async () => {
    const { page: site } = someone;
    await expect(site.getByRole('heading', { name: text.page.afterTitle })).toBeVisible();
    await press(site.locator('main').getByRole('button', { name: '100,000' }).first());
    // 100,000 ÷ 1,000 × 5, and 25 for the accepted clip.
    await expect(site.locator('main')).toContainText('525');
    for (const path of ['/campaigns', address, `/en${address}`, '/']) {
      const source = await (await someone.page.request.get(path)).text();
      expect(source.includes(mark), path).toBe(true);
      for (const secret of ['12,345', '1234500', `محمصة ${mark}`, `Roastery ${mark}`, 'هدى صاحبة المحمصة', 'example.com/raw']) expect(source, `${secret} in ${path}`).not.toContain(secret);
    }
    await site.goto(`/en${address}`);
    await expect(site.getByRole('heading', { level: 1, name: `Coffee clips ${mark}` })).toBeVisible();
    await expect(site.locator('main')).toContainText(en.market.open);
    expect(someone.problems).toEqual([]);
  });

  await test.step('a permission taken back takes the picture away, and a pause takes the campaign away', async () => {
    const problems = watchConsole(page);
    const picture = page.locator('#content li').filter({ hasText: 'صورة المحمصة' });
    await press(picture.getByRole('button', { name: parts.cover.remove }));
    await picture.getByRole('button', { name: parts.cover.removeYes }).click();
    await expect(picture).not.toContainText(parts.cover.by.split(':')[0]!);
    expect((await someone.page.request.get(`/api/covers/${cover}`)).status()).toBe(404);
    await as(people.manager!, 'cmd_campaign_pause', { p_campaign: campaignId, p_reason: 'مراجعة المادة مع العميل' });
    // Whoever kept its link is told so, inside the site, and led to the ones that are open.
    expect((await someone.page.goto(address))?.status()).toBe(404);
    await expect(someone.page.getByRole('heading', { level: 1 })).toHaveText(text.page.gone.title);
    await someone.page.locator('main').getByRole('link', { name: text.page.all }).click();
    await expect(someone.page).toHaveURL(/\/campaigns$/);
    await reachesTheSite(async () => {
      await someone.page.goto('/campaigns');
      await expect(cardOf(someone.page, title)).toHaveCount(0, { timeout: 1_000 });
    });
    expect(problems).toEqual([]);
  });
});
