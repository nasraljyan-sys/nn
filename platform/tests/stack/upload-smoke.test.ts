// A campaign file through the application's own code and the real services: the address, the
// browser's PUT, the look inside, the record, the download (lib/campaigns/uploads.ts). The
// database tests and storage.test.ts prove what the database and storage refuse; this proves
// that the application asks them the right things, and that a lie leaves nothing behind.
//
// Like storage.test.ts it leaves only audit rows: the campaign is inserted as a draft and
// never changes state, so it can be deleted again.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { attachUpload, openFile, prepareUpload, type PersonClient } from '@/lib/campaigns/uploads';
import { attestUpload, discardUpload, readUploadHead, signDownload } from '@/lib/supabase/system';
import type { AcceptedType } from '@/lib/campaigns/types';
import { clientMember, clientWithOwner, type WorldClient } from '../support/campaign-world';
import { lies, samples } from '../support/sample-files';
import { adminClient, browserClient, closeStackPool, stackPool } from '../support/stack';

const BUCKET = 'campaign-assets';
const png = samples['image/png'].buffer;
const kind = 'raw' as const;

let owner: WorldClient;
let colleague: WorldClient;
let campaignId = '';
const client = (who: WorldClient) => who.session.client as PersonClient;

const sql = async <T>(text: string, params: unknown[]): Promise<T[]> => (await stackPool().query(text, params)).rows as T[];
const stored = async (path: string) => (await sql('select 1 from storage.objects where bucket_id = $1 and name = $2', [BUCKET, path])).length === 1;

/** What the uploader does: an address from the server, then the file sent to it. Returns the path. */
async function send(who: WorldClient, bytes: Buffer, mime: AcceptedType): Promise<string> {
  const prepared = await prepareUpload(client(who), { campaignId, mime, size: bytes.length });
  if (!prepared.ok) throw new Error(`prepare: ${prepared.code}`);
  const response = await fetch(prepared.data.uploadUrl, { method: 'PUT', headers: { 'content-type': mime, 'x-upsert': 'false' }, body: new Uint8Array(bytes) });
  if (response.status !== 200) throw new Error(`put: ${response.status} ${await response.text()}`);
  return prepared.data.path;
}

beforeAll(async () => {
  owner = await clientWithOwner('عميل تجربة الرفع');
  colleague = await clientMember(owner.orgId, ['request_campaign']);
  const [row] = await sql<{ id: string }>(`insert into public.campaigns (org_id, title_ar, platforms) values ($1, 'حملة تجربة الرفع', '{tiktok}') returning id`, [owner.orgId]);
  campaignId = row!.id;
}, 60_000);

afterAll(async () => {
  try {
    if (campaignId) {
      const objects = await sql<{ name: string }>('select name from storage.objects where bucket_id = $1 and name like $2', [BUCKET, `${campaignId}/%`]);
      if (objects.length > 0) await adminClient().storage.from(BUCKET).remove(objects.map(({ name }) => name));
      await sql('delete from public.campaign_assets where campaign_id = $1', [campaignId]);
      await sql('delete from public.files where campaign_id = $1', [campaignId]);
      await sql('delete from internal.upload_checks where path like $1', [`${campaignId}/%`]);
      await sql('delete from internal.upload_tickets where campaign_id = $1', [campaignId]);
      await sql('delete from public.campaigns where id = $1', [campaignId]);
    }
    for (const who of [owner, colleague].filter(Boolean)) {
      await sql('delete from public.memberships where user_id = $1', [who.id]);
      await sql('delete from public.profiles where id = $1', [who.id]);
      await adminClient().auth.admin.deleteUser(who.id);
    }
    if (owner) await sql('delete from public.organizations where id = $1', [owner.orgId]);
  } finally {
    await closeStackPool();
  }
}, 60_000);

describe('a campaign file, from the browser to a download', () => {
  it('is stored, looked at, registered as what it is, and handed out as a download', async () => {
    const path = await send(owner, png, 'image/png');
    const attached = await attachUpload(client(owner), { campaignId, path, kind, title: 'شعار البودكاست' });
    expect(attached).toEqual({ ok: true, data: { assetId: expect.stringMatching(/^[0-9a-f-]{36}$/) } });
    const assetId = attached.ok ? attached.data.assetId : '';
    const [file] = await sql<{ id: string; mime: string; size: number; path: string }>(
      'select f.id, f.mime, f.size_bytes::int as size, f.path from public.campaign_assets a join public.files f on f.id = a.file_id where a.id = $1',
      [assetId],
    );
    expect(file).toMatchObject({ mime: 'image/png', size: png.length, path });

    const opened = await openFile(client(owner), file!.id);
    if (!opened.ok) throw new Error(`open: ${opened.code}`);
    const download = await fetch(opened.data.url);
    expect(download.status).toBe(200);
    expect(download.headers.get('content-disposition')).toMatch(/^attachment/);
    expect(decodeURIComponent(download.headers.get('content-disposition') ?? '')).toContain('شعار البودكاست.png');
    expect(Buffer.from(await download.arrayBuffer()).equals(png)).toBe(true);

    // Registered: the server itself will not delete it now, whoever asks and why.
    expect(await discardUpload(BUCKET, path)).toBe(false);
    expect(await stored(path)).toBe(true);
    // Without a session there is nobody to open it for.
    expect(await openFile(browserClient() as PersonClient, file!.id)).toEqual({ ok: false, code: 'UNAUTHENTICATED' });
  });

  it('is refused and deleted when it is a page sent as a picture', async () => {
    const path = await send(owner, lies.html, 'image/png');
    expect(await stored(path)).toBe(true); // storage took the browser's word for it
    expect(await attachUpload(client(owner), { campaignId, path, kind, title: null })).toEqual({ ok: false, code: 'FILE_TYPE_NOT_ALLOWED' });
    expect(await stored(path)).toBe(false);
  });

  it('is refused and deleted when it is empty', async () => {
    // The person declares a size; what counts is what arrived.
    const prepared = await prepareUpload(client(owner), { campaignId, mime: 'image/png', size: 100 });
    if (!prepared.ok) throw new Error(prepared.code);
    const { path, uploadUrl } = prepared.data;
    expect((await fetch(uploadUrl, { method: 'PUT', headers: { 'content-type': 'image/png', 'x-upsert': 'false' }, body: new Uint8Array() })).status).toBe(200);
    expect(await attachUpload(client(owner), { campaignId, path, kind, title: null })).toEqual({ ok: false, code: 'FILE_TYPE_NOT_ALLOWED' });
    expect(await stored(path)).toBe(false);
  });

  it('cannot be taken over or destroyed by a colleague who names its path', async () => {
    const path = await send(owner, png, 'image/png');
    expect(await attachUpload(client(colleague), { campaignId, path, kind, title: null })).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
    expect(await stored(path)).toBe(true);
    // Its owner still can.
    expect(await attachUpload(client(owner), { campaignId, path, kind, title: null })).toMatchObject({ ok: true });
  });

  it('is not found at a path where nothing was stored', async () => {
    const path = `${campaignId}/00000000-0000-4000-8000-000000000000`;
    expect(await readUploadHead(BUCKET, path)).toBeNull();
    expect(await attachUpload(client(owner), { campaignId, path, kind, title: null })).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
  });
});

describe('the functions that hold the secret key', () => {
  it('refuse a path that no upload has, and any other bucket', async () => {
    for (const [bucket, path] of [['other', `${campaignId}/${campaignId}`], [BUCKET, campaignId], [BUCKET, `${campaignId}/../x`]] as const) {
      await expect(readUploadHead(bucket, path)).rejects.toThrow('not the path of a campaign upload');
      await expect(discardUpload(bucket, path)).rejects.toThrow('not the path of a campaign upload');
      await expect(attestUpload(bucket, path, 'image/png', 10)).rejects.toThrow('not the path of a campaign upload');
      await expect(signDownload(bucket, path, 'x', 'image/png')).rejects.toThrow('not the path of a campaign upload');
    }
  });
});
