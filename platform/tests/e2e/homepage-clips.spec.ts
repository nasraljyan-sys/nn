// The real clips on the homepage: what starts by itself has no sound and only runs in view, a press
// loads the platform's own player, one sound plays at a time, and a clip that cannot play keeps its
// picture and offers its post. The platforms themselves are stood in for here, so the test says
// nothing about their own pages: `npm run check:clips` asks them.
import type { Locator, Page } from '@playwright/test';
import { postedClips } from '../../lib/site/posted-clips';
import type { ClipPlatform } from '../../content/homepage-clips';
import { contentFields, fieldExamples } from '../../content/content-fields';
import { demoCampaigns } from '../../content/demo-campaigns';
import { readClipLink } from '../../lib/clips/link';
import { ar, expect, onlyDemoCampaigns, press, standInPreviews, test, watchConsole } from './fixtures';

const player = /^https:\/\/www\.(youtube-nocookie\.com\/embed|tiktok\.com\/player\/v1|instagram\.com\/reel\/[\w-]+\/embed)\//;
const text = ar.home.posted;
/** The play button of a clip begins with these words, and goes on with its title. */
const playClip = new RegExp(`^${text.play.split(':')[0]}`);
const platformOf = (url: string) => { const link = readClipLink(url); return link.ok ? link.platform : null; };
const clipId = (url: string) => { const link = readClipLink(url); return link.ok ? link.videoId : 'none'; };
const clips = postedClips('ar');

/** `hushes`: it plays, and stops when it is given sound, as some phones do. */
type Answer = 'plays' | 'hushes' | 'fails' | 'refuses' | 'silent';
/** Players that answer in their platform's language and note what they are told, in `heard`. */
async function standIns(page: Page, answer: Answer = 'plays'): Promise<string[]> {
  const asked: string[] = [];
  await page.route(player, (route) => {
    const url = route.request().url();
    asked.push(url);
    const youtube = url.includes('youtube');
    const plays = answer === 'plays' || answer === 'hushes';
    const news = youtube
      ? `JSON.stringify(${plays ? '{event:"infoDelivery",info:{playerState:1}}' : '{event:"onError",info:150}'})`
      : plays ? `{type:"onStateChange",value:1,'x-tiktok-player':true}` : `{type:"onPlayerError",value:{errorCode:${answer === 'refuses' ? 2005 : 1001}},'x-tiktok-player':true}`;
    const tells = answer !== 'silent' && !url.includes('instagram');
    const first = tells && !youtube ? `parent.postMessage(${news}, '*');` : '';
    const reply = tells && youtube ? `if (String(e.data).includes('listening')) parent.postMessage(${news}, '*');`
      : answer === 'hushes' ? `if (m.type === 'unMute') parent.postMessage({type:"onStateChange",value:2,'x-tiktok-player':true}, '*');` : '';
    const script = `window.heard = []; addEventListener('message', (e) => { let m = e.data; try { m = JSON.parse(m) } catch {} heard.push(m.func ?? m.type ?? m.event); ${reply} }); ${first}`;
    return route.fulfill({ contentType: 'text/html', body: `<!doctype html><title>stand-in</title><body>player<script>${script}</script>` });
  });
  return asked;
}
/** What a stand-in player has been told so far. */
const heard = async (frame: Locator): Promise<string[]> => {
  const inside = await (await frame.elementHandle())!.contentFrame();
  return inside!.evaluate(() => (window as unknown as { heard: string[] }).heard);
};

/** The clip of the clipper section's second step, for the first campaign whose clip is on this platform. */
async function clipOfStep(page: Page, platform: ClipPlatform) {
  await page.goto('/');
  const campaign = demoCampaigns.slice(0, 4).find((one) => platformOf(one.clips[0]!.url) === platform)!;
  const steps = page.locator('#earn');
  const stage = steps.getByRole('tabpanel');
  await press(stage.locator('label').filter({ hasText: campaign.creator.name.ar }));
  await stage.getByRole('button', { name: ar.market.earn.choose }).click();
  await expect(stage.getByText(ar.market.earn.realClip)).toBeVisible();
  // To the middle of the screen, where its turn comes.
  await stage.evaluate((el) => { const box = el.getBoundingClientRect(); scrollBy({ top: box.top - (innerHeight - box.height) / 2, behavior: 'instant' }); });
  return stage;
}
/** A visitor whose clips never start by themselves. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });

// The clipper section offers the first few campaigns: here the demo ones, whose clips these are.
test.beforeAll(({ request }) => onlyDemoCampaigns(request));

test('the clip of the second step starts by itself without sound, and rests while it is out of sight', async ({ page }) => {
  const problems = watchConsole(page);
  await standIns(page);
  for (const platform of ['tiktok', 'youtube'] as const) {
    const stage = await clipOfStep(page, platform);
    const frame = stage.locator('iframe');
    await expect(frame).toHaveAttribute('src', /[?&](muted|mute)=1(&|$)/);
    await expect(frame).toBeVisible();
    await expect.poll(async () => (await heard(frame)).filter((x) => x.startsWith('p')).at(-1)).toMatch(/^play/);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(async () => (await heard(frame)).filter((x) => x.startsWith('p')).at(-1)).toMatch(/^pause/);
    // The next step takes the player away with its clip.
    await stage.getByRole('button', { name: ar.market.earn.posted }).click();
    await expect(stage.locator('iframe')).toHaveCount(0);
  }
  expect(problems).toEqual([]);
});

test('cards of the moving band play without sound, and a press opens the clip with sound in a window', async ({ page }) => {
  const problems = watchConsole(page);
  await standIns(page);
  await page.goto('/');
  const band = page.locator('#reel');
  await band.scrollIntoViewIfNeeded();
  const moving = band.locator('iframe');
  await expect(moving.first()).toBeAttached({ timeout: 15_000 });
  await expect(moving.first()).toHaveAttribute('src', /tiktok\.com.*muted=1.*controls=0/);
  expect(await moving.count()).toBeLessThanOrEqual(2);
  // It is a picture for the eye only: one button, with one name.
  await expect(moving.first()).toHaveAttribute('tabindex', '-1');

  await band.getByRole('button', { name: ar.home.hero.stopMoving }).click();
  await band.locator('ul').first().locator('li button:visible').nth(1).evaluate((el) => (el as HTMLElement).click());
  const dialog = page.getByRole('dialog', { name: text.examples });
  await expect(dialog.locator('iframe')).toHaveAttribute('src', player);
  await expect(dialog.locator('iframe')).not.toHaveAttribute('src', /[?&](muted|mute)=1/);
  await expect.poll(async () => (await heard(moving.first())).at(-1)).toMatch(/^pause/); // the band waits behind the window
  await dialog.getByRole('button', { name: text.next }).click();
  await expect(dialog.locator('iframe')).toHaveCount(1);
  // TikTok's player starts silent after a press too, so the page asks it for the sound.
  await expect(dialog.locator('iframe')).toHaveAttribute('src', /tiktok\.com/);
  await expect.poll(() => heard(dialog.locator('iframe'))).toContain('unMute');
  await dialog.getByRole('button', { name: ar.home.parts.close }).click();
  await expect(dialog.locator('iframe')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a clip that its browser stops for its sound goes on without it', async ({ page }) => {
  await calm(page);
  await standIns(page, 'hushes');
  const stage = await clipOfStep(page, 'tiktok');
  await stage.getByRole('button', { name: playClip }).click();
  await expect.poll(async () => (await heard(stage.locator('iframe'))).join(' ')).toMatch(/unMute.* mute play$/);
});

test('the band moves under the hand, and a drag is not a press', async ({ page }) => {
  await standIns(page);
  await page.goto('/');
  const band = page.locator('#reel');
  await band.scrollIntoViewIfNeeded();
  await press(band.getByRole('button', { name: ar.home.hero.stopMoving }));
  const card = band.locator('ul').first().locator('li').nth(4);
  const from = (await card.boundingBox())!;
  const y = from.y + from.height / 3;
  await page.mouse.move(700, y);
  await page.mouse.down();
  for (let x = 700; x >= 500; x -= 20) await page.mouse.move(x, y);
  await page.waitForTimeout(150); // held still before letting go, so that it is not thrown
  await page.mouse.up();
  // The band is two equal rounds. When the first one runs out under the hand, the second one stands exactly in its place.
  const now = await band.locator('ul:has(button)').evaluateAll((rounds) => rounds.map((round) => round.children[4]!.getBoundingClientRect().x));
  expect(Math.min(...now.map((x) => Math.abs(from.x - 200 - x)))).toBeLessThan(25);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('nothing of a platform loads before a press for a visitor who asked for less motion or less data', async ({ page, context }) => {
  const asked = await standIns(page);
  await calm(page);
  const stage = await clipOfStep(page, 'tiktok');
  await page.waitForTimeout(2500);
  expect(asked).toEqual([]);
  await stage.getByRole('button', { name: playClip }).click();
  await expect(stage.locator('iframe')).toHaveAttribute('src', player);
  expect(asked).toHaveLength(1);
  expect(asked[0]).not.toContain('muted=1');

  const thrifty = await context.newPage();
  await thrifty.addInitScript(() => Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ saveData: true }) }));
  const then = await standIns(thrifty);
  await thrifty.goto('/');
  await thrifty.locator('#reel').scrollIntoViewIfNeeded();
  await thrifty.waitForTimeout(3000);
  expect(then).toEqual([]);
});

test('when TikTok plays nothing more here, the cards keep their pictures and ask it no further', async ({ page }) => {
  const problems = watchConsole(page);
  const asked = await standIns(page, 'refuses');
  await page.goto('/');
  const band = page.locator('#reel');
  await band.scrollIntoViewIfNeeded();
  await expect.poll(() => asked.length, { timeout: 15_000 }).toBeGreaterThan(0);
  await expect(band.locator('iframe')).toHaveCount(0);
  const after = asked.length;
  await page.waitForTimeout(3000);
  expect(asked.length).toBe(after);
  await expect(page.getByText(text.failed)).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a clip its platform will not play here offers its post there', async ({ page }) => {
  await standIns(page, 'fails');
  await calm(page);
  const stage = await clipOfStep(page, 'tiktok');
  await stage.getByRole('button', { name: playClip }).click();
  await expect(stage.getByText(text.failed)).toBeVisible();
  await expect(stage.locator('iframe')).toHaveCount(0);
  await expect(stage.getByRole('link', { name: text.watchThere })).toHaveAttribute('target', '_blank');
});

test('a player that stays silent is given the link beside it', async ({ page }) => {
  await standIns(page, 'silent');
  await calm(page);
  const stage = await clipOfStep(page, 'youtube');
  await stage.getByRole('button', { name: playClip }).click();
  await expect(stage.getByRole('link', { name: text.watchThere })).toBeVisible({ timeout: 12_000 });
  await expect(stage.locator('iframe')).toHaveCount(1);
});

test('an Instagram clip waits for a press, then plays in Instagram’s own embed and leaves with its step', async ({ page }) => {
  await standIns(page);
  const stage = await clipOfStep(page, 'instagram');
  await page.waitForTimeout(1500);
  await expect(stage.locator('iframe')).toHaveCount(0);
  await stage.getByRole('button', { name: playClip }).click();
  await expect(stage.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.instagram\.com\/reel\/[\w-]+\/embed\/$/);
  await stage.getByRole('button', { name: ar.market.earn.posted }).click();
  await expect(stage.locator('iframe[src*="instagram"]')).toHaveCount(0);
});

test('each of the nine fields opens its own real clip, and names its creator', async ({ page }) => {
  const asked = await standIns(page);
  await calm(page);
  await page.goto('/');
  const fields = page.locator('#fields');
  const dialog = page.getByRole('dialog', { name: text.examples });
  const buttons = fields.getByRole('list', { name: ar.market.kinds.label }).first().getByRole('button');
  await expect(buttons).toHaveCount(contentFields.length);
  for (const [i, field] of contentFields.entries()) {
    const { creator, title, url } = fieldExamples[field];
    await press(buttons.nth(i));
    await expect(dialog.getByRole('heading', { name: title.ar })).toBeVisible();
    await expect(dialog.getByText(creator.ar).first()).toBeVisible();
    await expect(dialog.getByRole('link', { name: text.watchThere })).toHaveAttribute('href', url);
    await expect(dialog.locator('iframe')).toHaveAttribute('src', new RegExp(clipId(url)));
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
  expect(new Set(asked).size).toBe(contentFields.length);
});

test('on a phone a tap plays the clip inside the screen', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await standInPreviews(context);
  const page = await context.newPage();
  await standIns(page);
  const stage = await clipOfStep(page, 'instagram');
  const inside = async (frame: Locator) => {
    const box = (await frame.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.height).toBeGreaterThan(box.width);
  };
  await stage.getByRole('button', { name: playClip }).tap();
  await inside(stage.locator('iframe'));
  await page.locator('#fields li button:visible').first().tap();
  await inside(page.getByRole('dialog', { name: text.examples }).locator('iframe'));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await context.close();
});

test('every card of the band names its field and its creator', async ({ page }) => {
  await standIns(page);
  await calm(page);
  await page.goto('/');
  const cards = page.locator('#reel ul').first().locator('li button');
  await expect(cards).toHaveCount(clips.length);
  for (const [i, clip] of clips.entries()) {
    await expect(cards.nth(i)).toContainText(ar.home.fields[clip.category]);
    await expect(cards.nth(i)).toContainText(clip.creator);
  }
});

test('the players are allowed on public pages and never inside the dashboards', async ({ request }) => {
  const frames = async (address: string) => /frame-src ([^;]+)/.exec((await request.get(address, { maxRedirects: 0 })).headers()['content-security-policy'] ?? '')?.[1];
  expect((await frames('/'))!.split(' ').sort()).toEqual(['https://www.instagram.com', 'https://www.tiktok.com', 'https://www.youtube-nocookie.com']);
  expect(await frames('/en')).toBe(await frames('/'));
  for (const address of ['/admin', '/brand', '/en/clipper', '/account']) expect(await frames(address)).toBe("'none'");
});
