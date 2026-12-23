import 'server-only';
import { cache } from 'react';
import { getSessionContext } from '@/lib/auth/context';
import { pageOf, rangeOf } from '@/lib/campaigns/paging';
import { dataOf, known } from '@/lib/campaigns/read';
import type { Page, Platform } from '@/lib/campaigns/types';
import { createClient } from '@/lib/supabase/server';
import { myAccounts } from './account-data';
import { brandClipOf, clipCountsOf, clipDetailOf, myClipOf, queueItemOf, reasonCodeOf } from './narrow';
import { submitStandingOf } from './offers';
import type { BrandClip, BrandShow, ClipCounts, ClipDetail, ClipShow, MyAccount, MyClip, QueueItem, ReasonCode, SubmitCampaign } from './types';

/**
 * What the clip pages read, always through the person's own session and through the readers
 * made for each side. Never the tables: `clips` has columns nobody but the readers may give
 * out (naming them, or `*`, is refused whole), and `clip_reviews` answers a clipper or a
 * client with nothing. Someone a reader is not for gets an empty page or null.
 *
 * Ids are checked by the page (`isUuid`) beforehand. Lists are 50 a page.
 */

/** Rows are counted before they are narrowed, so that one that cannot be read does not hide the next page. */
function shownOf<T>(rows: unknown[] | null, page: number, read: (row: unknown) => T | null): Page<T> {
  const { rows: shown, ...rest } = pageOf(rows ?? [], page);
  return { ...rest, rows: known(shown.map(read)) };
}

// ── The agency ───────────────────────────────────────────────────────────────

/** What still needs somebody comes longest waiting first; what is decided, latest decision first; everything, newest first. */
const queueOrder: Record<ClipShow, [column: 'waiting_since' | 'decided_at' | 'submitted_at', ascending: boolean]> = {
  waiting: ['waiting_since', true],
  needs_changes: ['waiting_since', true],
  approved: ['decided_at', false],
  rejected: ['decided_at', false],
  all: ['submitted_at', false],
};

export async function reviewQueue({ show, campaignId, platform, page }: { show: ClipShow; campaignId?: string; platform?: Platform; page: number }): Promise<Page<QueueItem>> {
  const supabase = await createClient();
  const [column, ascending] = queueOrder[show];
  const rows = dataOf(
    'review queue',
    await supabase
      .rpc('clip_review_queue', { p_show: show, p_campaign: campaignId, p_platform: platform })
      .order(column, { ascending })
      .order('clip_id')
      .range(...rangeOf(page)),
  );
  return shownOf(rows, page, queueItemOf);
}

/** The clip that has waited longest, other than the one just looked at. Null when nothing else waits. */
export async function nextWaitingClip(exceptId: string): Promise<string | null> {
  const supabase = await createClient();
  const rows = dataOf(
    'review queue',
    await supabase.rpc('clip_review_queue', { p_show: 'waiting' }).neq('clip_id', exceptId).order('waiting_since').order('clip_id').limit(1),
  );
  return rows?.[0]?.clip_id ?? null;
}

/** The reasons a decision may give, in the agency's order. Which of them fit a decision is `reasonsFor` (offers.ts). */
export async function reasonCodes(): Promise<ReasonCode[]> {
  const supabase = await createClient();
  const rows = dataOf(
    'reasons',
    await supabase.from('rejection_reasons').select('code, kind, label_ar, label_en, active, sort').eq('active', true).order('sort').order('code'),
  );
  return known((rows ?? []).map(reasonCodeOf));
}

// ── One clip ─────────────────────────────────────────────────────────────────

/**
 * One clip as its reviewer or its clipper reads it; `audience` says which. Null for everybody
 * else, the client included: a client reads its list only. Asked once per request, because
 * the page and its tab title both need it.
 */
export const clipDetail = cache(async (id: string): Promise<ClipDetail | null> => {
  const supabase = await createClient();
  return clipDetailOf(dataOf('clip', await supabase.rpc('clip_detail', { p_clip: id })));
});

/** What the browser tab says about a clip: its campaign's title. */
export async function clipTitle(id: string): Promise<{ ar: string; en: string | null } | null> {
  const detail = await clipDetail(id);
  return detail && { ar: detail.campaign.title_ar, en: detail.campaign.title_en };
}

// ── The clipper ──────────────────────────────────────────────────────────────

/** The clipper's own clips, newest first. */
export async function myClips({ show, campaignId, page }: { show: ClipShow; campaignId?: string; page: number }): Promise<Page<MyClip>> {
  const supabase = await createClient();
  const rows = dataOf(
    'clips',
    await supabase
      .rpc('clipper_clips', { p_show: show, p_campaign: campaignId })
      .order('submitted_at', { ascending: false })
      .order('clip_id')
      .range(...rangeOf(page)),
  );
  return shownOf(rows, page, myClipOf);
}

/**
 * What the submit form can offer: every campaign the clipper is in, with whether it takes a
 * clip now and why not, and their verified accounts. Campaigns still running come first, so
 * that the 200 rows one call answers never leave out a running one for one long over.
 */
export async function submitChoices(): Promise<{ campaigns: SubmitCampaign[]; accounts: MyAccount[] }> {
  const clipper = (await getSessionContext())?.clipper;
  if (!clipper) return { campaigns: [], accounts: [] };
  const supabase = await createClient();
  const [joined, accounts] = await Promise.all([
    supabase
      .from('clipper_campaigns')
      .select('id, title_ar, title_en, platforms, status, starts_at, ends_at, submissions_closed_at, participation, accepted_terms_version, current_terms_version')
      .eq('joined', true)
      .order('status')
      .order('starts_at', { ascending: false })
      .order('id'),
    myAccounts(),
  ]);
  const now = new Date();
  return {
    campaigns: (dataOf('campaigns', joined) ?? []).map((row) => ({
      id: row.id,
      title_ar: row.title_ar,
      title_en: row.title_en,
      platforms: row.platforms,
      standing: submitStandingOf(row, clipper.status, now),
    })),
    accounts: accounts.filter(({ state }) => state === 'verified'),
  };
}

// ── The client ───────────────────────────────────────────────────────────────

/** The clips of one client's campaigns, latest arrival first. */
export async function brandClips(orgId: string, { show, campaignId, page }: { show: BrandShow; campaignId?: string; page: number }): Promise<Page<BrandClip>> {
  const supabase = await createClient();
  const rows = dataOf(
    'clips',
    await supabase
      .rpc('brand_clips', { p_org: orgId, p_show: show, p_campaign: campaignId })
      .order('waiting_since', { ascending: false })
      .order('clip_id')
      .range(...rangeOf(page)),
  );
  return shownOf(rows, page, brandClipOf);
}

// ── Every side ───────────────────────────────────────────────────────────────

/** How many clips stand where, for the side that asks. Null for someone who is not on it. */
export async function clipCounts({ side, campaignId, orgId }: { side: 'agency' | 'brand' | 'clipper'; campaignId?: string; orgId?: string }): Promise<ClipCounts | null> {
  const supabase = await createClient();
  return clipCountsOf(dataOf('clip counts', await supabase.rpc('clip_counts', { p_side: side, p_campaign: campaignId, p_org: orgId })));
}
