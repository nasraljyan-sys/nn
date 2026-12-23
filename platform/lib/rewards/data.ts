import 'server-only';
import { cache } from 'react';
import { pageOf, rangeOf } from '@/lib/campaigns/paging';
import { dataOf, known } from '@/lib/campaigns/read';
import type { Page } from '@/lib/campaigns/types';
import { createClient } from '@/lib/supabase/server';
import {
  clipRewardDetailOf, dueClipOf, listedHoldOf, platformSyncOf, queuedFlagOf, queuedReadingOf, readingCountsOf, rewardTotalsOf,
  type ClipRewardDetail, type DueClip, type ListedHold, type PlatformSync, type QueuedFlag, type QueuedReading, type ReadingCounts, type RewardTotals,
} from './narrow';
import type { flagShows, holdShows, readingShows } from './vocabulary';

/**
 * What the pages of readings, flags and rewards read, always through the person's own
 * session and through the readers made for each audience. Someone a reader is not for gets
 * an empty page or null. The readers put their rows in order; lists are 50 a page.
 */

type Range = { campaignId?: string; page: number };

/** Rows are counted before they are narrowed, so that one that cannot be read does not hide the next page. */
function shownOf<T>(rows: unknown[] | null, page: number, read: (row: unknown) => T | null): Page<T> {
  const { rows: shown, ...rest } = pageOf(rows ?? [], page);
  return { ...rest, rows: known(shown.map(read)) };
}

export async function readingsQueue({ show, campaignId, page }: Range & { show: Exclude<(typeof readingShows)[number], 'due'> }): Promise<Page<QueuedReading>> {
  const supabase = await createClient();
  const rows = dataOf('readings', await supabase.rpc('view_readings_queue', { p_show: show, p_campaign: campaignId }).range(...rangeOf(page)));
  return shownOf(rows, page, queuedReadingOf);
}

export async function clipsDueReading({ campaignId, page }: Range): Promise<Page<DueClip>> {
  const supabase = await createClient();
  return shownOf(dataOf('clips due a reading', await supabase.rpc('clips_due_reading', { p_campaign: campaignId }).range(...rangeOf(page))), page, dueClipOf);
}

export async function readingCounts(): Promise<ReadingCounts | null> {
  const supabase = await createClient();
  return readingCountsOf(dataOf('reading counts', await supabase.rpc('view_reading_counts')));
}

/** The platforms read automatically now. None, until the owner approves connecting one. */
export async function connectedPlatforms(): Promise<PlatformSync[]> {
  const supabase = await createClient();
  const rows = dataOf('platform readings', await supabase.rpc('platform_sync_status')) ?? [];
  return rows.flatMap((row) => platformSyncOf(row) ?? []).filter((row) => row.automatic);
}

export async function flagsQueue({ show, campaignId, page }: Range & { show: (typeof flagShows)[number] }): Promise<Page<QueuedFlag>> {
  const supabase = await createClient();
  return shownOf(dataOf('flags', await supabase.rpc('fraud_flags_queue', { p_show: show, p_campaign: campaignId }).range(...rangeOf(page))), page, queuedFlagOf);
}

/** How many flags are open, and how many of those are high. */
export async function openFlagCounts(): Promise<{ open: number; high: number }> {
  const supabase = await createClient();
  const open = () => supabase.rpc('fraud_flags_queue', { p_show: 'open' }, { count: 'exact', head: true });
  const [all, high] = await Promise.all([open(), open().eq('severity', 'high')]);
  dataOf('flags', all);
  dataOf('flags', high);
  return { open: all.count ?? 0, high: high.count ?? 0 };
}

export async function holdsList({ show, campaignId, page }: Range & { show: (typeof holdShows)[number] }): Promise<Page<ListedHold>> {
  const supabase = await createClient();
  return shownOf(dataOf('holds', await supabase.rpc('reward_holds_list', { p_show: show, p_campaign: campaignId }).range(...rangeOf(page))), page, listedHoldOf);
}

export async function rewardTotals(): Promise<RewardTotals | null> {
  const supabase = await createClient();
  return rewardTotalsOf(dataOf('reward totals', await supabase.rpc('reward_totals')));
}

/** One clip's readings, money, holds and flags, for a reviewer or a campaign manager. Null for everybody else. Asked once per request. */
export const clipRewardDetail = cache(async (id: string): Promise<ClipRewardDetail | null> => {
  const supabase = await createClient();
  return clipRewardDetailOf(dataOf('clip rewards', await supabase.rpc('clip_reward_detail', { p_clip: id })));
});

/** What the browser tab says about it: its campaign's title. */
export async function clipRewardTitle(id: string): Promise<{ ar: string; en: string | null } | null> {
  const detail = await clipRewardDetail(id);
  return detail && { ar: detail.campaign.title_ar, en: detail.campaign.title_en };
}
