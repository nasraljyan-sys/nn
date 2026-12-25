import 'server-only';
import { cache } from 'react';
import { pageOf, rangeOf } from '@/lib/campaigns/paging';
import { dataOf, known } from '@/lib/campaigns/read';
import type { Page } from '@/lib/campaigns/types';
import { createClient } from '@/lib/supabase/server';
import {
  clipFigureOf, clipperOverviewOf, clipperRewardOf, clipResultsOf, performanceOf, queuedAppealOf,
  type ClipFigure, type ClipperOverview, type ClipperReward, type ClipResults, type Performance, type QueuedAppeal,
} from './narrow';
import { viewsByDay, type DaySeries } from './days';
import type { appealShows, rewardShows } from './vocabulary';

/**
 * What a clipper and a client read of their own results, and what the agency reads of the
 * appeals: always through the person's own session and through the readers made for each
 * side (0023). Someone a reader is not for gets an empty page or null.
 */

function shownOf<T>(rows: unknown[] | null, page: number, read: (row: unknown) => T | null): Page<T> {
  const { rows: shown, ...rest } = pageOf(rows ?? [], page);
  return { ...rest, rows: known(shown.map(read)) };
}

/** The figures of the clips one list shows, by clip. */
export async function clipFigures(side: 'clipper' | 'brand', clips: { clip_id: string }[]): Promise<Map<string, ClipFigure>> {
  if (clips.length === 0) return new Map();
  const supabase = await createClient();
  const rows = dataOf('clip figures', await supabase.rpc('clip_figures', { p_side: side, p_clips: clips.map(({ clip_id }) => clip_id) }));
  return new Map(known((rows ?? []).map(clipFigureOf)).map((row) => [row.clip_id, row]));
}

export async function clipperOverview(): Promise<ClipperOverview | null> {
  const supabase = await createClient();
  return clipperOverviewOf(dataOf('overview', await supabase.rpc('clipper_overview')));
}

export async function clipperRewards({ show, page }: { show: (typeof rewardShows)[number]; page: number }): Promise<Page<ClipperReward>> {
  const supabase = await createClient();
  return shownOf(dataOf('rewards', await supabase.rpc('clipper_rewards', { p_show: show }).range(...rangeOf(page))), page, clipperRewardOf);
}

/** One clip's views, money and appeals, for the clipper who submitted it. Null for everybody else. */
export const clipResults = cache(async (id: string): Promise<ClipResults | null> => {
  const supabase = await createClient();
  return clipResultsOf(dataOf('clip results', await supabase.rpc('clipper_clip_results', { p_clip: id })));
});

/** What a client's campaigns came to, or one of them. Null for a campaign that never started. */
export async function brandPerformance(orgId: string, campaignId?: string): Promise<Performance | null> {
  const supabase = await createClient();
  return performanceOf(dataOf('performance', await supabase.rpc('brand_performance', { p_org: orgId, p_campaign: campaignId })));
}

/** How many readings one answer carries (`max_rows` in supabase/config.jsonc), and how many answers are asked for at most. */
const READINGS = 200;
const ANSWERS = 15;
/** Fewer days with a reading than this say nothing as a drawing. */
const FEWEST_DAYS = 3;

/**
 * A campaign's approved views by the day they were read, from the readings this person may
 * read (RLS). `total` is what the campaign's report says: a drawing that does not come to it,
 * or that would need more readings than are asked for, is left out rather than shown wrong.
 */
export async function campaignDays(campaignId: string, total: number): Promise<DaySeries | null> {
  if (total === 0) return null;
  const supabase = await createClient();
  const answer = async (page: number, count?: 'exact') =>
    supabase
      .from('view_snapshots')
      .select('clip_id, views, captured_at, clips!inner(platform)', { count })
      .eq('status', 'approved')
      .eq('counted', true)
      .eq('clips.campaign_id', campaignId)
      .in('clips.status', ['approved', 'suspended'])
      .order('captured_at')
      .order('id')
      .range(page * READINGS, (page + 1) * READINGS - 1);
  const first = await answer(0, 'exact');
  const rows = dataOf('readings', first) ?? [];
  const answers = Math.ceil((first.count ?? 0) / READINGS);
  if (answers > ANSWERS) return null;
  const rest = await Promise.all(Array.from({ length: Math.max(0, answers - 1) }, (_, i) => answer(i + 1)));
  for (const more of rest) rows.push(...(dataOf('readings', more) ?? []));
  const series = viewsByDay(rows.map(({ clips, ...reading }) => ({ ...reading, platform: clips.platform })));
  if (series === null || series.total !== total) return null;
  return series.days.filter((day) => day.total > 0).length < FEWEST_DAYS ? null : series;
}

export async function appealsQueue({ show, page }: { show: (typeof appealShows)[number]; page: number }): Promise<Page<QueuedAppeal>> {
  const supabase = await createClient();
  return shownOf(dataOf('appeals', await supabase.rpc('appeals_queue', { p_show: show }).range(...rangeOf(page))), page, queuedAppealOf);
}

export async function openAppealCount(): Promise<number> {
  const supabase = await createClient();
  const answer = await supabase.rpc('appeals_queue', { p_show: 'open' }, { count: 'exact', head: true });
  dataOf('appeals', answer);
  return answer.count ?? 0;
}
