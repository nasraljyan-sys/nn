// The demo campaigns, end to end: finding one, saving it, reading its page, trying to take part
// and working out a reward. None of it may reach the platform: nothing is written, nothing is sent.
// The creators' pictures and players are stood in for; `npm run check:clips` asks their platforms.
import type { Locator, Page } from '@playwright/test';
import { campaignFields, demoCampaigns } from '../../content/demo-campaigns';
import { ar, en, expect, onlyDemoCampaigns, press, standInPreviews, stackPool, test, watchConsole } from './fixtures';

const text = ar.market;
const riyals = (halalas: number) => (halalas / 100).toLocaleString('en-US');
const cards = (page: Page) => page.locator('main article');
const names = (page: Page) => cards(page).getByRole('heading', { level: 3 }).allInnerTexts();
const titles = (list: readonly (typeof demoCampaigns)[number][]) => list.map((one) => one.title.ar);
/** Requests that would change something somewhere. */
const writes = (page: Page): string[] => {
  const list: string[] = [];
  page.on('request', (request) => { if (request.method() !== 'GET') list.push(`${request.method()} ${request.url()}`); });
  return list;
};
const withoutPlayers = (page: Page) => page.route(/^https:\/\/www\.(youtube-nocookie|tiktok|instagram)\.com\//, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>stand-in</title>' }));
const figure = (place: Locator) => place.getByText(text.calc.reward, { exact: true }).locator('xpath=following::*[contains(@class,"sr-only")][1]');

test.beforeAll(({ request }) => onlyDemoCampaigns(request));
test.beforeEach(async ({ page }) => { await withoutPlayers(page); });

test.describe('the campaigns page', () => {
  test('shows the nine with their figures, every one of them labelled as a demo', async ({ page }) => {
    const problems = watchConsole(page);
    await page.goto('/campaigns');
    await expect(cards(page)).toHaveCount(9);
    for (const [i, one] of demoCampaigns.entries()) {
      const card = cards(page).nth(i);
      await expect(card).toContainText(text.demo);
      await expect(card).toContainText(one.creator.name.ar);
      await expect(card.getByRole('heading', { name: one.title.ar })).toBeVisible();
      for (const amount of [one.rate, one.total, one.remaining]) await expect(card.getByText(riyals(amount), { exact: true })).toBeVisible();
      await expect(card.getByRole('listitem')).toHaveCount(one.platforms.length);
      await expect(card.getByRole('link', { name: text.details })).toHaveAttribute('href', `/campaigns/${one.slug}`);
    }
    expect(problems).toEqual([]);
  });

  test('is searched, narrowed and put in order, and its address remembers how', async ({ page }) => {
    await page.goto('/campaigns');
    const search = page.getByRole('searchbox', { name: text.search });
    await press(search);
    await search.fill('ابو فله');
    await expect.poll(() => names(page)).toEqual(titles(demoCampaigns.filter((one) => one.id === 'demo-03')));
    await expect(page).toHaveURL(/\?q=/);
    await search.fill('');
    await expect(cards(page)).toHaveCount(9);

    await page.getByRole('button', { name: text.sort.reward }).click();
    await expect.poll(() => names(page)).toEqual(titles([...demoCampaigns].sort((a, b) => b.rate - a.rate)));
    await page.getByRole('button', { name: text.sort.remaining }).click();
    await expect.poll(() => names(page)).toEqual(titles([...demoCampaigns].sort((a, b) => b.remaining - a.remaining)));
    await page.getByRole('group', { name: text.platform }).getByRole('button').nth(3).click(); // Shorts
    await expect(cards(page)).toHaveCount(8);
    await expect(page.getByRole('status').filter({ hasText: '8' })).toBeVisible();

    // The address can be sent to somebody, who then sees the same. It follows the list, a moment later.
    await expect.poll(() => [...new URL(page.url()).searchParams]).toEqual([['platform', 'youtube'], ['sort', 'remaining']]);
    await page.reload();
    await expect(cards(page)).toHaveCount(8);
    expect(await names(page)).toEqual(titles(demoCampaigns.filter((one) => one.platforms.includes('youtube')).sort((a, b) => b.remaining - a.remaining)));

    // Nothing matches: it says so and leads back to all of them.
    await page.getByRole('group', { name: text.field }).getByRole('button').nth(1 + campaignFields.indexOf('food')).click();
    await expect(page.getByText(text.noneFound)).toBeVisible();
    await page.getByRole('button', { name: text.showAll }).click();
    await expect(cards(page)).toHaveCount(9);
    await expect(page).toHaveURL(/\/campaigns$/);
  });

  test('keeps the saved ones in this browser, on every page and after a reload', async ({ page }) => {
    const sent = writes(page);
    const [first, second] = [demoCampaigns[1]!, demoCampaigns[4]!];
    const save = (title: string) => page.getByRole('button', { name: text.saveNamed.replace('{title}', title) }).first();
    await page.goto('/campaigns');
    await page.getByRole('button', { name: text.savedOnly }).click();
    await expect(page.getByText(text.noneSaved)).toBeVisible();
    await page.getByRole('button', { name: text.showAll }).click();
    for (const one of [first, second]) await save(one.title.ar).click();
    await expect(save(first.title.ar)).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: text.savedOnly }).click();
    await expect.poll(() => names(page)).toEqual(titles([first, second]));

    await page.goto(`/campaigns/${first.slug}`);
    await expect(save(first.title.ar)).toHaveAttribute('aria-pressed', 'true');
    await press(save(first.title.ar));
    await page.goto('/campaigns?saved=1');
    await expect.poll(() => names(page)).toEqual(titles([second]));
    expect(sent).toEqual([]);
  });

  test('plays a creator’s clip in a window without leaving the list', async ({ page }) => {
    await page.goto('/campaigns');
    const one = demoCampaigns[0]!;
    await press(page.getByRole('button', { name: text.watchNamed.replace('{creator}', one.creator.name.ar) }));
    const dialog = page.getByRole('dialog', { name: ar.home.posted.examples });
    await expect(dialog.locator('iframe')).toHaveAttribute('src', /tiktok\.com\/player/);
    await expect(dialog.getByRole('link', { name: ar.home.posted.watchThere })).toHaveAttribute('href', one.clips[0]!.url);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/\/campaigns$/);
  });
});

test.describe('the page of a campaign', () => {
  test('each of the nine has its own, with its own words and figures', async ({ page }) => {
    test.setTimeout(120_000);
    const problems = watchConsole(page);
    for (const [i, one] of demoCampaigns.entries()) {
      const answer = await page.goto(`/campaigns/${one.slug}`);
      expect(answer!.status(), one.slug).toBe(200);
      const main = page.locator('main');
      await expect(main.getByRole('heading', { level: 1 })).toHaveText(one.title.ar);
      await expect(main.getByText(text.demo).first()).toBeVisible();
      for (const amount of [one.rate, one.total, one.remaining]) await expect(main.getByText(riyals(amount), { exact: true }).first()).toBeVisible();
      for (const own of [one.about, ...one.moments, ...one.requirements, ...one.avoid, ...one.publishing, ...one.questions.map(({ q }) => q)]) await expect(main.getByText(own.ar).first()).toBeAttached();
      await expect(main.getByRole('list', { name: text.page.examples }).getByRole('button')).toHaveCount(one.clips.length);
      for (const { url } of one.creator.accounts) await expect(main.locator(`a[href="${url}"]`).first()).toBeAttached();
      await expect(main.locator('a[href="/join/clipper"]').first()).toBeAttached();
      const after = demoCampaigns[(i + 1) % demoCampaigns.length]!;
      await expect(main.locator(`a[href="/campaigns/${after.slug}"]`).first()).toBeAttached();
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    }
    expect(problems).toEqual([]);
  });

  test('taking part can be tried to the end, and nothing is sent or stored', async ({ page }) => {
    const count = async () => (await stackPool().query('select (select count(*) from public.clips) + (select count(*) from public.inquiries) as n')).rows[0].n;
    const before = await count();
    const sent = writes(page);
    const one = demoCampaigns[3]!; // no Shorts here
    await page.goto(`/campaigns/${one.slug}`);
    await press(page.getByRole('button', { name: text.try.title }).first());
    const dialog = page.getByRole('dialog', { name: text.try.title });
    await expect(dialog.getByText(text.demo)).toBeVisible();

    const agree = dialog.getByRole('button', { name: text.try.terms.go });
    await expect(agree).toBeDisabled();
    for (const term of one.requirements.slice(0, 3)) await dialog.getByText(term.ar).click();
    await agree.click();
    await dialog.getByText(one.moments[1]!.ar).click();
    await dialog.getByRole('button', { name: text.try.clip.go }).click();

    const link = dialog.getByRole('textbox');
    for (const [typed, problem] of [['laqta', text.try.link.wrong], ['https://www.youtube.com/shorts/iCAs6uhH2Z8', text.try.link.elsewhere]] as const) {
      await link.fill(typed);
      await dialog.getByRole('button', { name: text.try.link.go }).click();
      await expect(dialog.getByRole('alert')).toHaveText(problem);
    }
    await dialog.getByRole('button', { name: text.try.link.sample }).click();
    await dialog.getByRole('button', { name: text.try.link.go }).click();
    await expect(dialog.getByText(text.try.result.nothing)).toBeVisible();
    // It starts from 50,000 views at 5 riyals.
    await expect(figure(dialog)).toHaveText('250');
    await dialog.getByRole('slider').press('End');
    await expect(figure(dialog)).toHaveText('5,000');
    expect(sent).toEqual([]);
    expect(await count()).toBe(before);

    // The real way in is a page of its own.
    await dialog.getByRole('link', { name: text.register }).click();
    await expect(page).toHaveURL(/\/join\/clipper$/);
    await page.locator('main a[href="/signup/clipper"]').click();
    await expect(page.locator('main form')).toBeVisible();
  });

  test('an address that is no campaign answers so, and the old example leads to the list', async ({ page, request }) => {
    expect((await request.get('/campaigns/no-such-campaign')).status()).toBe(404);
    await page.goto('/example-campaign');
    await expect(page).toHaveURL(/\/campaigns$/);
    await page.goto('/en/example-campaign');
    await expect(page).toHaveURL(/\/en\/campaigns$/);
  });
});

test.describe('the homepage', () => {
  test('works out the reward for the campaign and the views that are chosen', async ({ page }) => {
    const sent = writes(page);
    await page.goto('/');
    const box = page.locator('#calculator');
    await press(box.locator('label').filter({ hasText: 'بندريتا' })); // 8 riyals
    for (const [views, reward] of [['10,000', '80'], ['50,000', '400'], ['100,000', '800'], ['500,000', '4,000'], ['1,000,000', '8,000']] as const) {
      await box.getByRole('button', { name: views, exact: true }).click();
      await expect(figure(box)).toHaveText(reward);
      await expect(box.getByRole('status')).toHaveText(views);
    }
    await box.locator('label').filter({ hasText: 'أبو جوليا' }).click(); // 5 riyals, the same views
    await expect(figure(box)).toHaveText('5,000');
    await box.getByRole('slider').press('Home');
    await expect(figure(box)).toHaveText('0');
    await expect(box.getByText(text.calc.estimate)).toBeVisible();
    // The steps above follow the same choice.
    await expect(page.locator('#earn').getByRole('radio', { name: 'أبو جوليا' })).toBeChecked();
    expect(sent).toEqual([]);
  });

  test('leads both of its visitors where they are going, and has dropped the three old sections', async ({ page }) => {
    const problems = watchConsole(page);
    await page.goto('/');
    const main = page.locator('main');
    await expect(main.locator('a[href="/join/advertiser"]').first()).toBeVisible();
    await expect(main.locator('a[href="/join/clipper"]').first()).toBeVisible();
    await expect(cards(page)).toHaveCount(6);
    await page.locator('#campaigns').getByRole('button', { name: text.sort.reward }).click();
    await expect.poll(() => names(page)).toEqual(titles([...demoCampaigns].sort((a, b) => b.rate - a.rate).slice(0, 6)));
    await expect(page.locator('#campaigns').getByRole('link', { name: text.allCampaigns.replace('{count}', '9') })).toHaveAttribute('href', '/campaigns?sort=reward');
    const all = await page.locator('body').innerText();
    for (const gone of ['لماذا يختار المعلنون', 'كيف نحمي علامتك', 'السعر تحدده المشاهدات']) expect(all).not.toContain(gone);
    // Every place on the page that a link points to is there.
    const lost = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')].filter((a) => a.pathname === location.pathname && a.hash.length > 1 && !document.getElementById(decodeURIComponent(a.hash.slice(1)))).map((a) => a.hash));
    expect(lost).toEqual([]);
    expect(problems).toEqual([]);
  });

  test('walks through the clipper’s three steps with the keyboard', async ({ page }) => {
    await page.goto('/');
    const steps = page.locator('#earn').getByRole('tab');
    await press(steps.first());
    await page.keyboard.press('ArrowDown');
    await expect(steps.nth(1)).toBeFocused();
    await expect(steps.nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('#earn').getByText(text.earn.realClip)).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('#earn').getByText(text.earn.inPanel)).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(steps.first()).toBeFocused();
  });
});

test('on a phone, in English, a campaign is found, opened and tried within the screen', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await standInPreviews(context);
  const page = await context.newPage();
  await withoutPlayers(page);
  const problems = watchConsole(page);
  const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.goto('/en');
  await fits();
  await page.goto('/en/campaigns');
  await fits();
  const one = demoCampaigns[4]!;
  await press(page.getByRole('searchbox', { name: en.market.search }));
  await page.getByRole('searchbox', { name: en.market.search }).fill('hattab');
  await expect(cards(page)).toHaveCount(1);
  await cards(page).getByRole('link', { name: en.market.details }).tap();
  await expect(page).toHaveURL(new RegExp(`/en/campaigns/${one.slug}$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(one.title.en);
  await fits();
  await press(page.getByRole('button', { name: en.market.try.short }).first());
  const dialog = page.getByRole('dialog', { name: en.market.try.title });
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(375);
  expect(problems).toEqual([]);
  await context.close();
});
