// What the browser journeys share: a visitor with their own network address, people
// created directly in the database when the journey is not about creating them, the
// mail catcher, and authenticator codes.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { test as base, expect, type APIRequestContext, type Browser, type BrowserContext, type BrowserContextOptions, type Locator, type Page } from '@playwright/test';
import { createTranslator } from 'next-intl';
import { demoCampaigns } from '../../content/demo-campaigns';
import { createAccount, latestEmail, PASSWORD, stackPool } from '../support/stack';
import { totp } from '../support/totp';

export { expect, PASSWORD, latestEmail, stackPool };
/** Campaigns already in a given state, for the tests that are not about getting there. */
export * from '../support/campaign-world';

/** (198.18.0.0/15 is reserved for testing.) */
const newAddress = (): string => {
  const part = () => Math.floor(Math.random() * 254) + 1;
  return `198.18.${part()}.${part()}`;
};

/** The published clips' preview pictures come from their platform; here one of our own files stands in for them, so no test depends on it. */
export const standInPreviews = (target: BrowserContext | Page): Promise<unknown> =>
  target.route('**/_next/image**', (route) => route.fulfill({ path: path.join(import.meta.dirname, '..', '..', 'public', 'media', 'm-overview-ar.webp') }));

export const test = base.extend<{ visitorAddress: string }>({
  // Each test is a different visitor: request limits are counted per address, and every
  // journey here would otherwise share 127.0.0.1.
  visitorAddress: async ({}, provide) => provide(newAddress()),
  context: async ({ context, visitorAddress }, provide) => {
    await context.setExtraHTTPHeaders({ 'x-forwarded-for': `${visitorAddress}, 10.0.0.1` });
    await standInPreviews(context);
    await provide(context);
  },
});

export const uniqueEmail = (label: string): string => `${label}-${randomUUID().slice(0, 8)}@example.test`;

export interface Person {
  id: string;
  email: string;
  name: string;
}

async function person(label: string, name: string, profile = true): Promise<Person> {
  const email = uniqueEmail(label);
  const id = await createAccount(email);
  if (profile) await stackPool().query('insert into public.profiles (id, full_name) values ($1, $2)', [id, name]);
  return { id, email, name };
}

export async function makeBrandOwner(orgName = 'علامة الاختبار'): Promise<Person & { orgId: string }> {
  const owner = await person('brand', 'نورة المالكة');
  const { rows } = await stackPool().query(
    `insert into public.organizations (type, name_ar, name_en) values ('brand', $1, 'Test Brand') returning id`,
    [orgName],
  );
  await stackPool().query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [owner.id, rows[0].id]);
  return { ...owner, orgId: rows[0].id };
}

/** A member of a client with exactly these permissions; none, unless they are given. */
export async function makeBrandMember(orgId: string, permissions: Array<'request_campaign' | 'review_clips' | 'view_billing' | 'manage_team'> = []): Promise<Person> {
  const member = await person('member', 'خالد العضو');
  await stackPool().query(`insert into public.memberships (user_id, org_id, roles, permissions) values ($1, $2, '{brand_member}', $3)`, [
    member.id,
    orgId,
    JSON.stringify(Object.fromEntries(permissions.map((permission) => [permission, true]))),
  ]);
  return member;
}

export async function makeClipper(status: 'applied' | 'approved' | 'suspended' = 'approved', name = 'ريان الكليبر'): Promise<Person> {
  const clipper = await person('clipper', name);
  await stackPool().query(`insert into public.clipper_profiles (user_id, display_name, status, suspension_reason) values ($1, $2, $3, $4)`, [
    clipper.id,
    clipper.name,
    status,
    status === 'suspended' ? 'مقاطع منشورة من حساب لا يخصّه' : null,
  ]);
  return clipper;
}

/** Somebody whose complete application waits for the agency's decision. */
export async function makeApplicant(name = 'لمى المتقدمة'): Promise<Person> {
  const applicant = await makeClipper('applied', name);
  await stackPool().query(`update public.clipper_profiles set country = 'السعودية', city = 'جدة', bio = 'أقصّ حلقات البودكاست منذ سنتين.' where user_id = $1`, [applicant.id]);
  await stackPool().query(`insert into public.clipper_applications (user_id, answers, sample_links) values ($1, $2, $3)`, [
    applicant.id,
    JSON.stringify({ accounts: [{ platform: 'tiktok', handle: '@lama.clips' }] }),
    ['https://example.com/clips/lama-1'],
  ]);
  return applicant;
}

/** The agency owner, signed in on `page` with the second step set up. */
export async function agencyOwner(page: Page): Promise<{ email: string; secret: string }> {
  const email = uniqueEmail('owner');
  grantOwner(email);
  // Set the password directly: choosing it through the emailed link is covered in mfa.spec.
  await stackPool().query(`update auth.users set encrypted_password = extensions.crypt($2, extensions.gen_salt('bf')) where email = $1`, [email, PASSWORD]);
  await signIn(page, email);
  await expect(page).toHaveURL(/\/mfa\/setup$/);
  const secret = await setUpAuthenticator(page);
  await expect(page).toHaveURL(/\/admin$/);
  return { email, secret };
}

/** A member of the agency with the given roles, signed in on `page` with the second step set up. */
export async function agencyMember(page: Page, roles: string[], name = 'فهد الفريق'): Promise<Person> {
  const member = await person('agency', name);
  await stackPool().query(
    `insert into public.memberships (user_id, org_id, roles) select $1, id, $2::public.member_role[] from public.organizations where type = 'agency'`,
    [member.id, roles],
  );
  await signIn(page, member.email);
  await expect(page).toHaveURL(/\/mfa\/setup$/);
  await setUpAuthenticator(page);
  await expect(page).toHaveURL(/\/admin$/);
  return member;
}

/** Another person's browser: their own session, address and page errors. The caller closes it, or lets the test end. */
export async function visitor(browser: Browser, options: BrowserContextOptions = {}): Promise<{ page: Page; problems: string[] }> {
  const context = await browser.newContext({ extraHTTPHeaders: { 'x-forwarded-for': `${newAddress()}, 10.0.0.1` }, ...options });
  const page = await context.newPage();
  return { page, problems: watchConsole(page) };
}

/** The site keeps the list of open campaigns for half a minute, so what changes in it may take that long to be seen. */
export const reachesTheSite = (check: () => Promise<void>): Promise<void> => expect(check).toPass({ timeout: 45_000, intervals: [1_000, 3_000] });

/**
 * Leaves the demo campaigns alone on the site, for the tests that count them: the files that ran
 * before leave open campaigns behind, and those come first.
 */
export async function onlyDemoCampaigns(request: APIRequestContext): Promise<void> {
  await stackPool().query(`update public.campaigns set status = 'paused' where status = 'active'`);
  await reachesTheSite(async () => expect((await (await request.get('/campaigns')).text()).match(/<article/g)).toHaveLength(demoCampaigns.length));
}

/** Runs `npm run owner:grant` exactly as the person installing the system would. */
export function grantOwner(email: string): string {
  return execFileSync('node', ['scripts/owner.mjs', email], { cwd: path.join(import.meta.dirname, '..', '..'), encoding: 'utf8' });
}

/** Fills and sends the sign-in form, without waiting for what happens next. */
export async function attemptSignIn(page: Page, email: string, password = PASSWORD, prefix = ''): Promise<void> {
  await page.goto(`${prefix}/login`);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('main form button[type="submit"]').click();
}

/**
 * Signs out from a dashboard page and waits until the sign-in page is shown. The wait matters: a
 * navigation started right after the click can overtake the sign-out, and the person is then still
 * signed in — the sign-in page sends them back to their dashboard and no form ever appears.
 */
export async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: ar.panel.signOut }).click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Signs in and waits until the person has been taken away from the sign-in page. */
export async function signIn(page: Page, email: string, password = PASSWORD, prefix = ''): Promise<void> {
  await attemptSignIn(page, email, password, prefix);
  await page.waitForURL((url) => !url.pathname.endsWith('/login'));
}

const lastStep = new Map<string, number>();

/** A code for `secret` that has not been used yet: a code is accepted once per 30 seconds. */
export async function freshCode(secret: string): Promise<string> {
  const step = () => Math.floor(Date.now() / 30_000);
  if (lastStep.get(secret) === step()) {
    await new Promise((resolve) => setTimeout(resolve, 30_000 - (Date.now() % 30_000) + 300));
  }
  // Not in the last second of a window, so the code is still valid when it arrives.
  if (Date.now() % 30_000 > 28_000) await new Promise((resolve) => setTimeout(resolve, 2_500));
  lastStep.set(secret, step());
  return totp(secret);
}

/** Goes through "turn on two-step verification" on the page currently shown. Returns the secret. */
export async function setUpAuthenticator(page: Page): Promise<string> {
  // A link to it changes the page without a reload: until then the first button is the old page's sign-out.
  await expect(page).toHaveURL(/\/mfa\/setup/);
  await page.locator('form button[type="submit"]').first().click();
  const secret = (await page.locator('code').innerText()).trim();
  await expect(page.locator('img[src^="data:image/svg+xml"]')).toBeVisible();
  await page.locator('input[name="code"]').fill(await freshCode(secret));
  await page.locator('form:has(input[name="code"]) button[type="submit"]').click();
  return secret;
}

/** Opens the newest emailed link for `address` and presses the confirmation button. */
export async function followEmailLink(page: Page, address: string, sentAfter: number): Promise<void> {
  const mail = await latestEmail(address, sentAfter);
  const link = mail.links.find((href) => href.includes('/auth/confirm'));
  if (!link) throw new Error('the email carries no confirmation link');
  await page.goto(link);
  await page.locator('main form button[type="submit"]').click();
}

/** Fails the test if the page logs an error or the browser blocks something under the CSP. */
export function watchConsole(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(String(error)));
  return problems;
}

export async function setSetting(key: string, value: unknown): Promise<unknown> {
  const { rows } = await stackPool().query('select value from public.settings where key = $1', [key]);
  await stackPool().query('update public.settings set value = $2::jsonb where key = $1', [key, JSON.stringify(value)]);
  return rows[0]?.value;
}

import { readdirSync, readFileSync } from 'node:fs';
import type { messages } from '../../lib/i18n/messages';

type Messages = (typeof messages)['ar'];
/** Every section file of a language (lib/i18n/messages/<locale>/<section>.json), keyed by section. */
function load(locale: string): Messages {
  const dir = path.join(import.meta.dirname, '..', '..', 'lib', 'i18n', 'messages', locale);
  const sections = readdirSync(dir).filter((name) => name.endsWith('.json'));
  return Object.fromEntries(sections.map((name) => [name.slice(0, -5), JSON.parse(readFileSync(path.join(dir, name), 'utf8'))])) as Messages;
}

/** The interface texts themselves, so a test never repeats a sentence that may be reworded. */
export const ar = load('ar');
export const en = load('en');

/**
 * An interface text as a reader sees it: found by its full key (`campaigns.status.draft`),
 * its placeholders and plurals filled in, and its tags reduced to what they hold. An
 * `<amount></amount>` holds nothing: the page puts the figure there, and here `amount` does.
 */
export function say(locale: 'ar' | 'en', key: string, { amount = '', ...values }: Record<string, string | number> = {}): string {
  const fail = (error: Error) => {
    throw error;
  };
  const translate = createTranslator({ locale, messages: (locale === 'ar' ? ar : en) as Record<string, unknown>, timeZone: 'Asia/Riyadh', onError: fail });
  // Every tag the interface texts use; what is not in a text is ignored.
  const inside = (chunks: string) => chunks;
  const tags = { name: inside, day: inside, amount: () => String(amount), requests: inside };
  return (translate as unknown as { markup: (key: string, values: object) => string }).markup(key, { ...tags, ...values });
}

/** The status chip beside a page's heading. */
export const stateChip = (page: Page, text: string): Locator => page.locator('main header').getByText(text, { exact: true });

/**
 * Clicks once the page's own script has taken the control over. A button that only a script
 * answers (opening a dialog, asking "are you sure") does nothing before that, and the server's
 * HTML shows it earlier. React marks what it has taken over; there is nothing to see otherwise.
 */
export async function press(control: Locator): Promise<void> {
  await expect
    .poll(() => control.evaluate((element) => Object.keys(element).some((key) => key.startsWith('__reactProps$'))), { message: `${control} never answers` })
    .toBe(true);
  await control.click();
}

/**
 * Reaches `target` with the Tab key alone, from wherever the focus is, and says so when it
 * cannot. Pressing Enter or Space is left to the test.
 */
export async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < 150; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`the Tab key does not reach ${target}`);
}

/** The error shown by the page itself (Next.js keeps an empty announcer with the same role). */
export const alertOf = (page: Page) => page.locator('main').getByRole('alert');
