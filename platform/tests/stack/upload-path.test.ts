// A campaign file's whole way through the application's own code and the real services, for
// every accepted type, and everything somebody might try along it (lib/campaigns/uploads.ts,
// SECURITY-PLAN §3.5). upload-smoke.test.ts walks the shortest way once.
//
// The two form actions used here read the session from the request's cookies. There is no
// request, so that one function answers with the person `actingAs` names; the database, the
// storage service and the secret key's functions are the real ones, the latter watched so
// that a test can say they were not used.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { prepareUploadAction, removeAssetAction } from '@/lib/campaigns/content-actions';
import { downloadName } from '@/lib/campaigns/file-type';
import type { AcceptedType } from '@/lib/campaigns/types';
import { sweepStaleUploads } from '@/lib/campaigns/upkeep';
import { attachUpload, openFile, prepareUpload, type PersonClient } from '@/lib/campaigns/uploads';
import { acceptedTypes } from '@/lib/campaigns/vocabulary';
import * as system from '@/lib/supabase/system';
import { agencyPerson, as, campaignAt, clientMember, clientWithOwner, clipperPerson, type WorldClient, type WorldPerson } from '../support/campaign-world';
import { lies, samples } from '../support/sample-files';
import { emptyStack, stackPool } from '../support/stack';

const session = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => session.client }));
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }));
vi.mock('next-intl/server', () => ({ getLocale: async () => 'ar' }));
vi.mock('@/lib/supabase/system', { spy: true });

const BUCKET = 'campaign-assets';
const png = samples['image/png'].buffer;
const kind = 'raw' as const;

let agencyOwner: WorldPerson;
let manager: WorldPerson;
/** The client's owner, a colleague who may also add content, and the owner of another client. */
let owner: WorldClient;
let colleague: WorldClient;
let stranger: WorldClient;
/** A draft of the client. Tests that need another state or a campaign to fill make their own. */
let campaignId = '';

beforeAll(async () => {
  owner = await clientWithOwner();
  [agencyOwner, manager, colleague, stranger] = await Promise.all([
    agencyPerson(['agency_owner']),
    agencyPerson(['campaign_manager']),
    clientMember(owner.orgId, ['request_campaign']),
    clientWithOwner('عميل آخر'),
  ]);
  ({ campaignId } = await campaignAt('draft', { client: owner }));
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterAll(emptyStack);

// ── Shorter ways to say things ───────────────────────────────────────────────

const client = (who: WorldPerson) => who.session.client as PersonClient;
const sql = async <T>(text: string, params: unknown[] = []): Promise<T[]> => (await stackPool().query(text, params)).rows as T[];
const stored = async (path: string) => (await sql('select 1 from storage.objects where bucket_id = $1 and name = $2', [BUCKET, path])).length === 1;

/** Everything of a campaign that is in storage. */
const objectsOf = async (campaign: string) => (await sql<{ name: string }>('select name from storage.objects where bucket_id = $1 and name like $2', [BUCKET, `${campaign}/%`])).map(({ name }) => name);

async function actingAs<T>(who: WorldPerson, action: () => Promise<T>): Promise<T> {
  session.client = who.session.client;
  try {
    return await action();
  } finally {
    session.client = null;
  }
}

/** What the browser does with the address. */
const put = (address: string, bytes: Buffer, mime: string) =>
  fetch(address, { method: 'PUT', headers: { 'content-type': mime, 'x-upsert': 'false' }, body: new Uint8Array(bytes) });

async function prepared(who: WorldPerson, campaign: string, mime: AcceptedType, size: number): Promise<{ path: string; uploadUrl: string }> {
  const answer = await prepareUpload(client(who), { campaignId: campaign, mime, size });
  if (!answer.ok) throw new Error(`prepare: ${answer.code}`);
  return answer.data;
}

/** An address from the server, then the file sent to it. Returns the path. */
async function send(who: WorldPerson, campaign: string, bytes: Buffer, mime: AcceptedType, declaredSize = bytes.length): Promise<string> {
  const { path, uploadUrl } = await prepared(who, campaign, mime, declaredSize);
  const response = await put(uploadUrl, bytes, mime);
  if (response.status !== 200) throw new Error(`put: ${response.status} ${await response.text()}`);
  return path;
}

const attach = (who: WorldPerson, campaign: string, path: string, title: string | null = null) => attachUpload(client(who), { campaignId: campaign, path, kind, title });

/** Uploads and registers a file. Returns the item, its file and its path. */
async function attached(who: WorldPerson, campaign: string): Promise<{ assetId: string; fileId: string; path: string }> {
  const path = await send(who, campaign, png, 'image/png');
  const answer = await attach(who, campaign, path);
  if (!answer.ok) throw new Error(`attach: ${answer.code}`);
  const { data } = await client(who).from('campaign_assets').select('file_id').eq('id', answer.data.assetId).single();
  return { assetId: answer.data.assetId, fileId: data!.file_id!, path };
}

/** The settings screen comes with a later module: until then a limit is changed in the database, and put back. */
async function withSetting<T>(key: string, value: unknown, run: () => Promise<T>): Promise<T> {
  const [before] = await sql<{ value: unknown }>('select value from public.settings where key = $1', [key]);
  await sql('update public.settings set value = $2::jsonb where key = $1', [key, JSON.stringify(value)]);
  try {
    return await run();
  } finally {
    await sql('update public.settings set value = $2::jsonb where key = $1', [key, JSON.stringify(before!.value)]);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
describe('a file of each accepted type', () => {
  it.each(acceptedTypes)('%s: sent, recognised, registered with its real size, and downloaded as it was', async (mime) => {
    const { buffer } = samples[mime];
    const title = `ملف الحلقة 12: ${mime}`;
    // The person declares a size, and it is only a claim: here one byte.
    const path = await send(owner, campaignId, buffer, mime, 1);
    const answer = await attach(owner, campaignId, path, title);
    expect(answer).toEqual({ ok: true, data: { assetId: expect.any(String) } });

    const { data: item } = await client(owner)
      .from('campaign_assets')
      .select('title, file:files(id, bucket, path, mime, size_bytes, owner_user_id, org_id, campaign_id)')
      .eq('id', answer.ok ? answer.data.assetId : '')
      .single();
    expect(item).toMatchObject({ title, file: { bucket: BUCKET, path, mime, size_bytes: buffer.length, owner_user_id: owner.id, org_id: owner.orgId, campaign_id: campaignId } });

    const opened = await openFile(client(owner), item!.file!.id);
    if (!opened.ok) throw new Error(`open: ${opened.code}`);
    const download = await fetch(opened.data.url);
    expect(download.status).toBe(200);
    expect(download.headers.get('content-type')).toBe(mime);
    const disposition = decodeURIComponent(download.headers.get('content-disposition') ?? '');
    expect(disposition).toMatch(/^attachment/);
    expect(disposition).toContain(downloadName(title, mime));
    expect(Buffer.from(await download.arrayBuffer()).equals(buffer)).toBe(true);
  });
});

describe('a file that is not what it is said to be', () => {
  it.each([
    ['a page sent as a picture', lies.html, 'image/png'],
    ['an archive sent as a document', lies.zip, 'application/pdf'],
    ['a sound file sent as a film', lies.audio, 'video/mp4'],
    // An accepted type, but not the one storage wrote down and would serve it as.
    ['a JPEG picture sent as PNG', samples['image/jpeg'].buffer, 'image/png'],
  ] as const)('%s is stored on the browser’s word, then refused and deleted', async (_label, bytes, mime) => {
    const path = await send(owner, campaignId, bytes, mime);
    expect(await stored(path)).toBe(true);
    expect((await system.readUploadHead(BUCKET, path))?.storedType).toBe(mime);
    expect(await attach(owner, campaignId, path)).toEqual({ ok: false, code: 'FILE_TYPE_NOT_ALLOWED' });
    expect(await stored(path)).toBe(false);
  });

  it('a picture larger than a picture may be is refused, whether its size was admitted or not', async () => {
    const { campaignId: own } = await campaignAt('draft', { client: owner });
    const large = Buffer.concat([png, Buffer.alloc(1024 * 1024)]);
    await withSetting('upload_limits_mb', { video: 1024, image: 1, document: 20 }, async () => {
      // Admitted: no address is given out.
      expect(await prepareUpload(client(owner), { campaignId: own, mime: 'image/png', size: large.length })).toMatchObject({ ok: false, code: 'FILE_TOO_LARGE' });
      // Not admitted: storage, whose own limit is the largest of the three, takes it. The server counts.
      const path = await send(owner, own, large, 'image/png', 100);
      expect(await attach(owner, own, path)).toEqual({ ok: false, code: 'FILE_TOO_LARGE' });
      expect(await stored(path)).toBe(false);
      // One of the allowed size still goes through.
      expect(await attach(owner, own, await send(owner, own, png, 'image/png'))).toMatchObject({ ok: true });
    });
    expect(await objectsOf(own)).toHaveLength(1);
    expect(await as(owner, 'upload_rules')).toMatchObject({ limits_mb: { image: 20 } }); // the limit is back
  });
});

describe('a path is good for one person, one campaign and one file', () => {
  it('a path nobody prepared gets no address, and nothing can be registered at it', async () => {
    const path = `${campaignId}/${randomUUID()}`;
    const { data, error } = await client(owner).storage.from(BUCKET).createSignedUploadUrl(path);
    expect(data).toBeNull();
    expect(error?.message).toMatch(/row-level security/);
    expect(await attach(owner, campaignId, path)).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
  });

  it('a path prepared by somebody else gets no address, and their upload is neither taken nor harmed', async () => {
    const path = await send(owner, campaignId, png, 'image/png');
    const { path: unused } = await prepared(owner, campaignId, 'image/png', png.length);
    for (const theirs of [path, unused]) expect((await client(colleague).storage.from(BUCKET).createSignedUploadUrl(theirs)).data, theirs).toBeNull();
    expect(await attach(colleague, campaignId, path)).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
    expect(await stored(path)).toBe(true);
    expect(await attach(owner, campaignId, path)).toMatchObject({ ok: true });
  });

  it('somebody who cannot see the campaign is told it is not there, before the secret key is used', async () => {
    const path = await send(owner, campaignId, png, 'image/png');
    vi.clearAllMocks();
    expect(await prepareUpload(client(stranger), { campaignId, mime: 'image/png', size: png.length })).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect(await attach(stranger, campaignId, path)).toEqual({ ok: false, code: 'NOT_FOUND' });
    for (const secret of [system.readUploadHead, system.attestUpload, system.discardUpload]) expect(secret).not.toHaveBeenCalled();
    expect(await stored(path)).toBe(true);
    // The watch itself works: for its owner the same functions are used.
    expect(await attach(owner, campaignId, path)).toMatchObject({ ok: true });
    expect(system.readUploadHead).toHaveBeenCalledWith(BUCKET, path);
  });

  it('a path of another campaign is refused as it stands', async () => {
    const { campaignId: other } = await campaignAt('draft', { client: owner });
    const path = await send(owner, other, png, 'image/png');
    vi.clearAllMocks();
    expect(await attach(owner, campaignId, path)).toEqual({ ok: false, code: 'VALIDATION_FAILED' });
    expect(system.readUploadHead).not.toHaveBeenCalled();
    expect(await stored(path)).toBe(true);
  });

  it('the same file is registered once', async () => {
    const { path, assetId } = await attached(owner, campaignId);
    const items = async () => (await client(owner).from('campaign_assets').select('id, file:files!inner(path)').eq('file.path', path)).data?.map(({ id }) => id);
    // The path was used up by the first registration: to the database there is no such upload any more.
    expect(await attach(owner, campaignId, path)).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
    expect(await items()).toEqual([assetId]);
    expect(await stored(path)).toBe(true);
    expect(system.discardUpload).not.toHaveBeenCalled();
  });

  it('a path whose item was removed is finished: nothing is registered there again, before or after the object is deleted', async () => {
    const { path, uploadUrl } = await prepared(owner, campaignId, 'image/png', png.length);
    expect((await put(uploadUrl, png, 'image/png')).status).toBe(200);
    const first = await attach(owner, campaignId, path);
    if (!first.ok) throw new Error(`attach: ${first.code}`);
    const records = async () => (await sql('select 1 from public.files where path = $1', [path])).length;

    // The item is removed in the database; the server has not deleted the object yet. A
    // second attach arriving in that moment found, before, an object to look at and register.
    await as(owner, 'cmd_campaign_remove_asset', { p_asset: first.data.assetId });
    expect(await stored(path)).toBe(true);
    expect(await attach(owner, campaignId, path)).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
    expect(await records()).toBe(0);
    expect(await stored(path)).toBe(true); // refused, and not deleted on the word of this request either
    expect(await system.discardUpload(BUCKET, path)).toBe(true);
    expect(await stored(path)).toBe(false);

    // Whatever the old address still takes afterwards, it is never registered.
    const again = await put(uploadUrl, png, 'image/png');
    await again.body?.cancel();
    expect(await attach(owner, campaignId, path)).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
    expect(await records()).toBe(0);
    if (await stored(path)) await system.discardUpload(BUCKET, path);
  });

  it('an address takes one file: a second one cannot replace the first', async () => {
    const { path, uploadUrl } = await prepared(owner, campaignId, 'image/png', png.length);
    expect((await put(uploadUrl, png, 'image/png')).status).toBe(200);
    expect((await put(uploadUrl, lies.html, 'image/png')).status).toBe(400);
    expect((await system.readUploadHead(BUCKET, path))?.size).toBe(png.length);
  });

  it('an address made in time still takes the file after the fifteen minutes in which it had to be made', async () => {
    const { path, uploadUrl } = await prepared(owner, campaignId, 'image/png', png.length);
    // Sixteen minutes pass.
    await sql(`update internal.upload_tickets set expires_at = expires_at - interval '16 minutes' where path = $1`, [path]);
    expect((await client(owner).storage.from(BUCKET).createSignedUploadUrl(path)).data).toBeNull(); // no new address
    expect((await put(uploadUrl, png, 'image/png')).status).toBe(200);
    expect(await attach(owner, campaignId, path)).toMatchObject({ ok: true });
  });
});

describe('a campaign that is full', () => {
  it('refuses and deletes the owner’s file, but not on the word of anybody else', async () => {
    const { campaignId: full } = await campaignAt('draft', { client: owner });
    const path = await send(owner, full, png, 'image/png');
    const { max_items } = await as<{ max_items: number }>(owner, 'upload_rules');
    // One link came with the campaign.
    for (let n = 1; n < max_items; n += 1) await as(owner, 'cmd_campaign_add_link', { p_campaign: full, p_url: `https://example.com/${n}`, p_kind: 'other', p_title: null });

    // Whose the object is comes before how full the campaign is: a colleague learns nothing and destroys nothing.
    expect(await attach(colleague, full, path)).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
    expect(await stored(path)).toBe(true);
    expect(await attach(owner, full, path)).toEqual({ ok: false, code: 'TOO_MANY_FILES' });
    expect(await stored(path)).toBe(false);
    expect(await prepareUpload(client(owner), { campaignId: full, mime: 'image/png', size: png.length })).toMatchObject({ ok: false, code: 'TOO_MANY_FILES' });
  });
});

describe('a registered file', () => {
  it('goes from storage when its item is removed', async () => {
    const { assetId, fileId, path } = await attached(owner, campaignId);
    const form = new FormData();
    form.set('asset_id', assetId);
    // Not by somebody else.
    expect(await actingAs(stranger, () => removeAssetAction(null, form))).toMatchObject({ ok: false, code: 'NOT_FOUND' });
    expect(await stored(path)).toBe(true);
    expect(await actingAs(owner, () => removeAssetAction(null, form))).toEqual({ ok: true });
    expect(await stored(path)).toBe(false);
    expect(await openFile(client(owner), fileId)).toEqual({ ok: false, code: 'NOT_FOUND' });
  });

  it('leaves storage only through the server: no link for anyone refused, one opening written down for every link made', async () => {
    const { fileId, path } = await attached(colleague, campaignId);
    // Whoever may read the record — the uploader, the client's owner, the agency — gets nothing from storage itself.
    for (const who of [colleague, owner, manager]) {
      expect((await client(who).from('files').select('path').eq('id', fileId)).data).toEqual([{ path }]);
      const files = client(who).storage.from(BUCKET);
      expect((await files.createSignedUrl(path, 60)).data).toBeNull();
      expect((await files.download(path)).data).toBeNull();
    }
    const openings = async () => (await sql<{ actor_id: string }>(`select actor_id from public.audit_log where action = 'file.opened' and entity_id = $1 order by id`, [fileId])).map(({ actor_id }) => actor_id);
    expect(await openings()).toEqual([]);

    // Refused by the database: the secret key is not used, and nothing is written.
    vi.clearAllMocks();
    expect(await openFile(client(stranger), fileId)).toEqual({ ok: false, code: 'NOT_FOUND' });
    expect(system.signDownload).not.toHaveBeenCalled();
    expect(await openings()).toEqual([]);

    // Allowed: the record first, then one link, for the path of the record and under the item's name.
    const opened = await openFile(client(colleague), fileId);
    if (!opened.ok) throw new Error(`open: ${opened.code}`);
    expect(await openings()).toEqual([colleague.id]);
    expect(vi.mocked(system.signDownload).mock.calls).toEqual([[BUCKET, path, null, 'image/png']]);
    const download = await fetch(opened.data.url);
    expect(download.status).toBe(200);
    expect(download.headers.get('content-disposition')).toMatch(/^attachment/);
    expect(Buffer.from(await download.arrayBuffer()).equals(png)).toBe(true);
    // The link is the server's and short-lived; it says nothing a person could sign again.
    const { exp } = JSON.parse(Buffer.from(new URL(opened.data.url).searchParams.get('token')!.split('.')[1]!, 'base64url').toString()) as { exp: number };
    expect(exp - Date.now() / 1000).toBeLessThanOrEqual(61);
  });

  it('is opened by whoever may read it, and each opening is written down', async () => {
    const [clipper, outsider] = [await clipperPerson(), await clipperPerson()];
    const { campaignId: running } = await campaignAt('joined', { client: owner, clipper, manager });
    const shown = await attached(manager, running); // footage the agency adds is shown to clippers at once
    const hidden = await attached(owner, running); // what the client adds now waits for the agency
    const openings = async (fileId: string) => {
      const { data } = await agencyOwner.session.client.from('audit_log').select('actor_id').eq('entity', 'files').eq('entity_id', fileId).eq('action', 'file.opened').order('id');
      return data?.map(({ actor_id }) => actor_id);
    };

    const refused = { ok: false, code: 'NOT_FOUND' };
    expect(await openFile(client(outsider), shown.fileId)).toEqual(refused); // approved, but has not joined
    expect(await openFile(client(clipper), hidden.fileId)).toEqual(refused);
    expect(await openFile(client(stranger), shown.fileId)).toEqual(refused);
    expect(await openings(shown.fileId)).toEqual([]);

    for (const who of [clipper, owner, clipper]) {
      const opened = await openFile(client(who), shown.fileId);
      expect(opened).toEqual({ ok: true, data: { url: expect.any(String) } });
      expect((await fetch(opened.ok ? opened.data.url : '')).status).toBe(200);
    }
    expect(await openings(shown.fileId)).toEqual([clipper.id, owner.id, clipper.id]);
    expect(await openings(hidden.fileId)).toEqual([]);

    // Shown, then hidden again: the clipper's way in opens and closes with it.
    await as(manager, 'cmd_campaign_set_asset_visibility', { p_asset: hidden.assetId, p_visible: true });
    expect(await openFile(client(clipper), hidden.fileId)).toMatchObject({ ok: true });
    await as(manager, 'cmd_campaign_set_asset_visibility', { p_asset: hidden.assetId, p_visible: false });
    expect(await openFile(client(clipper), hidden.fileId)).toEqual(refused);
  });
});

describe('what nobody registered', () => {
  it('is swept once it is old enough; a fresh upload and a registered file stay', async () => {
    const { campaignId: own } = await campaignAt('draft', { client: owner });
    const old = await send(owner, own, png, 'image/png');
    const registered = await attached(owner, own);
    // Two hours pass for both; whether a record points at the object is the only difference between them.
    await sql(`update storage.objects set created_at = now() - interval '2 hours' where bucket_id = $1 and name = any ($2)`, [BUCKET, [old, registered.path]]);
    const fresh = await send(owner, own, png, 'image/png');

    await sweepStaleUploads({ olderThanHours: 1 });
    expect((await objectsOf(own)).sort()).toEqual([registered.path, fresh].sort());
    // Asked for everything, it still leaves what is younger than an hour: that file may be on its way.
    await sweepStaleUploads({ olderThanHours: 0 });
    expect(await stored(fresh)).toBe(true);
    expect(await openFile(client(owner), registered.fileId)).toMatchObject({ ok: true });
    expect(await attach(owner, own, fresh)).toMatchObject({ ok: true });
  });
});

describe('the hourly limit on uploads', () => {
  it('allows as many as the setting says, then says when to come back — and prepares nothing', async () => {
    const { data: limits } = await agencyOwner.session.client.from('settings').select('value').eq('key', 'rate_limits').single();
    const { max } = (limits!.value as { file_upload: { max: number } }).file_upload;
    const person = await clientMember(owner.orgId, ['request_campaign']);
    for (let n = 1; n <= max; n += 1) expect(await system.countAttempt('file_upload', person.id), `attempt ${n}`).toMatchObject({ allowed: true });
    const refused = await system.countAttempt('file_upload', person.id);
    expect(refused).toEqual({ allowed: false, retryAfterSeconds: expect.any(Number) });
    expect(refused.retryAfterSeconds).toBeGreaterThan(0);

    const input = { campaignId, mime: 'image/png', size: png.length, kind, title: '' };
    expect(await actingAs(person, () => prepareUploadAction(input))).toMatchObject({ ok: false, code: 'RATE_LIMITED', retryAfterSeconds: expect.any(Number) });
    expect(await sql('select 1 from internal.upload_tickets where user_id = $1', [person.id])).toEqual([]);
    // Each person has a count of their own.
    expect(await actingAs(colleague, () => prepareUploadAction(input))).toMatchObject({ ok: true });
  });
});
