// The closed trial (decision D16): a copy of the application that has a trial code, as the hosted one
// will. Nobody sees a page before giving the code, and a link in an email still leads where it should.
import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { ar, en, expect, press, test, watchConsole } from './fixtures';

const PORT = 3105;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const CODE = 'Laqta-trial-7';
const text = ar.auth.trial;

let app: ChildProcess;
test.beforeAll(async ({ request }) => {
  const root = path.join(import.meta.dirname, '..', '..');
  app = spawn(path.join(root, 'node_modules', '.bin', 'next'), ['start', '-p', String(PORT)], { cwd: root, env: { ...process.env, APP_ORIGIN: ORIGIN, TRIAL_CODE: CODE }, stdio: 'ignore', detached: true });
  await expect(async () => expect((await request.get(`${ORIGIN}/login`)).status()).toBe(200)).toPass({ timeout: 40_000 });
});
test.afterAll(() => { if (app.pid) process.kill(-app.pid); });

test('no page is seen before the code, and the code leads to the page that was asked for', async ({ page }) => {
  const problems = watchConsole(page);
  const answer = await page.goto(`${ORIGIN}/campaigns?sort=reward`);
  expect(answer!.headers()['x-robots-tag']).toContain('noindex');
  await expect(page.getByRole('heading', { level: 1, name: text.title })).toBeVisible();
  await expect(page).toHaveURL(`${ORIGIN}/campaigns?sort=reward`);
  // Nothing of the page behind the door is in what was sent.
  expect(await answer!.text()).not.toContain('/campaigns/drb7h-stream-moments');
  for (const path of ['/', '/en', '/login', '/admin', '/clippers']) {
    expect((await (await page.request.get(`${ORIGIN}${path}`)).text()).includes(path === '/en' ? en.auth.trial.title : text.title), path).toBe(true);
  }

  const code = page.getByLabel(text.code);
  const enter = page.getByRole('button', { name: text.submit });
  await code.fill('laqta-trial-8');
  await press(enter);
  await expect(page.getByText(ar.errors.TRIAL_CODE_WRONG)).toBeVisible();
  // As a phone writes it: a capital letter, and an Arabic digit.
  await code.fill('LAQTA-trial-\u0667');
  await enter.click();
  await expect(page.locator('main article').first()).toBeVisible();
  await expect(page).toHaveURL(`${ORIGIN}/campaigns?sort=reward`);

  // The browser remembers it, on every page and after a reload.
  await page.reload();
  await expect(page.locator('main article').first()).toBeVisible();
  await page.goto(`${ORIGIN}/en`);
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(en.auth.trial.title);
  expect((await page.goto(`${ORIGIN}/enter`))!.status()).toBe(404);
  expect(problems.filter((problem) => !problem.includes('404'))).toEqual([]);
});

test('a link from an email goes on to its own page after the code', async ({ page }) => {
  await page.goto(`${ORIGIN}/en/auth/confirm?token_hash=abc&type=signup`);
  await expect(page.getByRole('heading', { level: 1, name: en.auth.trial.title })).toBeVisible();
  await page.getByLabel(en.auth.trial.code).fill(CODE);
  await press(page.getByRole('button', { name: en.auth.trial.submit }));
  await expect(page.getByRole('heading', { level: 1, name: en.auth.trial.title })).toBeHidden();
  await expect(page).toHaveURL(`${ORIGIN}/en/auth/confirm?token_hash=abc&type=signup`);
});

for (const [locale, title] of [['ar', text.title], ['en', en.auth.trial.title]] as const) {
  test(`the door is sound at every width (${locale})`, async ({ page }) => {
    await page.goto(`${ORIGIN}${locale === 'en' ? '/en' : '/'}`);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
  });
}
