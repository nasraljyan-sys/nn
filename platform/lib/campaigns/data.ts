import 'server-only';
import { getSessionContext } from '@/lib/auth/context';
import { errorCodeOf } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import {
  campaignRowOf,
  clipperCampaignOf,
  clipperTermsOf,
  contentItemOf,
  fundingOf,
  termsVersionOf,
  timelineEntryOf,
  uploadRulesOf,
} from './narrow';
import { pageOf, rangeOf } from './paging';
import { dataOf, known } from './read';
import type {
  CampaignListItem,
  CampaignRow,
  CampaignStats,
  CampaignStatus,
  ClientStatus,
  ClipperCampaign,
  ClipperContentItem,
  ClipperTerms,
  ContentItem,
  Funding,
  FundingRecord,
  Page,
  Participant,
  Platform,
  TermsDefaults,
  TermsVersion,
  TimelineEntry,
  TimelineKind,
  UploadRules,
} from './types';

/**
 * What the campaign pages read. Everything goes through the person's own session, so Row
 * Level Security has filtered it before it arrives: what is not theirs is simply not there,
 * and reads as null or an empty list. Ids are checked by the page (`isUuid`) beforehand.
 *
 * Lists are newest first, 50 a page. The Data API answers at most 200 rows to one call and
 * says nothing about the rest, so whatever can grow beyond that is read page by page.
 */

// ── Lists of campaigns ───────────────────────────────────────────────────────

const listColumns =
  'id, code, title_ar, title_en, status, platforms, requested_budget, rewards_budget, starts_at, ends_at, created_at, updated_at, pause_requested_at, is_demo, org_id, client:organizations!campaigns_org_id_fkey(name_ar, name_en)';

/** The states of a campaign that still needs somebody, and of one that is over. */
const currentStates: CampaignStatus[] = ['draft', 'in_review', 'approved', 'active', 'paused'];
const pastStates: CampaignStatus[] = ['completed', 'cancelled', 'settled'];

async function campaignPage({ statuses, orgId, page }: { statuses?: CampaignStatus[]; orgId?: string; page: number }): Promise<Page<CampaignListItem>> {
  const supabase = await createClient();
  let query = supabase.from('campaigns').select(listColumns);
  if (statuses) query = query.in('status', statuses);
  if (orgId) query = query.eq('org_id', orgId);
  const rows = dataOf('campaigns', await query.order('created_at', { ascending: false }).order('id').range(...rangeOf(page)));
  return pageOf(
    (rows ?? []).map(({ client, ...row }) => ({ ...row, client_name_ar: client?.name_ar ?? '', client_name_en: client?.name_en ?? null })),
    page,
  );
}

/** For the agency: every client's campaigns, or those of one state or one client. */
export async function listCampaigns({ status, orgId, page }: { status?: CampaignStatus; orgId?: string; page: number }): Promise<Page<CampaignListItem>> {
  return campaignPage({ statuses: status && [status], orgId, page });
}

/** For a client: its own campaigns. */
export async function brandCampaigns(orgId: string, { show, page }: { show: 'current' | 'past' | 'all'; page: number }): Promise<Page<CampaignListItem>> {
  return campaignPage({ statuses: show === 'all' ? undefined : show === 'past' ? pastStates : currentStates, orgId, page });
}

export async function countCampaigns({ orgId, statuses }: { orgId?: string; statuses?: CampaignStatus[] } = {}): Promise<number> {
  const supabase = await createClient();
  let query = supabase.from('campaigns').select('id', { count: 'exact', head: true });
  if (statuses) query = query.in('status', statuses);
  if (orgId) query = query.eq('org_id', orgId);
  const { count, error } = await query;
  return dataOf('campaign count', { data: count, error }) ?? 0;
}

// ── One campaign ─────────────────────────────────────────────────────────────

export interface AgencyCampaign {
  campaign: CampaignRow;
  client: { id: string; name_ar: string; name_en: string | null; status: ClientStatus };
  /** Null until the campaign has run: the row is made at its activation. */
  stats: CampaignStats | null;
}

export async function agencyCampaign(id: string): Promise<AgencyCampaign | null> {
  const supabase = await createClient();
  const row = dataOf(
    'campaign',
    await supabase
      .from('campaigns')
      .select('*, client:organizations!campaigns_org_id_fkey(id, name_ar, name_en, status), stats:campaign_stats(clippers_count, remaining)')
      .eq('id', id)
      .maybeSingle(),
  );
  if (!row) return null;
  const { client, stats, ...campaign } = row;
  // Whoever sees every campaign sees every client; anybody else has no business on the agency's page.
  return client ? { campaign: campaignRowOf(campaign), client, stats } : null;
}

export async function brandCampaign(orgId: string, id: string): Promise<{ campaign: CampaignRow; stats: CampaignStats | null } | null> {
  const supabase = await createClient();
  const row = dataOf(
    'campaign',
    await supabase.from('campaigns').select('*, stats:campaign_stats(clippers_count, remaining)').eq('id', id).eq('org_id', orgId).maybeSingle(),
  );
  if (!row) return null;
  const { stats, ...campaign } = row;
  return { campaign: campaignRowOf(campaign), stats };
}

/** Only what the browser tab says. A title that cannot be read is no reason to fail the page, so no error here. */
export async function campaignName(id: string): Promise<{ ar: string; en: string | null } | null> {
  const supabase = await createClient();
  const { data } = await supabase.from('campaigns').select('ar:title_ar, en:title_en').eq('id', id).maybeSingle();
  return data;
}

/** Files and links, in the order they were added. */
export async function campaignContent(id: string): Promise<ContentItem[]> {
  const supabase = await createClient();
  return known((dataOf('campaign content', await supabase.rpc('campaign_content', { p_campaign: id })) ?? []).map(contentItemOf));
}

/** Every version of the instructions, newest first. */
export async function campaignVersions(id: string): Promise<TermsVersion[]> {
  const supabase = await createClient();
  const rows = dataOf(
    'instructions',
    await supabase
      .from('campaign_terms_versions')
      .select('version, body_ar, body_en, requirements, change_note, published_at')
      .eq('campaign_id', id)
      .order('version', { ascending: false }),
  );
  return (rows ?? []).map(termsVersionOf);
}

/** The campaign's history, newest first. The reader itself answers oldest first, and would lose the newest beyond 200. */
export async function campaignTimeline(id: string, page: number): Promise<Page<TimelineEntry>> {
  const supabase = await createClient();
  const rows = dataOf('campaign history', await supabase.rpc('campaign_timeline', { p_campaign: id }).order('at', { ascending: false }).range(...rangeOf(page)));
  // Counted before narrowing, so that a row that cannot be read does not hide the next page.
  const { rows: shown, ...rest } = pageOf(rows ?? [], page);
  return { ...rest, rows: known(shown.map(timelineEntryOf)) };
}

/** The last time something happened: who returned the draft (`'state', 'draft'`), who asked for the pause. */
export async function timelineLatest(id: string, kind: TimelineKind, toStatus?: CampaignStatus): Promise<TimelineEntry | null> {
  const supabase = await createClient();
  let query = supabase.rpc('campaign_timeline', { p_campaign: id }).eq('kind', kind);
  if (toStatus) query = query.eq('to_status', toStatus);
  const rows = dataOf('campaign history', await query.order('at', { ascending: false }).limit(1));
  return timelineEntryOf(rows?.[0]);
}

// ── Money ────────────────────────────────────────────────────────────────────

/** Where the funding stands, or null for someone who may not see it. */
export async function campaignFunding(id: string): Promise<Funding | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('campaign_funding', { p_campaign: id });
  if (error && ['FORBIDDEN', 'NOT_FOUND', 'UNAUTHENTICATED'].includes(errorCodeOf(error.message))) return null;
  return fundingOf(dataOf('campaign funding', { data, error }));
}

/** The payments recorded, newest first. Never the provider's reference, the key, or who recorded them. */
export async function fundingRecords(id: string): Promise<FundingRecord[]> {
  const supabase = await createClient();
  return (
    dataOf(
      'funding records',
      await supabase
        .from('funding_records')
        .select('id, amount, method, status, is_simulated, created_at, confirmed_at')
        .eq('campaign_id', id)
        .order('created_at', { ascending: false })
        .order('id'),
    ) ?? []
  );
}

/** The agency's current figures for three terms, shown as a hint and never filled in. Null when they cannot be read. */
export async function termsDefaults(): Promise<TermsDefaults | null> {
  const supabase = await createClient();
  const { data } = await supabase.from('settings').select('key, value').in('key', ['close_submissions_pct', 'earning_window_days', 'hold_days']);
  const figure = (key: string): number | null => {
    const value = data?.find((row) => row.key === key)?.value;
    return typeof value === 'number' ? value : null;
  };
  const close = figure('close_submissions_pct');
  const earningWindow = figure('earning_window_days');
  const hold = figure('hold_days');
  if (close === null || earningWindow === null || hold === null) return null;
  return { close_submissions_pct: close, earning_window_days: earningWindow, hold_days: hold };
}

// ── Clippers in a campaign, and uploading ────────────────────────────────────

/** For the agency: who joined, most recent first. */
export async function campaignParticipants(id: string, page: number): Promise<Page<Participant>> {
  const supabase = await createClient();
  const rows = dataOf(
    'participants',
    await supabase.rpc('campaign_participants_list', { p_campaign: id }).order('joined_at', { ascending: false }).order('clipper_id').range(...rangeOf(page)),
  );
  return pageOf(rows ?? [], page);
}

/** What an upload must respect, for the uploader to say before the first attempt. */
export async function uploadRules(): Promise<UploadRules | null> {
  const supabase = await createClient();
  return uploadRulesOf(dataOf('upload rules', await supabase.rpc('upload_rules')));
}

// ── What a clipper reads ─────────────────────────────────────────────────────
//
// Only the two views made for clippers, their own participation, and the content shown to
// them. Never the table `campaigns`: it holds the budget and the fee (BR-8.3).

export async function clipperCampaigns({ platform, page }: { platform?: Platform; page: number }): Promise<Page<ClipperCampaign>> {
  const supabase = await createClient();
  let query = supabase.from('clipper_campaigns').select('*');
  if (platform) query = query.contains('platforms', [platform]);
  const rows = dataOf('campaigns', await query.order('starts_at', { ascending: false }).order('id').range(...rangeOf(page)));
  return pageOf((rows ?? []).map(clipperCampaignOf), page);
}

export type ClipperCampaignPage =
  | { kind: 'visible'; campaign: ClipperCampaign; versions: ClipperTerms[]; removalReason: string | null }
  /** The clipper was in it, and it is no longer shown to clippers (it was cancelled). */
  | { kind: 'gone' };

export async function clipperCampaign(id: string): Promise<ClipperCampaignPage | null> {
  const me = await getSessionContext();
  if (!me) return null;
  const supabase = await createClient();
  const [campaign, versions, participation] = await Promise.all([
    supabase.from('clipper_campaigns').select('*').eq('id', id).maybeSingle(),
    supabase.from('clipper_campaign_terms').select('*').eq('campaign_id', id).order('version', { ascending: false }),
    // Their own row by name: a person who is also a client's member may read other rows.
    supabase.from('campaign_participants').select('removal_reason').eq('campaign_id', id).eq('clipper_id', me.user_id).maybeSingle(),
  ]);
  const row = dataOf('campaign', campaign);
  const mine = dataOf('participation', participation);
  if (!row) return mine ? { kind: 'gone' } : null;
  return {
    kind: 'visible',
    campaign: clipperCampaignOf(row),
    versions: (dataOf('instructions', versions) ?? []).map(clipperTermsOf),
    removalReason: mine?.removal_reason ?? null,
  };
}

/** The same for the browser tab, from the clippers' view. */
export async function clipperCampaignName(id: string): Promise<{ ar: string; en: string | null } | null> {
  const supabase = await createClient();
  const { data } = await supabase.from('clipper_campaigns').select('title_ar, title_en').eq('id', id).maybeSingle();
  return data?.title_ar ? { ar: data.title_ar, en: data.title_en } : null;
}

/** The content a joined clipper may take. Row Level Security answers everyone else with nothing. */
export async function clipperContent(id: string): Promise<ClipperContentItem[]> {
  const supabase = await createClient();
  const rows = dataOf(
    'campaign content',
    await supabase
      .from('campaign_assets')
      .select('id, kind, title, url, file_id, file:files(mime, size_bytes)')
      .eq('campaign_id', id)
      .eq('visible_to_clippers', true)
      .order('created_at')
      .order('id'),
  );
  return (rows ?? []).map(({ file, ...item }) => ({ ...item, mime: file?.mime ?? null, size_bytes: file?.size_bytes ?? null }));
}
