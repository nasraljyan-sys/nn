import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const system = vi.hoisted(() => ({ runDueCampaigns: vi.fn(), runDueClips: vi.fn(), runDueRewards: vi.fn(), listStaleUploads: vi.fn(), discardUpload: vi.fn(), removeExpiredProofs: vi.fn(), runReconciliation: vi.fn() }));
const deliverEmails = vi.hoisted(() => vi.fn());
const syncPlatforms = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase/system', () => system);
vi.mock('@/lib/notices/deliver', () => ({ deliverEmails }));
vi.mock('@/lib/platforms/sync', () => ({ syncPlatforms }));

const stale = (count: number) => Array.from({ length: count }, (_, index) => ({ bucket: 'campaign-assets', path: `path-${index}` }));

/** The module remembers when it last ran, so each test starts with a fresh one. */
const load = () => import('@/lib/campaigns/upkeep');

beforeEach(() => {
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
});
