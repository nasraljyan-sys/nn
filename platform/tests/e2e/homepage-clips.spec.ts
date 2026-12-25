// The real clips on the homepage: nothing of a platform's loads before the press, the press loads
// its official player, one clip plays at a time, and a clip that cannot play offers its post.
// The platforms themselves are stood in for here, so the test says nothing about their own pages:
// `npm run check:clips` asks them.
import path from 'node:path';
import type { Page } from '@playwright/test';
import { ar, expect, test, watchConsole } from './fixtures';

const player = /^https:\/\/www\.(youtube-nocookie\.com\/embed|tiktok\.com\/player\/v1)\//;
const text = ar.home.posted;

/** A player that answers in its platform's language, or reports the error of a clip that may not be embedded. */
async function standIns(page: Page, answer: 'plays' | 'fails' | 'silent' = 'plays'): Promise<string[]> {
  const asked: string[] = [];
  await page.route('**/_next/image**', (route) => route.fulfill({ path: path.join(import.meta.dirname, '..', '..', 'public', 'media', 'p01.jpg') }));
  await page.route(player, (route) => {
    asked.push(route.request().url());
    const youtube = route.request().url().includes('youtube');
    const say = youtube
      ? `JSON.stringify(${answer === 'fails' ? '{event:"onError",info:150}' : '{event:"infoDelivery",info:{playerState:1}}'})`
      : `{type:${answer === 'fails' ? '"onPlayerError"' : '"onPlayerReady"'},'x-tiktok-player':true}`;
    const script = answer === 'silent' ? '' : youtube ? `addEventListener('message', (e) => String(e.data).includes('listening') && parent.postMessage(${say}, '*'))` : `parent.postMessage(${say}, '*')`;
    return route.fulfill({ contentType: 'text/html', body: `<!doctype html><title>stand-in</title><body>player<script>${script}</script>` });
  });
  return asked;
}

/**
 * The clip in the middle of the row, once it stands still. While a card moves, the browser driver lines it up
 * with the edge of the screen before pressing, which slides the row to another clip.
 */
async function middleOfRow(page: Page) {
  await page.goto('/');
  const row = page.locator('#clips');
  const middle = row.locator('li[aria-current]');
  await row.scrollIntoViewIfNeeded();
  let before = '';
  await expect.poll(async () => { const now = JSON.stringify(await middle.boundingBox()); const still = now === before; before = now; return still; }, { intervals: [300] }).toBe(true);
  return { row, middle };
}

test('a clip in the row plays in its platform’s player, and only after the press', async ({ page }) => {
  const problems = watchConsole(page);
  const asked = await standIns(page);
  const { row, middle } = await middleOfRow(page);
  const play = middle.getByRole('button');
  await expect(play).toBeVisible();
  expect(asked).toEqual([]);

  await play.click();
  const frame = middle.locator('iframe');
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute('src', player);
  expect(asked).toHaveLength(1);
  // The creator's post stays one press away.
  await expect(middle.getByRole('link')).toHaveAttribute('href', /^https:\/\/www\.(youtube|tiktok)\.com\//);

  // Moving on puts the picture back, and stops the clip.
  await row.getByRole('button', { name: ar.home.clips.nextClip }).click();
  await expect(row.locator('iframe')).toHaveCount(0);
  await expect(row.locator('li[aria-current]').getByRole('button')).toBeVisible();
  expect(problems).toEqual([]);
});

test('a card of the moving band opens the same player in a window', async ({ page }) => {
  const problems = watchConsole(page);
  const asked = await standIns(page);
  await page.goto('/');
  const band = page.locator('#reel');
  await band.scrollIntoViewIfNeeded();
  await band.getByRole('button', { name: ar.home.hero.stopMoving }).click();
  await band.locator('li button:visible').nth(1).click();
  const dialog = page.getByRole('dialog', { name: text.examples });
  await expect(dialog.locator('iframe')).toHaveAttribute('src', player);
  await dialog.getByRole('button', { name: text.next }).click();
  await expect.poll(() => asked.length).toBe(2);
  await expect(dialog.locator('iframe')).toHaveCount(1);
  await dialog.getByRole('button', { name: ar.home.parts.close }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a clip its platform will not play here offers its post there', async ({ page }) => {
  await standIns(page, 'fails');
  const { middle } = await middleOfRow(page);
  await middle.getByRole('button').click();
  await expect(middle.getByText(text.failed)).toBeVisible();
  await expect(middle.locator('iframe')).toHaveCount(0);
  await expect(middle.getByRole('link', { name: text.watchThere })).toHaveAttribute('target', '_blank');
});

test('a player that stays silent is given the link beside it', async ({ page }) => {
  await standIns(page, 'silent');
  const { middle } = await middleOfRow(page);
  await middle.getByRole('button').click();
  await expect(middle.getByRole('link', { name: text.watchThere })).toBeVisible({ timeout: 12_000 });
  await expect(middle.locator('iframe')).toHaveCount(1);
});

test('on a phone a tap plays the clip in its card, inside the screen', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await standIns(page);
  const { middle } = await middleOfRow(page);
  await middle.getByRole('button').tap();
  const box = await middle.locator('iframe').boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  expect(box!.height).toBeGreaterThan(box!.width);
  await context.close();
});

test('the players are allowed on public pages and never inside the dashboards', async ({ request }) => {
  const frames = async (address: string) => /frame-src ([^;]+)/.exec((await request.get(address, { maxRedirects: 0 })).headers()['content-security-policy'] ?? '')?.[1];
  expect(await frames('/')).toContain('https://www.youtube-nocookie.com');
  expect(await frames('/en')).toBe(await frames('/'));
  for (const address of ['/admin', '/brand', '/en/clipper', '/account']) expect(await frames(address)).toBe("'none'");
});
