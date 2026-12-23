// People and campaigns for tests that need a campaign in a given state. Not a test itself.
//
// People are made the way the browser fixtures and the direct API tests make them: a real
// account from the auth service, their rows straight in the database, and a real session.
// A campaign is then walked to its state by the real commands, each called through the Data
// API with the token of a person allowed to call it — so whatever this builds is something
// the system can really arrive at.
//
// Everybody's password is `PASSWORD` (tests/support/stack.ts): sign them in on a page with
// their email. Agency staff have two-step verification on, so on a page they also need a
// code from their `secret`; a browser test is usually better off with a fresh `agencyMember`.
//
// A campaign that has changed state cannot be deleted again (its history is append-only).
// `closeStackPool` is the caller's to call.
import { randomUUID } from 'node:crypto';
import { dayEndIso, dayStartIso, todayInRiyadh } from '../../lib/dates';
import type { Database } from '../../lib/supabase/database.types';
import type { SampleFile } from './sample-files';
import { addAuthenticator, adminClient, createAccount, signIn, stackPool, type Session } from './stack';

type Enums = Database['public']['Enums'];
type AgencyRole = Exclude<Enums['member_role'], 'brand_owner' | 'brand_member'>;
type Permission = 'request_campaign' | 'review_clips' | 'view_billing' | 'manage_team';

export interface WorldPerson {
  id: string;
  email: string;
  name: string;
  /** A session as a browser would hold: the public key and this person's own token. */
  session: Session;
  /** Agency staff only: what their authenticator app would hold. */
  secret?: string;
}
export interface WorldClient extends WorldPerson {
  orgId: string;
}

const one = async <T>(text: string, params: unknown[]): Promise<T> => (await stackPool().query(text, params)).rows[0] as T;

async function person(label: string, name: string, rows: (id: string) => Promise<unknown>): Promise<WorldPerson> {
  const email = `${label}-${randomUUID().slice(0, 8)}@example.test`;
  const id = await createAccount(email);
  await stackPool().query('insert into public.profiles (id, full_name) values ($1, $2)', [id, name]);
  await rows(id);
  return { id, email, name, session: await signIn(email) };
}

/** A member of the agency with these roles, the second step done. */
export async function agencyPerson(roles: AgencyRole[]): Promise<WorldPerson> {
  const member = await person('world-agency', 'سارة من الوكالة', (id) =>
    stackPool().query(
      `insert into public.memberships (user_id, org_id, roles) select $1, id, $2::public.member_role[] from public.organizations where type = 'agency'`,
      [id, roles],
    ),
  );
  return { ...member, secret: await addAuthenticator(member.session) };
}

/** A new client organisation and its owner. */
export async function clientWithOwner(name = 'عميل الاختبار', nameEn = 'Test client'): Promise<WorldClient> {
  const { id: orgId } = await one<{ id: string }>(
    `insert into public.organizations (type, name_ar, name_en) values ('brand', $1, $2) returning id`,
    [name, nameEn],
  );
  const owner = await person('world-client', 'نورة المالكة', (id) =>
    stackPool().query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [id, orgId]),
  );
  return { ...owner, orgId };
}

/** A member of a client with exactly these permissions. */
export async function clientMember(orgId: string, permissions: Permission[]): Promise<WorldClient> {
  const member = await person('world-member', 'خالد العضو', (id) =>
    stackPool().query(`insert into public.memberships (user_id, org_id, roles, permissions) values ($1, $2, '{brand_member}', $3)`, [
      id,
      orgId,
      JSON.stringify(Object.fromEntries(permissions.map((permission) => [permission, true]))),
    ]),
  );
  return { ...member, orgId };
}

export async function clipperPerson(status: Enums['clipper_status'] = 'approved'): Promise<WorldPerson> {
  return person('world-clipper', 'ريان الكليبر', (id) =>
    stackPool().query('insert into public.clipper_profiles (user_id, display_name, status) values ($1, $2, $3)', [id, 'ريان الكليبر', status]),
  );
}

/** Calls a command or a reader as this person. A refusal is thrown with the command's name and its code. */
export async function as<T = unknown>(who: WorldPerson, name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await who.session.client.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}${error.details ? ` (${error.details})` : ''}`);
  return data as T;
}

/**
 * How a command or a reader refuses this person: its code, with the words beside it when it
 * names any (`TERMS_INCOMPLETE: instructions`), and PostgreSQL's own `42501` for a function
 * that may not be called at all. Null when it was not refused.
 */
export async function refusal(who: WorldPerson, name: string, args: Record<string, unknown> = {}): Promise<string | null> {
  const { error } = await who.session.client.rpc(name, args);
  if (!error) return null;
  if (error.code === '42501') return error.code;
  return error.details ? `${error.message}: ${error.details}` : error.message;
}

/** The commercial terms a world campaign gets: from today, for thirty days. Amounts are halalas. */
export function worldTerms(changes: Record<string, unknown> = {}): Record<string, unknown> {
  const inThirtyDays = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return {
    pricing_model: 'cpm',
    rate_per_1000: 500,
    fixed_reward: null,
    rewards_budget: 1_000_000,
    fee_model: { type: 'percent', percent: 20 },
    min_views: 1000,
    clip_cap: 50_000,
    clipper_cap: 200_000,
    starts_at: dayStartIso(todayInRiyadh()),
    ends_at: dayEndIso(todayInRiyadh(inThirtyDays)),
    review_reserve_pct: 10,
    close_submissions_pct: 90,
    earning_window_days: 30,
    hold_days: 3,
    client_can_review: false,
    audience_rule: '',
    ...changes,
  };
}

export type CampaignTarget = Enums['campaign_status'] | 'joined';

export interface CampaignOptions {
  /** People to use instead of new ones. The staff members are otherwise shared by every campaign of one test process. */
  client?: WorldClient;
  manager?: WorldPerson;
  finance?: WorldPerson;
  /** The agency's owner, who alone cancels a running campaign. */
  agencyOwner?: WorldPerson;
  /** Joins once the campaign is active. Made when the target is `joined`. */
  clipper?: WorldPerson;
  title?: string;
  /** The English title. Without it a campaign given a `title` has none. */
  titleEn?: string;
  /** What the link to raw footage is called. */
  footage?: string;
  /** Where that link leads. */
  footageUrl?: string;
  objective?: string;
  category?: string;
  /** Replaces the instructions clippers accept: any of `p_body_ar`, `p_body_en`, `p_requirements`. */
  instructions?: Record<string, unknown>;
  /** Changes to `worldTerms()`. */
  terms?: Record<string, unknown>;
  /** The state a `cancelled` campaign was cancelled in. */
  cancelFrom?: 'draft' | 'in_review' | 'approved' | 'active';
}

export interface CampaignWorld {
  campaignId: string;
  orgId: string;
  people: { client: WorldClient; manager?: WorldPerson; finance?: WorldPerson; agencyOwner?: WorldPerson; clipper?: WorldPerson };
}

const staff = new Map<AgencyRole, Promise<WorldPerson>>();
/** One person per role and test process: turning on two-step verification each time is slow. */
function shared(role: AgencyRole): Promise<WorldPerson> {
  const known = staff.get(role) ?? agencyPerson([role]);
  staff.set(role, known);
  known.catch(() => staff.delete(role));
  return known;
}

const order = ['draft', 'in_review', 'approved', 'active'] as const;

/**
 * A campaign in the given state: a draft with one link to raw footage, sent for review,
 * given terms and instructions, approved, funded in simulation, activated — and then
 * joined, paused, completed, settled or cancelled. `joined` is an active campaign with a
 * clipper in it. No file is uploaded.
 */
export async function campaignAt(target: CampaignTarget, options: CampaignOptions = {}): Promise<CampaignWorld> {
  const client = options.client ?? (await clientWithOwner());
  const people: CampaignWorld['people'] = { client };
  const manager = async () => (people.manager ??= options.manager ?? (await shared('campaign_manager')));
  const finance = async () => (people.finance ??= options.finance ?? (await shared('finance')));

  const campaignId = await as<string>(client, 'cmd_campaign_create_draft', {
    p_org_id: client.orgId,
    p_title_ar: options.title ?? 'حملة الاختبار',
    p_title_en: options.titleEn ?? (options.title ? null : 'Test campaign'),
    p_objective: options.objective ?? 'تعريف المشاهدين بالبودكاست الجديد',
    p_audience_note: null,
    p_category: options.category ?? 'بودكاست',
    p_platforms: ['tiktok', 'youtube'],
    p_requested_budget: 1_000_000,
  });
  const campaign = { p_campaign: campaignId };
  const world: CampaignWorld = { campaignId, orgId: client.orgId, people };
  await as(client, 'cmd_campaign_add_link', { ...campaign, p_url: options.footageUrl ?? 'https://example.com/raw/episode-12', p_kind: 'raw', p_title: options.footage ?? 'الحلقة ١٢' });

  // How far along the straight path to go before the last step, if there is one.
  const furthest = target === 'cancelled' ? (options.cancelFrom ?? 'active') : (order.find((state) => state === target) ?? 'active');
  const reaches = (state: (typeof order)[number]) => order.indexOf(furthest) >= order.indexOf(state);

  if (reaches('in_review')) await as(client, 'cmd_campaign_submit', campaign);
  if (reaches('approved')) {
    await as(await manager(), 'cmd_campaign_set_terms', { ...campaign, p_terms: worldTerms(options.terms) });
    await as(await manager(), 'cmd_campaign_publish_terms', {
      ...campaign,
      p_body_ar: 'قصّ المقطع كما هو دون تغيير في كلام الضيف، واذكر اسم البودكاست.',
      p_body_en: 'Cut the clip as it is, without changing what the guest says, and name the podcast.',
      p_requirements: { hashtags: ['podcast'], disclosure: true },
      ...options.instructions,
      p_change_note: null,
      p_changes: {},
    });
    await as(await manager(), 'cmd_campaign_approve', campaign);
  }
  if (reaches('active')) {
    const { due } = await as<{ due: { total: number } }>(await finance(), 'campaign_funding', campaign);
    await as(await finance(), 'cmd_funding_record', { ...campaign, p_amount: due.total, p_method: 'simulated', p_provider_ref: null, p_idempotency_key: randomUUID() });
    await as(await finance(), 'cmd_funding_confirm', campaign);
    await as(await manager(), 'cmd_campaign_activate', campaign);
    const clipper = options.clipper ?? (target === 'joined' ? await clipperPerson() : undefined);
    if (clipper) {
      people.clipper = clipper;
      await as(clipper, 'cmd_campaign_join', { ...campaign, p_terms_version: 1 });
    }
  }

  if (target === 'paused') await as(await manager(), 'cmd_campaign_pause', { ...campaign, p_reason: 'مراجعة المادة مع العميل' });
  if (target === 'completed' || target === 'settled') await as(await manager(), 'cmd_campaign_complete', campaign);
  if (target === 'settled') await as(await finance(), 'cmd_campaign_settle', campaign);
  if (target === 'cancelled') {
    const reason = { ...campaign, p_reason: 'تغيّرت خطة الإطلاق' };
    if (furthest === 'active') {
      people.agencyOwner = options.agencyOwner ?? (await shared('agency_owner'));
      await as(people.agencyOwner, 'cmd_campaign_cancel', reason);
    } else {
      await as(client, 'cmd_campaign_cancel', reason);
    }
  }
  return world;
}

/** Sends a file to a place the database gave this person, and says what the server would have found inside it. */
export async function sendTo(who: WorldPerson, bucket: string, path: string, sample: SampleFile): Promise<void> {
  const files = who.session.client.storage.from(bucket);
  const place = await files.createSignedUploadUrl(path);
  if (place.error) throw new Error(`upload address: ${place.error.message}`);
  const sent = await files.uploadToSignedUrl(path, place.data.token, new Blob([new Uint8Array(sample.buffer)], { type: sample.mimeType }));
  if (sent.error) throw new Error(`upload: ${sent.error.message}`);
  const found = await adminClient().rpc('cmd_file_attest', { p_bucket: bucket, p_path: path, p_mime: sample.mimeType, p_size: sample.buffer.length });
  if (found.error) throw new Error(`cmd_file_attest: ${found.error.message}`);
}

/**
 * Puts a real file into a campaign the way a browser and the server do it together: a place
 * for it, the bytes to storage, what the server found inside, and then the item. The server's
 * own look inside the file is tested in tests/stack/upload-path.test.ts; here its answer is
 * taken from the sample. Returns the item's id.
 */
export async function addFile(who: WorldPerson, campaignId: string, sample: SampleFile, item: { kind: Enums['asset_kind']; title: string }): Promise<string> {
  const { bucket, path } = await as<{ bucket: string; path: string }>(who, 'cmd_campaign_prepare_upload', {
    p_campaign: campaignId,
    p_mime: sample.mimeType,
    p_size: sample.buffer.length,
  });
  await sendTo(who, bucket, path, sample);
  return as<string>(who, 'cmd_campaign_add_asset', { p_campaign: campaignId, p_path: path, p_kind: item.kind, p_title: item.title });
}
