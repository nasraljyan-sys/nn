// What the browser journeys share: a visitor with their own network address, people
// created directly in the database when the journey is not about creating them, the
// mail catcher, and authenticator codes.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';
import { createAccount, latestEmail, PASSWORD, stackPool } from '../support/stack';
import { totp } from '../support/totp';

export { expect, PASSWORD, latestEmail, stackPool };

export const test = base.extend<{ visitorAddress: string }>({
  // Each test is a different visitor: request limits are counted per address, and every
  // journey here would otherwise share 127.0.0.1. (198.18.0.0/15 is reserved for testing.)
  visitorAddress: async ({}, provide) => {
    const part = () => Math.floor(Math.random() * 254) + 1;
    await provide(`198.18.${part()}.${part()}`);
  },
  context: async ({ context, visitorAddress }, provide) => {
    await context.setExtraHTTPHeaders({ 'x-forwarded-for': `${visitorAddress}, 10.0.0.1` });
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

export async function makeClipper(status: 'applied' | 'approved' = 'approved'): Promise<Person> {
  const clipper = await person('clipper', 'ريان الكليبر');
  await stackPool().query(`insert into public.clipper_profiles (user_id, display_name, status) values ($1, $2, $3)`, [clipper.id, clipper.name, status]);
  return clipper;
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
export async function agencyMember(page: Page, roles: string[]): Promise<Person> {
  const member = await person('agency', 'فهد الفريق');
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

/** The error shown by the page itself (Next.js keeps an empty announcer with the same role). */
export const alertOf = (page: Page) => page.locator('main').getByRole('alert');
