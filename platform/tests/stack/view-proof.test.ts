// A proof's way in and out through the application's own code and the real services: only what
// exists outside the database (lib/rewards/proof.ts). Who may call which command is
// direct-api.test.ts's to prove, and what a reading does is supabase/tests/rewards.test.ts's.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { openFile, type PersonClient } from '@/lib/campaigns/uploads';
import { checkProof, prepareProof } from '@/lib/rewards/proof';
import { countAttempt, removeExpiredProofs } from '@/lib/supabase/system';
import { agencyPerson, refusal, type WorldPerson } from '../support/campaign-world';
import { sharedReviewer, type ClipWorld } from '../support/clip-world';
import { earningClip, enterReading, secondReviewer } from '../support/reward-world';
import { lies, samples } from '../support/sample-files';
import { emptyStack, stackPool } from '../support/stack';

const BUCKET = 'view-proofs';
const png = samples['image/png'].buffer;
const session = (who: WorldPerson) => who.session.client as PersonClient;
const blob = (bytes: Buffer, type: string) => new Blob([new Uint8Array(bytes)], { type });
const stored = async (path: string) => (await stackPool().query('select 1 from storage.objects where bucket_id = $1 and name = $2', [BUCKET, path])).rowCount === 1;

let world: ClipWorld;
let reviewer: WorldPerson;
let second: WorldPerson;

beforeAll(async () => {
  [world, reviewer, second] = await Promise.all([earningClip(), sharedReviewer(), secondReviewer()]);
});
afterAll(emptyStack);

/** Asks for a place and sends these bytes to it, as the browser would. */
async function sent(bytes: Buffer, mime: 'image/png' | 'video/mp4' = 'image/png'): Promise<string> {
  const place = await prepareProof(session(reviewer), { clipId: world.clipId, mime, size: bytes.length });
  if (!place.ok) throw new Error(place.code);
  const token = new URL(place.data.uploadUrl).searchParams.get('token')!;
  const { error } = await session(reviewer).storage.from(BUCKET).uploadToSignedUrl(place.data.path, token, blob(bytes, mime));
  if (error) throw new Error(error.message);
  return place.data.path;
}

describe('sending a proof', () => {
  it('storage takes a file only at a place given to that person', async () => {
    const place = await prepareProof(session(reviewer), { clipId: world.clipId, mime: 'image/png', size: png.length });
    if (!place.ok) throw new Error(place.code);
    const upload = (who: WorldPerson, path: string) => session(who).storage.from(BUCKET).upload(path, blob(png, 'image/png'));
    expect((await upload(second, place.data.path)).error).not.toBeNull();
    expect((await upload(world.people.clipper, place.data.path)).error).not.toBeNull();
    expect((await upload(reviewer, `${world.clipId}/${randomUUID()}`)).error).not.toBeNull();
    expect(await stored(place.data.path)).toBe(false);
    expect(await prepareProof(session(world.people.clipper), { clipId: world.clipId, mime: 'image/png', size: 10 })).toMatchObject({ ok: false });
  });

  it('nobody signed in reads, lists or signs an object of the bucket, whoever sent it', async () => {
    const path = await sent(png);
    for (const who of [reviewer, world.people.clipper, world.people.client]) {
      const files = session(who).storage.from(BUCKET);
      expect((await files.download(path)).error).not.toBeNull();
      expect((await files.createSignedUrl(path, 60)).error).not.toBeNull();
      expect((await files.list(world.clipId)).data ?? []).toEqual([]);
      expect((await files.remove([path])).data ?? []).toEqual([]);
    }
    expect(await stored(path)).toBe(true);
  });

  it('a file that is not what it says is deleted and gives no reading; a good one passes, for a reviewer only', async () => {
    const lie = await sent(lies.html);
    expect(await checkProof(session(reviewer), world.clipId, lie)).toBe('FILE_TYPE_NOT_ALLOWED');
    expect(await stored(lie)).toBe(false);
    const good = await sent(png);
    expect(await checkProof(session(world.people.clipper), world.clipId, good)).toBe('NOT_FOUND');
    expect(await checkProof(session(reviewer), randomUUID(), good)).toBe('UPLOAD_NOT_FOUND');
    expect(await checkProof(session(reviewer), world.clipId, `${world.clipId}/../secret`)).toBe('UPLOAD_NOT_FOUND');
    expect(await checkProof(session(reviewer), world.clipId, good)).toBeNull();
    // Another reviewer cannot make it theirs.
    const args = { p_clip: world.clipId, p_views: 5, p_captured_at: new Date(Date.now() - 1000).toISOString(), p_path: good };
    expect(await refusal(second, 'cmd_view_reading_record', args)).toBe('UPLOAD_NOT_FOUND');
    expect(await refusal(reviewer, 'cmd_view_reading_record', args)).toBeNull();
    expect(await refusal(reviewer, 'cmd_view_reading_record', args)).toBe('UPLOAD_NOT_FOUND');
  });
});

describe('opening a proof', () => {
  it('gives staff a download for a minute and writes it down; the clipper and the client learn nothing', async () => {
    const { fileId } = await enterReading(world.clipId, 1200);
    const opened = await openFile(session(await agencyPerson(['finance'])), fileId);
    if (!opened.ok) throw new Error(opened.code);
    expect(opened.data.url).toContain(`/${BUCKET}/`);
    expect(opened.data.url).toContain('download=');
    expect(Buffer.from(await (await fetch(opened.data.url)).arrayBuffer()).equals(png)).toBe(true);
    for (const who of [world.people.clipper, world.people.client]) expect(await openFile(session(who), fileId)).toEqual({ ok: false, code: 'NOT_FOUND' });
    const { rows } = await stackPool().query(`select count(*)::int as n from public.audit_log where action = 'file.opened' and entity_id = $1`, [fileId]);
    expect(rows[0].n).toBe(1);
  });

  it('places for proofs are limited by the hour', async () => {
    const { rows } = await stackPool().query(`select (value -> 'proof_upload' ->> 'max')::int as max from public.settings where key = 'rate_limits'`);
    const subject = randomUUID();
    for (let i = 0; i < rows[0].max; i++) await countAttempt('proof_upload', subject);
    expect(await countAttempt('proof_upload', subject)).toMatchObject({ allowed: false });
  });
});

describe('the end of a proof', () => {
  it('its file leaves storage once its time is over, the reading stays, and one that is not due is kept', async () => {
    const past = await earningClip();
    const { fileId } = await enterReading(past.clipId, 900);
    const { fileId: current } = await enterReading(world.clipId, 1500);
    const place = async (id: string) => (await stackPool().query('select path from public.files where id = $1', [id])).rows[0].path as string;
    expect(await stored(await place(fileId))).toBe(true);
    await stackPool().query(`update public.campaigns set status = 'completed' where id = $1`, [past.campaignId]);
    await stackPool().query(`update public.campaigns set status = 'settled', settled_at = now() - interval '1 year' where id = $1`, [past.campaignId]);
    expect(await removeExpiredProofs()).toBeGreaterThanOrEqual(1);
    expect(await stored(await place(fileId))).toBe(false);
    expect(await stored(await place(current))).toBe(true);
    expect(await openFile(session(reviewer), fileId)).toEqual({ ok: false, code: 'NOT_FOUND' });
    const { rows } = await stackPool().query('select views::int as views from public.view_snapshots where evidence_file_id = $1', [fileId]);
    expect(rows).toEqual([{ views: 900 }]);
    expect(await removeExpiredProofs()).toBe(0);
  });
});
