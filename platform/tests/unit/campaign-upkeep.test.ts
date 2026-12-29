import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const system = vi.hoisted(() => ({ runDueCampaigns: vi.fn(), runDueClips: vi.fn(), runDueRewards: vi.fn(), listStaleUploads: vi.fn(), discardUpload: vi.fn(), removeExpiredProofs: vi.fn(), runReconciliation: vi.fn() }));
const deliverEmails = vi.hoisted(() => vi.fn());
const syncPlatforms = vi.hoisted(() => vi.fn());
const env = vi.hoisted(() => ({ CRON_SECRET: undefined as string | undefined }));
vi.mock('@/lib/supabase/system', () => system);
vi.mock('@/lib/env.server', () => ({ serverEnv: () => env }));
vi.mock('@/lib/notices/deliver', () => ({ deliverEmails }));
vi.mock('@/lib/platforms/sync', () => ({ syncPlatforms }));

const stale = (count: number) => Array.from({ length: count }, (_, index) => ({ bucket: 'campaign-assets', path: `path-${index}` }));

/** The module remembers when it last ran, so each test starts with a fresh one. */
const load = () => import('@/lib/campaigns/upkeep');

beforeEach(() => {
  env.CRON_SECRET = undefined;
  vi.resetModules();
  vi.useFakeTimers();
  system.runDueCampaigns.mockReset().mockResolvedValue(0);
  system.runDueClips.mockReset().mockResolvedValue(0);
  system.runDueRewards.mockReset().mockResolvedValue(0);
  system.removeExpiredProofs.mockReset().mockResolvedValue(0);
  deliverEmails.mockReset().mockResolvedValue(0);
  syncPlatforms.mockReset().mockResolvedValue(0);
  system.runReconciliation.mockReset().mockResolvedValue(undefined);
  system.listStaleUploads.mockReset().mockResolvedValue([]);
  system.discardUpload.mockReset().mockResolvedValue(true);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('sweeping uploads that were never registered', () => {
  it('looks for those older than six hours and deletes ten at a time', async () => {
    const { sweepStaleUploads } = await load();
    system.listStaleUploads.mockResolvedValue(stale(12));
    expect(await sweepStaleUploads()).toBe(10);
    expect(system.listStaleUploads).toHaveBeenCalledWith(6);
    expect(system.discardUpload.mock.calls.map(([, path]) => path)).toEqual(stale(10).map(({ path }) => path));
  });

  it('counts only what really went', async () => {
    const { sweepStaleUploads } = await load();
    system.listStaleUploads.mockResolvedValue(stale(3));
    system.discardUpload.mockResolvedValueOnce(false);
    expect(await sweepStaleUploads({ olderThanHours: 24, limit: 2 })).toBe(1);
    expect(system.listStaleUploads).toHaveBeenCalledWith(24);
  });
});

describe('upkeep', () => {
  it('runs its seven tasks, at most once every five minutes', async () => {
    const { upkeep } = await load();
    await Promise.all([upkeep(), upkeep()]);
    vi.advanceTimersByTime(5 * 60 * 1000 - 1);
    await upkeep();
    expect(system.runDueCampaigns).toHaveBeenCalledTimes(1);
    expect(system.runDueClips).toHaveBeenCalledTimes(1);
    expect(system.runDueRewards).toHaveBeenCalledTimes(1);
    expect(system.listStaleUploads).toHaveBeenCalledTimes(1);
    expect(system.removeExpiredProofs).toHaveBeenCalledTimes(1);
    expect(system.runReconciliation).toHaveBeenCalledTimes(1);
    expect(deliverEmails).toHaveBeenCalledTimes(1);
    expect(syncPlatforms).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    await upkeep();
    expect(system.runDueCampaigns).toHaveBeenCalledTimes(2);
    expect(system.runDueClips).toHaveBeenCalledTimes(2);
    expect(system.listStaleUploads).toHaveBeenCalledTimes(2);
  });

  it('does not fail the page that called it, and one task does not stop the others', async () => {
    const { upkeep } = await load();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    system.runDueCampaigns.mockRejectedValue(new Error('no connection'));
    system.listStaleUploads.mockResolvedValue(stale(1));
    await expect(upkeep()).resolves.toBeUndefined();
    expect(system.runDueClips).toHaveBeenCalledTimes(1);
    expect(system.discardUpload).toHaveBeenCalledTimes(1);
    expect(logged).toHaveBeenCalledTimes(1);
  });

  it('leaves the slow part to the scheduler where there is one', async () => {
    env.CRON_SECRET = 'a secret of the scheduler';
    const { upkeep } = await load();
    await upkeep();
    for (const quick of [system.runDueCampaigns, system.runDueClips, system.runDueRewards]) expect(quick).toHaveBeenCalledTimes(1);
    for (const slow of [system.listStaleUploads, system.removeExpiredProofs, system.runReconciliation, deliverEmails, syncPlatforms]) expect(slow).not.toHaveBeenCalled();
  });
});

describe('the scheduler’s address', () => {
  const ask = async (authorization?: string) => {
    const { GET } = await import('@/app/api/v1/cron/upkeep/route');
    return GET(new NextRequest('https://app.example.test/api/v1/cron/upkeep', authorization === undefined ? {} : { headers: { authorization } }));
  };

  it('does all the work each time it is called with the secret, and names what failed', async () => {
    env.CRON_SECRET = 'a secret of the scheduler';
    expect((await ask('Bearer a secret of the scheduler')).status).toBe(200);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    deliverEmails.mockRejectedValue(new Error('the mail server is away'));
    const answer = await ask('Bearer a secret of the scheduler');
    expect(answer.status).toBe(500);
    expect(await answer.json()).toEqual({ ok: false, failed: ['emails'] });
    for (const task of [system.runDueCampaigns, system.listStaleUploads, system.runReconciliation, deliverEmails, syncPlatforms]) expect(task).toHaveBeenCalledTimes(2);
  });

  it('is nothing to anybody else, nor where no secret was set', async () => {
    env.CRON_SECRET = 'a secret of the scheduler';
    for (const shown of [undefined, '', 'Bearer ', 'Bearer a secret', 'a secret of the scheduler', 'bearer A SECRET OF THE SCHEDULER']) {
      const answer = await ask(shown);
      expect([answer.status, await answer.text()], String(shown)).toEqual([404, '']);
    }
    env.CRON_SECRET = undefined;
    for (const shown of [undefined, 'Bearer undefined', 'Bearer ']) expect((await ask(shown)).status).toBe(404);
    expect(system.runDueCampaigns).not.toHaveBeenCalled();
  });
});
