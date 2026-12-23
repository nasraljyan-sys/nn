// Campaign files against the real stack (SECURITY-PLAN §3.5): the real storage service, the
// real auth service issuing real tokens, and nothing in the person's hands but the public
// key and their own session. The database tests prove the rules on a stand-in for the
// storage tables; this file proves that the storage service itself asks them, and when.
//
// It leaves nothing behind except rows in the audit log (which is append-only): the access
// matrix in direct-api.test.ts describes every row of the database, and the two files run
// against the same one, in no fixed order.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { adminClient, browserClient, closeStackPool, createAccount, decodeJwt, signIn, stack, stackPool, type Session } from '../support/stack';

const BUCKET = 'campaign-assets';
const MB = 1024 * 1024;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const run = Date.now().toString(36);

const admin = adminClient();
let uploader: Session; // the client's owner
let colleague: Session; // a member of the same client who may also add content
let stranger: Session; // signed in, with no part in the campaign
const ids = { uploader: '', colleague: '', stranger: '' };
let org = '';
let campaign = '';

const sql = <T extends Record<string, unknown> = Record<string, unknown>>(text: string, params: unknown[] = []) =>
  stackPool().query<T>(text, params).then((result) => result.rows);

interface Slot { bucket: string; path: string; max_bytes: number; expires_at: string }

/** Step 1 of an upload, as the application calls it for the signed-in person. */
async function prepare(who: Session, mime = 'image/png', size = PNG.length): Promise<Slot> {
  const { data, error } = await who.client.rpc('cmd_campaign_prepare_upload', { p_campaign: campaign, p_mime: mime, p_size: size });
  if (error) throw new Error(`prepare: ${error.message}`);
  return data as Slot;
}

/** Asks the storage service for an upload link with the person's own session. */
async function sign(who: Session, path: string, options?: { upsert: boolean }): Promise<{ signedUrl: string; token: string }> {
  const { data, error } = await who.client.storage.from(BUCKET).createSignedUploadUrl(path, options);
  if (error || !data) throw new Error(error?.message ?? 'no upload link');
  return data;
}

interface Answer { status: number; code: string | null; text: string }

/**
 * The storage service answers every refusal with HTTP 400 and says what it means inside the
 * body: { statusCode: "413", code: "EntityTooLarge", message }. `status` is that inner figure
 * when there is one, so the tests read the same on a service that uses real status codes.
 */
async function send(url: string, method: 'PUT' | 'POST', bytes: Buffer, headers: Record<string, string>): Promise<Answer> {
  const response = await fetch(url, { method, headers, body: new Blob([new Uint8Array(bytes)]) });
  const text = await response.text();
  let body: { statusCode?: string; code?: string } = {};
  try {
    body = JSON.parse(text) as typeof body;
  } catch {
    // not JSON
  }
  return { status: body.statusCode ? Number(body.statusCode) : response.status, code: body.code ?? null, text };
}

const put = (signedUrl: string, bytes: Buffer = PNG, type = 'image/png') =>
  send(signedUrl, 'PUT', bytes, { 'content-type': type, 'x-upsert': 'false' });

/** An upload without a link: straight to the storage service with the person's own token. */
const post = async (who: Session, path: string, bytes: Buffer = PNG, type = 'image/png') =>
  send(`${stack.url}/storage/v1/object/${BUCKET}/${path}`, 'POST', bytes,
    { authorization: `Bearer ${await who.token()}`, apikey: stack.publishableKey, 'content-type': type });

const stored = (path: string) =>
  sql<{ owner_id: string | null; size: string | null; mimetype: string | null }>(
    `select owner_id, metadata ->> 'size' as size, metadata ->> 'mimetype' as mimetype from storage.objects where bucket_id = $1 and name = $2`,
    [BUCKET, path]);

/** Prepares, signs and uploads the test image; returns its path. */
async function upload(who: Session): Promise<string> {
  const slot = await prepare(who);
  const answer = await put((await sign(who, slot.path)).signedUrl);
  if (answer.status !== 200) throw new Error(`upload: ${answer.status} ${answer.text}`);
  return slot.path;
}

const REFUSED = /row-level security/i;

beforeAll(async () => {
  for (const who of ['uploader', 'colleague', 'stranger'] as const) {
    ids[who] = await createAccount(`storage-${who}-${run}@example.test`);
    await sql('insert into public.profiles (id, full_name) values ($1, $2)', [ids[who], `storage ${who}`]);
  }
  [{ id: org }] = await sql<{ id: string }>(
    `insert into public.organizations (type, name_ar, name_en) values ('brand', 'عميل اختبار التخزين', 'Storage test client') returning id`) as [{ id: string }];
  await sql(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [ids.uploader, org]);
  await sql(
    `insert into public.memberships (user_id, org_id, roles, permissions) values ($1, $2, '{brand_member}', '{"request_campaign": true}')`,
    [ids.colleague, org]);
  [{ id: campaign }] = await sql<{ id: string }>(
    `insert into public.campaigns (org_id, title_ar, platforms) values ($1, 'حملة اختبار التخزين', '{tiktok}') returning id`, [org]) as [{ id: string }];
  uploader = await signIn(`storage-uploader-${run}@example.test`);
  colleague = await signIn(`storage-colleague-${run}@example.test`);
  stranger = await signIn(`storage-stranger-${run}@example.test`);
}, 120_000);

afterAll(async () => {
  try {
    if (campaign) {
      // Objects go through the storage service (it owns the bytes); the rest are our rows.
      const objects = await sql<{ name: string }>(`select name from storage.objects where bucket_id = $1 and name like $2`, [BUCKET, `${campaign}/%`]);
      if (objects.length > 0) await admin.storage.from(BUCKET).remove(objects.map((o) => o.name));
      await sql('delete from public.campaign_assets where campaign_id = $1', [campaign]);
      await sql('delete from public.files where campaign_id = $1', [campaign]);
      await sql(`delete from internal.upload_checks where path like $1`, [`${campaign}/%`]);
      await sql('delete from internal.upload_tickets where campaign_id = $1', [campaign]);
      await sql('delete from public.campaigns where id = $1', [campaign]);
    }
    if (org) {
      await sql('delete from public.memberships where org_id = $1', [org]);
      await sql('delete from public.organizations where id = $1', [org]);
    }
    for (const id of Object.values(ids).filter(Boolean)) {
      await sql('delete from public.profiles where id = $1', [id]);
      await admin.auth.admin.deleteUser(id);
    }
  } finally {
    await closeStackPool();
  }
}, 60_000);

describe('uploading a campaign file', () => {
  it('takes a file at a prepared path, through a signed link, and records the person as its owner', async () => {
    const slot = await prepare(uploader);
    expect(slot).toMatchObject({ bucket: BUCKET, max_bytes: 20 * MB });
    expect(slot.path).toMatch(new RegExp(`^${campaign}/[0-9a-f-]{36}$`));
    const link = await sign(uploader, slot.path);
    expect(await put(link.signedUrl)).toMatchObject({ status: 200 });
    expect(await stored(slot.path)).toEqual([{ owner_id: ids.uploader, size: String(PNG.length), mimetype: 'image/png' }]);

    // The storage service honours a link for two hours and no longer. The database counts a
    // prepared path against the campaign's limit for exactly that long
    // (internal.upload_link_lifetime); if this figure ever grows, that one must follow.
    const { exp } = decodeJwt(link.token) as { exp: number };
    const [{ lifetime }] = await sql<{ lifetime: number }>(
      'select extract(epoch from internal.upload_link_lifetime())::int as lifetime') as [{ lifetime: number }];
    expect(lifetime).toBe(7200);
    expect(exp - Date.now() / 1000).toBeLessThanOrEqual(lifetime + 5);
    expect(exp - Date.now() / 1000).toBeGreaterThan(lifetime - 120);
  });

  it('takes the same path through a direct upload with the person’s own token', async () => {
    const slot = await prepare(uploader);
    expect(await post(uploader, slot.path)).toMatchObject({ status: 200 });
    expect(await stored(slot.path)).toMatchObject([{ owner_id: ids.uploader }]);
  });

  it('refuses a second upload to the same address, by link or without one', async () => {
    const slot = await prepare(uploader);
    const link = await sign(uploader, slot.path);
    expect(await put(link.signedUrl)).toMatchObject({ status: 200 });
    const again = await put(link.signedUrl, Buffer.concat([PNG, PNG]));
    expect(again).toMatchObject({ status: 409, code: 'KeyAlreadyExists' });
    const direct = await post(uploader, slot.path, Buffer.concat([PNG, PNG]));
    expect(direct).toMatchObject({ status: 409, code: 'KeyAlreadyExists' });
    // A link that could overwrite is not handed out, before or after the file arrived.
    await expect(sign(uploader, slot.path, { upsert: true })).rejects.toThrow(REFUSED);
    await expect(sign(uploader, (await prepare(uploader)).path, { upsert: true })).rejects.toThrow(REFUSED);
    expect(await stored(slot.path)).toMatchObject([{ size: String(PNG.length) }]); // the first file is untouched
  });

  it('refuses a path that was not prepared, for a signed link and for a direct upload alike', async () => {
    const path = `${campaign}/${randomUUID()}`;
    await expect(sign(uploader, path)).rejects.toThrow(REFUSED);
    const direct = await post(uploader, path);
    expect(direct.status).toBe(403);
    expect(direct.text).toMatch(REFUSED);
    expect(await stored(path)).toEqual([]);

    // A prepared path is claimed within a quarter of an hour, or not at all …
    const late = await prepare(uploader);
    await sql(`update internal.upload_tickets set expires_at = now() - interval '1 second' where path = $1`, [late.path]);
    await expect(sign(uploader, late.path)).rejects.toThrow(REFUSED);
    expect((await post(uploader, late.path)).text).toMatch(REFUSED);
    expect(await stored(late.path)).toEqual([]);
  });

  it('keeps a link that was made in time good after its ticket has expired, so a long upload still lands', async () => {
    const slot = await prepare(uploader);
    const link = await sign(uploader, slot.path);
    await sql(`update internal.upload_tickets set expires_at = now() - interval '1 hour' where path = $1`, [slot.path]);
    expect(await put(link.signedUrl)).toMatchObject({ status: 200 });
    expect(await stored(slot.path)).toMatchObject([{ owner_id: ids.uploader }]);
  });

  it('refuses another signed-in person, even one who may add content to the same campaign', async () => {
    const slot = await prepare(uploader);
    await expect(sign(colleague, slot.path)).rejects.toThrow(REFUSED);
    await expect(sign(stranger, slot.path)).rejects.toThrow(REFUSED);
    expect((await post(colleague, slot.path)).text).toMatch(REFUSED);
    expect((await post(stranger, slot.path)).text).toMatch(REFUSED);
    expect(await stored(slot.path)).toEqual([]);
    // The colleague's right is real: a path of their own works. The stranger gets no path at all.
    expect(await stored(await upload(colleague))).toMatchObject([{ owner_id: ids.colleague }]);
    await expect(prepare(stranger)).rejects.toThrow('NOT_FOUND');
  });

  it('refuses a type the bucket does not list, whatever was declared when the path was prepared', async () => {
    for (const type of ['text/html', 'image/svg+xml', 'application/x-msdownload']) {
      const slot = await prepare(uploader);
      const answer = await put((await sign(uploader, slot.path)).signedUrl, Buffer.from('<script>alert(1)</script>'), type);
      expect(answer, type).toMatchObject({ status: 415, code: 'InvalidMimeType' });
      const direct = await post(uploader, slot.path, Buffer.from('<script>alert(1)</script>'), type);
      expect(direct, type).toMatchObject({ status: 415, code: 'InvalidMimeType' });
      expect(await stored(slot.path), type).toEqual([]);
    }
  });

  it('refuses a file over the bucket’s size limit, which follows the setting', async () => {
    const limit = async () =>
      (await sql<{ bytes: number }>(`select file_size_limit::float8 as bytes from storage.buckets where id = $1`, [BUCKET]))[0]!.bytes;
    const [{ value: before }] = await sql<{ value: unknown }>(`select value from public.settings where key = 'upload_limits_mb'`) as [{ value: unknown }];
    expect(await limit()).toBe(1024 * MB);
    try {
      await sql(`update public.settings set value = '{"video": 1, "image": 1, "document": 1}' where key = 'upload_limits_mb'`);
      expect(await limit()).toBe(1 * MB);
      // The person declares a small file and sends a larger one: the declaration is not what counts.
      const slot = await prepare(uploader, 'image/png', 1000);
      const tooLarge = await put((await sign(uploader, slot.path)).signedUrl, Buffer.alloc(MB + 1024, 1));
      expect(tooLarge).toMatchObject({ status: 413, code: 'EntityTooLarge' });
      expect(await stored(slot.path)).toEqual([]);
      const direct = await post(uploader, slot.path, Buffer.alloc(MB + 1024, 1));
      expect(direct).toMatchObject({ status: 413, code: 'EntityTooLarge' });
      expect(await stored(slot.path)).toEqual([]);
      // Just under the limit goes through.
      const fits = await prepare(uploader, 'image/png', 1000);
      expect(await put((await sign(uploader, fits.path)).signedUrl, Buffer.alloc(MB - 1024, 1))).toMatchObject({ status: 200 });
    } finally {
      await sql(`update public.settings set value = $1::jsonb where key = 'upload_limits_mb'`, [JSON.stringify(before)]);
    }
    expect(await limit()).toBe(1024 * MB);
  });

  it('lets nobody but the server delete, replace or move an object', async () => {
    const path = await upload(uploader);
    const files = uploader.client.storage.from(BUCKET);
    const removed = await files.remove([path]);
    expect(removed.data ?? []).toEqual([]); // nothing was removed
    expect((await files.update(path, new Blob([new Uint8Array(PNG)]), { contentType: 'image/png' })).error).not.toBeNull();
    expect((await files.move(path, `${campaign}/${randomUUID()}`)).error).not.toBeNull();
    expect(await stored(path)).toMatchObject([{ owner_id: ids.uploader, size: String(PNG.length) }]);
  });
});

describe('reading a campaign file', () => {
  let path = '';
  let file = '';

  it('hands out no download link and no bytes to anyone signed in — not to the uploader, not to someone who may see the file’s record', async () => {
    path = await upload(uploader);
    const link = (who: Session) => who.client.storage.from(BUCKET).createSignedUrl(path, 60, { download: 'episode.png' });
    /** Every way the storage service offers a signed-in person to reach an object or learn of it. */
    const reaches = async (who: Session): Promise<string[]> => {
      const files = who.client.storage.from(BUCKET);
      const direct = await fetch(`${stack.url}/storage/v1/object/authenticated/${BUCKET}/${path}`, { headers: { authorization: `Bearer ${await who.token()}`, apikey: stack.publishableKey } });
      await direct.body?.cancel();
      const [signed, many, bytes, info, listed] = await Promise.all([
        link(who), files.createSignedUrls([path], 60), files.download(path), files.info(path), files.list(campaign),
      ]);
      return [
        signed.data?.signedUrl ? 'signed a link' : '',
        many.data?.some((entry) => entry.signedUrl) ? 'signed links' : '',
        bytes.data ? 'downloaded' : '',
        direct.ok ? 'fetched' : '',
        info.data ? 'read its details' : '',
        (listed.data ?? []).length > 0 ? 'listed the folder' : '',
      ].filter(Boolean);
    };
    // Stored, but not registered yet: nobody is given a link — not even the uploader.
    expect((await link(uploader)).error?.message).toMatch(/not found/i);
    expect(await reaches(uploader)).toEqual([]);

    // The server looks inside the file, then the uploader attaches it.
    expect((await uploader.client.rpc('cmd_file_attest', { p_bucket: BUCKET, p_path: path, p_mime: 'image/png', p_size: PNG.length })).error?.code).toBe('42501');
    expect((await admin.rpc('cmd_file_attest', { p_bucket: BUCKET, p_path: path, p_mime: 'image/png', p_size: PNG.length })).error).toBeNull();
    expect((await colleague.client.rpc('cmd_campaign_add_asset', { p_campaign: campaign, p_path: path, p_kind: 'raw', p_title: 'الحلقة ١٢' })).error?.message)
      .toBe('UPLOAD_NOT_FOUND'); // somebody else's upload
    const attached = await uploader.client.rpc('cmd_campaign_add_asset', { p_campaign: campaign, p_path: path, p_kind: 'raw', p_title: 'الحلقة ١٢' });
    expect(attached.error).toBeNull();
    [{ file_id: file }] = await sql<{ file_id: string }>('select file_id from public.campaign_assets where id = $1', [attached.data]) as [{ file_id: string }];
    expect(await sql('select path from internal.upload_tickets where path = $1', [path])).toEqual([]); // the ticket was used up

    // Registered now, and its record is the uploader's and the colleague's to read. Storage
    // still gives neither of them the file: a link a person signed for themselves, or bytes
    // fetched with their own token, would be an opening nobody wrote down (SECURITY-PLAN §3.7).
    expect((await uploader.client.from('files').select('path').eq('id', file)).data).toEqual([{ path }]);
    expect((await colleague.client.from('files').select('path').eq('id', file)).data).toEqual([{ path }]);
    for (const who of [uploader, colleague, stranger]) {
      const refused = await link(who);
      expect(refused.data).toBeNull();
      expect(refused.error?.message).toMatch(/not found/i);
      expect(await reaches(who)).toEqual([]);
    }
    expect((await browserClient().storage.from(BUCKET).createSignedUrl(path, 60)).error).not.toBeNull(); // no session at all

    // The way out is the server's: it signs with the secret key, after cmd_file_open (the next
    // test, and upload-smoke.test.ts through the application's own openFile).
    const served = await admin.storage.from(BUCKET).createSignedUrl(path, 60, { download: 'episode.png' });
    expect(served.error).toBeNull();
    const download = await fetch(served.data!.signedUrl);
    expect(download.status).toBe(200);
    expect(download.headers.get('content-disposition')).toMatch(/^attachment/); // downloaded, never displayed
    expect(Buffer.from(await download.arrayBuffer()).equals(PNG)).toBe(true);
  });

  it('answers cmd_file_open for the same people, and writes down each time a file was opened', async () => {
    const openings = () =>
      sql<{ actor_id: string; actor_role: string; after: unknown }>(
        `select actor_id, actor_role, after from public.audit_log where action = 'file.opened' and entity = 'files' and entity_id = $1 order by id`, [file]);
    const opened = await uploader.client.rpc('cmd_file_open', { p_file: file });
    expect(opened.error).toBeNull();
    expect(opened.data).toEqual({ bucket: BUCKET, path, mime: 'image/png', size_bytes: PNG.length, title: 'الحلقة ١٢', campaign_id: campaign });
    expect(await openings()).toEqual([{ actor_id: ids.uploader, actor_role: 'brand', after: { campaign_id: campaign, purpose: 'campaign_asset' } }]);

    const refused = await stranger.client.rpc('cmd_file_open', { p_file: file });
    expect(refused.error?.message).toBe('NOT_FOUND');
    expect((await browserClient().rpc('cmd_file_open', { p_file: file })).error).not.toBeNull();
    expect((await openings()).length).toBe(1); // a refusal opens nothing and records nothing
    expect((await colleague.client.rpc('cmd_file_open', { p_file: file })).error).toBeNull();
    expect((await openings()).map((row) => row.actor_id)).toEqual([ids.uploader, ids.colleague]);
  });

  it('tells the upload form its rules, and lists stray objects for the server alone', async () => {
    const rules = await stranger.client.rpc('upload_rules');
    expect(rules.data).toEqual({
      types: ['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      limits_mb: { video: 1024, image: 20, document: 20 },
      max_items: 50,
    });

    // An upload nobody attached, grown old: the server finds it, asks to release it, deletes it.
    const stray = await upload(uploader);
    expect((await uploader.client.rpc('upload_orphans')).error?.code).toBe('42501');
    const listed = async () => {
      const { data, error } = await admin.rpc('upload_orphans', { p_older_than: '1 hour' });
      if (error) throw new Error(error.message);
      return (data as Array<{ bucket: string; path: string }>).filter((o) => o.path.startsWith(`${campaign}/`));
    };
    expect((await listed()).map((o) => o.path)).not.toContain(stray); // too fresh to be called a stray
    await sql(`update storage.objects set created_at = now() - interval '2 hours' where bucket_id = $1 and name like $2`, [BUCKET, `${campaign}/%`]);
    const strays = await listed();
    expect(strays).toContainEqual({ bucket: BUCKET, path: stray });
    expect(strays.map((o) => o.path)).not.toContain(path); // a record points at this one
    expect((await admin.rpc('cmd_file_release', { p_bucket: BUCKET, p_path: stray })).data).toBe(true);
    expect((await admin.rpc('cmd_file_release', { p_bucket: BUCKET, p_path: path })).data).toBe(false);
    expect((await admin.storage.from(BUCKET).remove([stray])).data?.length).toBe(1);
    expect(await stored(stray)).toEqual([]);
    expect(await sql('select path from internal.upload_tickets where path = $1', [stray])).toEqual([]);
  });
});
