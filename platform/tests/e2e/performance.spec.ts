// How long the heaviest screens take on the volumes of TEST-PLAN §8, on a phone with a medium
// connection (Lighthouse's own figures for it: 150 ms, 1.6 Mbps, a processor four times
// slower). A measurement to read, not part of the normal run —
//
//   npx supabase db reset --no-seed && npm run db:bulk && npm run build && npm run perf
//
import type { Page } from '@playwright/test';
import { adminClient } from '../support/stack';
import { agencyOwner, expect, makeBrandMember, PASSWORD, signIn, stackPool, test } from './fixtures';

const LIMIT_MS = 2000;
const VISITS = 3;

test.describe('speed on large data', () => {
  test.skip(!process.env.PERF, 'run with `npm run perf`');
  test.describe.configure({ timeout: 300_000 });

  /** Milliseconds until the largest part of the page is shown, the middle one of a few visits, and the server's share. */
  async function timed(page: Page, paths: string[]): Promise<void> {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await page.addInitScript(() => {
      const seen = window as unknown as { shownAt: number };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) seen.shownAt = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto(paths[0]!); // the parts every page shares are in the cache by now, as they are for someone at work
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const path of paths) {
      const visits: { shown: number; server: number }[] = [];
      for (let visit = 0; visit < VISITS; visit += 1) {
        const response = await page.goto(path, { waitUntil: 'load' });
        expect(response?.status(), path).toBe(200);
        visits.push(
          await page.evaluate(() => {
            const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
            return { shown: Math.round((window as unknown as { shownAt?: number }).shownAt ?? navigation.loadEventEnd), server: Math.round(navigation.responseStart - navigation.requestStart) };
          }),
        );
      }
      const { shown, server } = visits.sort((a, b) => a.shown - b.shown)[Math.floor(VISITS / 2)]!;
      console.log(`${shown <= LIMIT_MS ? '  ' : '! '}${String(shown).padStart(6)} ms  (first byte ${String(server).padStart(5)} ms)  ${path}`);
      expect.soft(shown, path).toBeLessThanOrEqual(LIMIT_MS);
    }
  }

  const the = async (sql: string): Promise<string> => (await stackPool().query(sql)).rows[0].id as string;
  const largeCampaign = () => the(`select id from public.campaigns where title_en = 'Demo campaign 1'`);

  test('the agency', async ({ page }) => {
    await agencyOwner(page);
    const campaign = await largeCampaign();
    const clip = await the(`select id from public.clips where campaign_id = '${campaign}' and status = 'approved' limit 1`);
    await timed(page, [
      '/admin', '/admin/campaigns', `/admin/campaigns/${campaign}`, '/admin/review', '/admin/views', '/admin/views?show=approved', '/admin/views?show=due', `/admin/views/${clip}`,
      '/admin/rewards', '/admin/flags', '/admin/clippers', '/admin/clients', '/admin/ledger', '/admin/reports', `/admin/reports/${campaign}`, '/admin/withdrawals', '/admin/audit',
    ]);
  });

  test('a client', async ({ page }) => {
    const campaign = await largeCampaign();
    const member = await makeBrandMember(await the(`select org_id as id from public.campaigns where id = '${campaign}'`), ['view_billing', 'review_clips']);
    await signIn(page, member.email);
    await timed(page, ['/brand', '/brand/campaigns', `/brand/campaigns/${campaign}`, '/brand/clips', '/brand/reports', `/brand/reports/${campaign}`, '/brand/billing']);
  });

  test('a clipper', async ({ page }) => {
    const email = 'bulk-clipper-1@example.test';
    const { error } = await adminClient().auth.admin.updateUserById(await the(`select id from auth.users where email = '${email}'`), { password: PASSWORD });
    expect(error).toBeNull();
    await signIn(page, email);
    await timed(page, ['/clipper', '/clipper/campaigns', `/clipper/campaigns/${await largeCampaign()}`, '/clipper/clips', '/clipper/earnings', '/clipper/withdrawals', '/clipper/notifications']);
  });
});
