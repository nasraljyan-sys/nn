// Reference screenshots of every screen of the site and the dashboards' frames, in both
// languages at three widths (roadmap, module 3 gate). They are for people to look at:
// nothing compares them pixel by pixel. Not part of the normal run —
//
//   npm run screenshots            → platform/screenshots/<language>/<width>/<screen>.png
//
// The agency's lists show whatever the database holds: after other tests, theirs too.
// `npm run test:stack` leaves it empty, so take the pictures after it.
//
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { campaignScenes } from '../support/campaign-scenes';
import { agencyMember, agencyOwner, makeApplicant, makeBrandOwner, makeClipper, signIn, stackPool, test, uniqueEmail } from './fixtures';

const OUT = path.join(import.meta.dirname, '..', '..', 'screenshots');
const WIDTHS = [360, 768, 1440];
const SCALE = Number(process.env.SCREENSHOT_SCALE ?? 1);

const publicScreens: Array<[name: string, path: string]> = [
  ['home', '/'],
  ['campaigns', '/campaigns'],
  ['campaign-demo', '/campaigns/drb7h-stream-moments'],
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

/** A screen's name and address, and what to do on it before the picture. */
type Screen = [name: string, path: string, before?: (page: Page) => Promise<unknown>];

async function shoot(page: Page, locale: string, width: number, screens: Screen[]): Promise<void> {
  const folder = path.join(OUT, locale, String(width));
  mkdirSync(folder, { recursive: true });
  for (const [name, route, before] of screens) {
    await page.goto(locale === 'en' ? `/en${route === '/' ? '' : route}` : route, { waitUntil: 'networkidle' });
    await before?.(page);
    await page.screenshot({ path: path.join(folder, `${name}.png`), fullPage: true });
  }
}

/** The people of the campaign pictures who are not in the scenes. Once, for both languages. */
let others: Promise<{ newcomer: string; applicant: string }> | undefined;
const extras = () =>
  (others ??= (async () => {
    const newcomer = await makeBrandOwner('حلويات الديرة');
    const applicant = await makeApplicant();
    await makeClipper('suspended', 'تركي الكليبر');
    return { newcomer: newcomer.email, applicant: applicant.email };
  })());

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
          ['brand-section-not-built', '/brand/reports'],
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
          ['admin-section-not-built', '/admin/settings'],
        ]);
        await adminPage.context().close();
      }
    });

    test(`campaigns, clients and clippers (${locale})`, async ({ browser }) => {
      const { client, suspended, clipper, campaigns } = await campaignScenes();
      const { newcomer, applicant } = await extras();
      const brand = (name: keyof typeof campaigns) => `/brand/campaigns/${campaigns[name]}`;
      const admin = (name: keyof typeof campaigns) => `/admin/campaigns/${campaigns[name]}`;
      const network = (name: keyof typeof campaigns) => `/clipper/campaigns/${campaigns[name]}`;
      const signedIn = (email: string) => (page: Page) => signIn(page, email);
      const staff = (role: string) => (page: Page) => agencyMember(page, [role]);

      // Who looks, and at what. Each signs in once: turning on the second step takes a while.
      const { rows } = await stackPool().query<{ page: string }>(`select '/campaigns/' || lower(code) as page from public.campaigns where id = $1`, [campaigns.open]);
      const albums: Array<[enter: (page: Page) => Promise<unknown>, screens: Screen[]]> = [
        [async () => {}, [['campaign-open', rows[0]!.page]]],
        [
          signedIn(client.email),
          [
            ['brand-campaigns', '/brand/campaigns'],
            ['brand-campaign-new', '/brand/campaigns/new'],
            ['brand-campaign-draft', brand('draft')],
            ['brand-campaign-returned', brand('returned')],
            ['brand-campaign-in-review', brand('inReview')],
            ['brand-campaign-approved', brand('approved')],
            ['brand-campaign-active', brand('active')],
            ['brand-campaign-cancelled', brand('cancelled')],
          ],
        ],
        [signedIn(newcomer), [['brand-campaigns-empty', '/brand/campaigns']]],
        [signedIn(suspended.email), [['account-suspended-organisation', '/brand/campaigns']]],
        [
          staff('campaign_manager'),
          [
            ['admin-clients', '/admin/clients'],
            ['admin-client', `/admin/clients/${client.orgId}`],
            ['admin-client-suspended', `/admin/clients/${suspended.orgId}`],
            ['admin-clippers', '/admin/clippers'],
            ['admin-campaigns', '/admin/campaigns'],
            ['admin-campaign-new', '/admin/campaigns/new'],
            ['admin-campaign-draft', admin('draft')],
            ['admin-campaign-in-review', admin('proposed'), (page) => page.locator('#terms summary').click()],
            ['admin-campaign-active', admin('active')],
            ['admin-campaign-settled', admin('settled')],
          ],
        ],
        [staff('community'), [['admin-clippers-community', '/admin/clippers']]],
        [
          staff('finance'),
          [
            ['admin-campaign-approved-finance', admin('approved')],
            ['admin-campaign-completed-finance', admin('completed')],
          ],
        ],
        [
          signedIn(clipper.email),
          [
            ['clipper-campaigns', '/clipper/campaigns'],
            ['clipper-campaign-open', network('open')],
            ['clipper-campaign-joined', network('active')],
            ['clipper-campaign-terms-changed', network('termsChanged')],
            ['clipper-campaign-removed', network('removed')],
            ['clipper-campaign-ended', network('completed')],
          ],
        ],
        [signedIn(applicant), [['clipper-campaigns-applicant', '/clipper/campaigns']]],
      ];
      for (const [index, [enter, screens]] of albums.entries()) {
        const page = await visitor(browser, 1440, `198.18.211.${index + 1}`);
        await enter(page);
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          await shoot(page, locale, width, screens);
        }
        await page.context().close();
      }
    });
  }
});
