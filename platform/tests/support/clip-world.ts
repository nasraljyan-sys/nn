// People, accounts and clips for tests that need a clip in a given state. Not a test itself.
//
// Built on campaign-world.ts and in the same way: every step is the real command, called
// through the Data API with the token of a person allowed to call it. The one thing written
// straight into the database is a deadline moved into the past, for a clip whose time to fix
// has run out: nobody can wait for that.
//
// Every address and account is invented. Nothing is opened, here or by the application.
//
// A clip, like the campaign it belongs to, cannot be deleted again.
import { randomBytes, randomInt } from 'node:crypto';
import type { Database } from '../../lib/supabase/database.types';
import { agencyPerson, as, campaignAt, clipperPerson, type CampaignOptions, type CampaignWorld, type WorldClient, type WorldPerson } from './campaign-world';
import { adminClient, stackPool } from './stack';

type Enums = Database['public']['Enums'];
type Platform = Enums['platform_t'];
type Opinion = Extract<Enums['review_decision'], 'approve' | 'reject'>;

const unique = () => randomBytes(12).toString('hex');
/** So many digits, the first of them not zero. */
const digits = (count: number) => String(randomInt(1, 10)) + Array.from({ length: count - 1 }, () => randomInt(0, 10)).join('');

/** The address of a clip that does not exist, a different one each time. Only TikTok and X name the account in it. */
export function sampleLink(platform: Platform, handle = 'invented.account'): string {
  switch (platform) {
    case 'tiktok':
      return `https://www.tiktok.com/@${handle}/video/${digits(19)}`;
    case 'instagram':
      return `https://www.instagram.com/reel/${unique().slice(0, 11)}/`;
    case 'youtube':
      return `https://www.youtube.com/shorts/${unique().slice(0, 10)}A`;
    case 'snapchat':
      return `https://www.snapchat.com/spotlight/${unique()}`;
    case 'x':
      return `https://x.com/${handle}/status/${digits(19)}`;
  }
}

let reviewer: Promise<WorldPerson> | undefined;
/** One reviewer per test process: turning on two-step verification each time is slow. */
export function sharedReviewer(): Promise<WorldPerson> {
  reviewer ??= agencyPerson(['reviewer']);
  reviewer.catch(() => (reviewer = undefined));
  return reviewer;
}

/** A new account of this clipper's, checked by the agency. A clipper may add ten a day. */
export async function verifiedAccount(clipper: WorldPerson, platform: Platform = 'tiktok'): Promise<{ accountId: string; handle: string }> {
  const handle = `clip_${unique().slice(0, 10)}`;
  const { account_id: accountId } = await as<{ account_id: string }>(clipper, 'cmd_social_account_add', {
    p_platform: platform,
    p_handle: handle,
    p_consent_version: 'test',
  });
  await as(clipper, 'cmd_social_account_request_check', { p_account: accountId });
  await as(await sharedReviewer(), 'cmd_social_account_verify', { p_account: accountId, p_verified: true });
  return { accountId, handle };
}

/** The clipper's verified account on this platform: the first they have, otherwise a new one. */
async function accountOn(clipper: WorldPerson, platform: Platform): Promise<{ accountId: string; handle: string }> {
  const accounts = await as<{ account_id: string; platform: Platform; handle: string; state: string }[]>(clipper, 'my_social_accounts');
  const known = accounts.find((account) => account.platform === platform && account.state === 'verified');
  return known ? { accountId: known.account_id, handle: known.handle } : verifiedAccount(clipper, platform);
}

export type ClipTarget = 'submitted' | 'in_review' | 'needs_changes' | 'resubmitted' | 'approved' | 'rejected' | 'expired';

export interface ClipOptions {
  /** A running campaign to use instead of a new one, with whoever is in it already. */
  world?: CampaignWorld;
  /** Anything `campaignAt` takes, for the new campaign. */
  campaign?: CampaignOptions;
  /** An approved clipper. Joins the campaign when they have not. */
  clipper?: WorldPerson;
  /** The platforms a world campaign takes. */
  platform?: 'tiktok' | 'youtube';
  /** Whether the new campaign asks the client for an opinion. An `opinion` turns it on. */
  clientCanReview?: boolean;
  /** What the client's owner says of the clip, in the round it ends in and before the agency decides. */
  opinion?: Opinion;
  /** The code of the change request or the rejection. */
  reason?: string;
  /** What the reviewer writes beside it. */
  note?: string;
}

export interface ClipWorld {
  clipId: string;
  campaignId: string;
  orgId: string;
  /** The address as it was stored. */
  url: string;
  accountId: string;
  handle: string;
  people: { clipper: WorldPerson; reviewer: WorldPerson; client: WorldClient; opinionBy?: WorldClient };
}

/** Joins, unless they are in it. The instructions they accept are the ones in force. */
async function join(clipper: WorldPerson, campaignId: string): Promise<void> {
  const campaigns = clipper.session.client.from('clipper_campaigns').select('joined, current_terms_version').eq('id', campaignId);
  const { data, error } = await campaigns.maybeSingle();
  if (error || !data) throw new Error(`the clipper does not see the campaign: ${error?.message ?? 'no row'}`);
  if (!data.joined) await as(clipper, 'cmd_campaign_join', { p_campaign: campaignId, p_terms_version: data.current_terms_version });
}

/**
 * A clip in the given state: submitted from a verified account into a running campaign, then
 * opened by a reviewer, sent back, resubmitted, accepted, rejected, or closed by the periodic
 * task because its time to fix ran out (`expired`). That task closes every clip that is due,
 * not only this one.
 */
export async function clipAt(target: ClipTarget, options: ClipOptions = {}): Promise<ClipWorld> {
  const { platform = 'tiktok', opinion } = options;
  const clipper = options.clipper ?? options.world?.people.clipper ?? options.campaign?.clipper ?? (await clipperPerson());
  const world =
    options.world ??
    (await campaignAt('joined', {
      ...options.campaign,
      clipper,
      terms: { client_can_review: options.clientCanReview ?? opinion !== undefined, ...options.campaign?.terms },
    }));
  await join(clipper, world.campaignId);

  const { accountId, handle } = await accountOn(clipper, platform);
  const { clip_id: clipId, url } = await as<{ clip_id: string; url: string }>(clipper, 'cmd_clip_submit', {
    p_campaign: world.campaignId,
    p_social_account: accountId,
    p_url: sampleLink(platform, handle),
  });
  const people: ClipWorld['people'] = { clipper, reviewer: await sharedReviewer(), client: world.people.client };
  const clip = { p_clip: clipId };
  const note = options.note ?? 'أضف وسم الحملة إلى وصف المقطع.';
  const decide = (decision: Enums['review_decision'], reason?: string) =>
    as(people.reviewer, 'cmd_clip_review', { ...clip, p_decision: decision, ...(reason ? { p_reason_code: reason, p_note: note } : {}) });
  const giveOpinion = async () => {
    if (!opinion) return;
    people.opinionBy = world.people.client;
    const why = opinion === 'reject' ? { p_reason_code: 'R1', p_note: 'المقطع من حلقة لم نعتمدها.' } : {};
    await as(people.opinionBy, 'cmd_clip_client_review', { ...clip, p_decision: opinion, ...why });
  };

  if (target !== 'resubmitted') await giveOpinion();
  switch (target) {
    case 'submitted':
      break;
    case 'in_review':
      await as(people.reviewer, 'cmd_clip_start_review', clip);
      break;
    case 'approved':
      await decide('approve');
      break;
    case 'rejected':
      await decide('reject', options.reason ?? 'R1');
      break;
    case 'needs_changes':
      await decide('request_changes', options.reason ?? 'F1');
      break;
    case 'resubmitted':
      await decide('request_changes', options.reason ?? 'F1');
      await as(clipper, 'cmd_clip_resubmit', { ...clip, p_note: 'أضفت الوسم.' });
      await giveOpinion();
      break;
    case 'expired': {
      await decide('request_changes', options.reason ?? 'F1');
      await stackPool().query(`update public.clips set fix_deadline = now() - interval '1 minute' where id = $1`, [clipId]);
      const { error } = await adminClient().rpc('cmd_run_due_clips');
      if (error) throw new Error(`cmd_run_due_clips: ${error.message}`);
      break;
    }
  }
  return { clipId, campaignId: world.campaignId, orgId: world.orgId, url, accountId, handle, people };
}
