// Reference screenshots of every screen of the site and the dashboards' frames, in both
// languages at three widths (roadmap, module 3 gate). They are for people to look at:
// nothing compares them pixel by pixel. Not part of the normal run —
//
//   npm run screenshots            → platform/screenshots/<language>/<width>/<screen>.png
//
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { agencyOwner, makeBrandOwner, makeClipper, signIn, stackPool, test, uniqueEmail } from './fixtures';

const OUT = path.join(import.meta.dirname, '..', '..', 'screenshots');
const WIDTHS = [360, 768, 1440];
const SCALE = Number(process.env.SCREENSHOT_SCALE ?? 1);

const publicScreens: Array<[name: string, path: string]> = [
  ['home', '/'],
  ['how-it-works', '/how-it-works'],
  ['advertisers', '/advertisers'],
  ['clippers', '/clippers'],
  ['faq', '/faq'],
  ['contact', '/contact'],
  ['request-campaign', '/join/advertiser'],
  ['join-clipper', '/join/clipper'],
  ['terms', '/terms'],
  ['privacy', '/privacy'],
  ['login', '/login'],
  ['components', '/dev/components'],
  ['admin-model', '/dev/admin-model'],
];

async function visitor(browser: Browser, width: number, address: string): Promise<Page> {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: SCALE,
    reducedMotion: 'reduce',
    extraHTTPHeaders: { 'x-forwarded-for': address },
  });
  return context.newPage();
}

async function shoot(page: Page, locale: string, width: number, screens: Array<[string, string]>): Promise<void> {
  const folder = path.join(OUT, locale, String(width));
  mkdirSync(folder, { recursive: true });
  for (const [name, route] of screens) {
    await page.goto(locale === 'en' ? `/en${route === '/' ? '' : route}` : route, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(folder, `${name}.png`), fullPage: true });
  }
}

test.describe('reference screenshots', () => {
  test.skip(!process.env.SCREENSHOTS, 'run with `npm run screenshots`');
  test.setTimeout(600_000);

  for (const locale of ['ar', 'en']) {
    test(`the public site, the gallery and the admin model (${locale})`, async ({ browser }) => {
      for (const width of WIDTHS) {
        const page = await visitor(browser, width, '198.18.210.1');
        await shoot(page, locale, width, publicScreens);
        await page.context().close();
      }
    });

    test(`the dashboards (${locale})`, async ({ browser }) => {
      const owner = await makeBrandOwner();
      const clipper = await makeClipper('applied');
      await stackPool().query(
        `select public.cmd_submit_inquiry('campaign', 'سارة العتيبي', $1, '+966500000000', 'قهوة سديم',
           '{"goal":"تعريف بالمتجر الإلكتروني الجديد","platforms":["tiktok","instagram"],"budget_range":"5k_20k"}'::jsonb, 'ar')`,
        [uniqueEmail('lead')],
      );
      await stackPool().query(
        `select public.cmd_submit_inquiry('contact', 'خالد الزهراني', $1, null, null, '{"subject":"موعد البدء","message":"متى يمكن أن نبدأ؟"}'::jsonb, 'ar')`,
        [uniqueEmail('lead')],
      );
      for (const width of WIDTHS) {
        const brandPage = await visitor(browser, width, '198.18.210.2');
        await signIn(brandPage, owner.email);
        await shoot(brandPage, locale, width, [
          ['brand-home', '/brand'],
          ['brand-section-not-built', '/brand/campaigns'],
        ]);
        await brandPage.context().close();

        const clipperPage = await visitor(browser, width, '198.18.210.3');
        await signIn(clipperPage, clipper.email);
        await shoot(clipperPage, locale, width, [
          ['clipper-home', '/clipper'],
          ['clipper-application', '/clipper/application'],
        ]);
        await clipperPage.context().close();

        const adminPage = await visitor(browser, width, '198.18.210.4');
        await agencyOwner(adminPage);
        await shoot(adminPage, locale, width, [
          ['admin-home', '/admin'],
          ['admin-requests', '/admin/requests'],
          ['admin-section-not-built', '/admin/review'],
        ]);
        await adminPage.context().close();
      }
    });
  }
});
