import 'server-only';
import { cache } from 'react';
import { pageOf, rangeOf } from '@/lib/campaigns/paging';
import { dataOf, known } from '@/lib/campaigns/read';
import type { Page } from '@/lib/campaigns/types';
import { createClient } from '@/lib/supabase/server';
import {
  clipFigureOf, clipperOverviewOf, clipperRewardOf, clipResultsOf, performanceOf, queuedAppealOf,
  type ClipFigure, type ClipperOverview, type ClipperReward, type ClipResults, type Performance, type QueuedAppeal, type TotalFigure,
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

/**
 * More clips than this and the drawing is left out: access is checked on every reading of every
 * clip. It is also what one answer carries (`max_rows` in supabase/config.jsonc). A function in
 * the database would have no such limit: docs/redesign/BACKEND-PROPOSAL.md.
 */
export const MOST_CLIPS = 200;
/** Fewer days with a reading than this say nothing as a drawing. */
const FEWEST_DAYS = 3;

/**
 * A campaign's approved views by the day they were read, from the readings this person may
 * read (RLS). It starts from the campaign's clips: read the other way round, access would be
 * checked on every reading there is. `total` is what the campaign's report says, and a drawing
 * that does not come to it is left out rather than shown wrong. So is one that fails: the
 * report stands without it.
 */
export async function campaignDays(campaignId: string, { views: total, clips: read }: Pick<TotalFigure, 'views' | 'clips'>): Promise<DaySeries | null> {
  if (total === 0 || read > MOST_CLIPS) return null;
  const supabase = await createClient();
  const { data: clips, error } = await supabase
    .from('clips')
    .select('id, platform, view_snapshots!inner(views, captured_at)')
    .eq('campaign_id', campaignId)
    .in('status', ['approved', 'suspended'])
    .eq('view_snapshots.status', 'approved')
    .eq('view_snapshots.counted', true)
    .limit(MOST_CLIPS);
  if (error) {
    console.error('the days of a campaign could not be read', error.code, error.message);
    return null;
  }
  const series = viewsByDay(clips.flatMap(({ id, platform, view_snapshots: readings }) => readings.map((reading) => ({ ...reading, clip_id: id, platform }))));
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
