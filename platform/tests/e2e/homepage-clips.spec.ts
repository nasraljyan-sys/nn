// The real clips on the homepage: what starts by itself has no sound and only runs in view, a press
// loads the platform's own player, one sound plays at a time, and a clip that cannot play keeps its
// picture and offers its post. The platforms themselves are stood in for here, so the test says
// nothing about their own pages: `npm run check:clips` asks them.
import type { Locator, Page } from '@playwright/test';
import { postedClips } from '../../lib/site/posted-clips';
import type { ClipPlatform } from '../../content/homepage-clips';
import { ar, expect, press, standInPreviews, test, watchConsole } from './fixtures';

const player = /^https:\/\/www\.(youtube-nocookie\.com\/embed|tiktok\.com\/player\/v1|instagram\.com\/reel\/[\w-]+\/embed)\//;
const text = ar.home.posted;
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

/** The clip in the middle of the row, once a clip of this platform stands there still. */
async function middleOfRow(page: Page, platform: ClipPlatform) {
  await page.goto('/');
  const row = page.locator('#clips');
  const middle = row.locator('li[aria-current]');
  await row.scrollIntoViewIfNeeded();
  await page.locator('#clips ul').evaluate((el) => { const box = el.getBoundingClientRect(); scrollBy({ top: box.top - (innerHeight - box.height) / 2, behavior: 'instant' }); });
  const settled = async () => { let before = ''; await expect.poll(async () => { const now = JSON.stringify(await middle.boundingBox()); const still = now === before; before = now; return still; }, { intervals: [250] }).toBe(true); };
  await settled();
  const host = { tiktok: 'tiktok.com', youtube: 'youtube.com', instagram: 'instagram.com' }[platform];
  const next = row.getByRole('button', { name: ar.home.clips.nextClip }), previous = row.getByRole('button', { name: ar.home.clips.previousClip });
  while ((await previous.getAttribute('aria-disabled')) !== 'true') { await press(previous); await settled(); }
  while (!(await middle.getByRole('link').first().getAttribute('href'))!.includes(host)) { await press(next); await settled(); }
  return { row, middle };
}
/** A visitor whose clips never start by themselves. */
const calm = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' });

test('the middle clip of the row starts by itself without sound, and its sound is one press away', async ({ page }) => {
  const problems = watchConsole(page);
  await standIns(page);
  for (const platform of ['tiktok', 'youtube'] as const) {
    const { row, middle } = await middleOfRow(page, platform);
    const frame = middle.locator('iframe');
    await expect(frame).toHaveAttribute('src', /[?&](muted|mute)=1(&|$)/);
    await expect(frame).toBeVisible();
    await middle.getByRole('button', { name: ar.home.clips.soundOn }).click();
    await expect.poll(() => heard(frame)).toContain('unMute');
    await expect(middle.getByRole('button', { name: ar.home.clips.soundOff })).toBeVisible();
    // Out of sight it is told to stop, and back in sight to go on.
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect.poll(async () => (await heard(frame)).filter((x) => x.startsWith('p')).at(-1)).toMatch(/^pause/);
    // The next clip takes the turn, and there is never a second player in the row.
    await page.locator('#clips ul').scrollIntoViewIfNeeded();
    await row.getByRole('button', { name: ar.home.clips.nextClip }).click();
    await expect.poll(() => row.locator('iframe').count()).toBeLessThanOrEqual(1);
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
  const { middle } = await middleOfRow(page, 'tiktok');
  await press(middle.getByRole('button'));
  await expect.poll(async () => (await heard(middle.locator('iframe'))).join(' ')).toMatch(/unMute.* mute play$/);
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
  const now = await band.locator('ul').evaluateAll((rounds) => rounds.map((round) => round.children[4]!.getBoundingClientRect().x));
  expect(Math.min(...now.map((x) => Math.abs(from.x - 200 - x)))).toBeLessThan(25);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('nothing of a platform loads before a press for a visitor who asked for less motion or less data', async ({ page, context }) => {
  const asked = await standIns(page);
  await calm(page);
  const { middle } = await middleOfRow(page, 'tiktok');
  await page.waitForTimeout(2500);
  expect(asked).toEqual([]);
  await press(middle.getByRole('button'));
  await expect(middle.locator('iframe')).toHaveAttribute('src', player);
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
  const { middle } = await middleOfRow(page, 'tiktok');
  await press(middle.getByRole('button'));
  await expect(middle.getByText(text.failed)).toBeVisible();
  await expect(middle.locator('iframe')).toHaveCount(0);
  await expect(middle.getByRole('link', { name: text.watchThere })).toHaveAttribute('target', '_blank');
});

test('a player that stays silent is given the link beside it', async ({ page }) => {
  await standIns(page, 'silent');
  await calm(page);
  const { middle } = await middleOfRow(page, 'youtube');
  await press(middle.getByRole('button'));
  await expect(middle.getByRole('link', { name: text.watchThere })).toBeVisible({ timeout: 12_000 });
  await expect(middle.locator('iframe')).toHaveCount(1);
});

test('an Instagram clip waits for a press, then plays in Instagram’s own embed and leaves with its turn', async ({ page }) => {
  await standIns(page);
  const { row, middle } = await middleOfRow(page, 'instagram');
  await page.waitForTimeout(1500);
  await expect(middle.locator('iframe')).toHaveCount(0);
  await middle.getByRole('button').click();
  await expect(middle.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.instagram\.com\/reel\/[\w-]+\/embed\/$/);
  await row.getByRole('button', { name: ar.home.clips.nextClip }).click();
  await expect(row.locator('iframe[src*="instagram"]')).toHaveCount(0);
});

test('on a phone a tap plays the clip in its card, inside the screen', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await standInPreviews(context);
  const page = await context.newPage();
  await standIns(page);
  const { middle } = await middleOfRow(page, 'instagram');
  await middle.getByRole('button').tap();
  const box = await middle.locator('iframe').boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  expect(box!.height).toBeGreaterThan(box!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await context.close();
});

test('every card names its field, its creator and its platform, and links to the post', async ({ page }) => {
  await standIns(page);
  await calm(page);
  await page.goto('/');
  const cards = page.locator('#reel ul').first().locator('li button');
  await expect(cards).toHaveCount(clips.length);
  for (const [i, clip] of clips.entries()) {
    await expect(cards.nth(i)).toContainText(ar.home.fields[clip.category]);
    await expect(cards.nth(i)).toContainText(clip.creator);
  }
  // The row has one clip from every field.
  const row = page.locator('#clips li');
  await expect(row).toHaveCount(new Set(clips.map((clip) => clip.category)).size);
  for (const link of await row.getByRole('link').all()) await expect(link).toHaveAttribute('href', /^https:\/\/www\.(tiktok|instagram|youtube)\.com\//);
});

test('the players are allowed on public pages and never inside the dashboards', async ({ request }) => {
  const frames = async (address: string) => /frame-src ([^;]+)/.exec((await request.get(address, { maxRedirects: 0 })).headers()['content-security-policy'] ?? '')?.[1];
  expect((await frames('/'))!.split(' ').sort()).toEqual(['https://www.instagram.com', 'https://www.tiktok.com', 'https://www.youtube-nocookie.com']);
  expect(await frames('/en')).toBe(await frames('/'));
  for (const address of ['/admin', '/brand', '/en/clipper', '/account']) expect(await frames(address)).toBe("'none'");
});
