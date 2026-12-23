// The order of the steps and the rule for deleting in `attachUpload` (lib/campaigns/uploads.ts).
// The path comes from a browser, so what matters most here is what is NOT done: the secret
// key is not used for someone who cannot see the campaign, and nothing is deleted because of
// a refusal that is about the caller. The stack tests prove the same against real storage.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { errorCodes, type ErrorCode } from '@/lib/errors';
import { attachUpload, openFile, prepareUpload, type PersonClient } from '@/lib/campaigns/uploads';
import { samples } from '../support/sample-files';

const system = vi.hoisted(() => ({ readUploadHead: vi.fn(), attestUpload: vi.fn(), discardUpload: vi.fn(), signDownload: vi.fn() }));
vi.mock('@/lib/supabase/system', () => system);

const CAMPAIGN = '3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const OTHER = '9f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b';
const PATH = `${CAMPAIGN}/7c9e6679-7425-40de-944b-e07fc1f90ae7`;
const BUCKET = 'campaign-assets';
const input = { campaignId: CAMPAIGN, path: PATH, kind: 'raw' as const, title: null };

const steps: string[] = [];
interface Person { campaign?: { id: string; status: string } | null; rpc?: { data: unknown; error: { message: string; code?: string } | null }; signed?: { data: unknown; error: { message: string } | null } }

/** A person's client as far as uploads.ts uses it. Every call is noted, in order. */
function person({ campaign = { id: CAMPAIGN, status: 'draft' }, rpc = { data: 'the-asset', error: null }, signed = { data: { signedUrl: 'https://storage.test/signed' }, error: null } }: Person = {}) {
  const calls: unknown[][] = [];
  const sign = (name: string) => (...args: unknown[]) => {
    steps.push(name);
    calls.push([name, ...args]);
    return Promise.resolve(signed);
  };
  const client = {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => (steps.push('read campaign'), Promise.resolve({ data: campaign, error: null })) }) }) }),
    rpc: (name: string, args: unknown) => (steps.push(name), calls.push([name, args]), Promise.resolve(rpc)),
    storage: { from: () => ({ createSignedUploadUrl: sign('sign upload'), createSignedUrl: sign('sign download') }) },
  };
  return { client: client as unknown as PersonClient, calls };
}

const png = samples['image/png'].buffer;
const stored = (head: Uint8Array = png, storedType: string | null = 'image/png', size = 4321) => ({ head: head.subarray(0, 32), size, storedType });

beforeEach(() => {
  steps.length = 0;
  system.readUploadHead.mockReset().mockImplementation(async () => (steps.push('read head'), stored()));
  system.attestUpload.mockReset().mockImplementation(async () => (steps.push('attest'), null));
  system.discardUpload.mockReset().mockImplementation(async () => (steps.push('discard'), true));
  system.signDownload.mockReset().mockImplementation(async () => (steps.push('sign download'), 'https://storage.test/signed'));
});

describe('attaching an uploaded file', () => {
  it('sees the campaign, looks at the bytes, says what they are, and registers — in that order', async () => {
    const { client, calls } = person();
    expect(await attachUpload(client, input)).toEqual({ ok: true, data: { assetId: 'the-asset' } });
    expect(steps).toEqual(['read campaign', 'read head', 'attest', 'cmd_campaign_add_asset']);
    // The recognised type and the size storage counted.
    expect(system.attestUpload).toHaveBeenCalledWith(BUCKET, PATH, 'image/png', 4321);
    expect(calls).toEqual([['cmd_campaign_add_asset', { p_campaign: CAMPAIGN, p_path: PATH, p_kind: 'raw', p_title: null }]]);
  });

  it('refuses a path that is not one of this campaign before asking anybody anything', async () => {
    for (const path of ['', 'x', `${OTHER}/7c9e6679-7425-40de-944b-e07fc1f90ae7`, `${PATH}/x`, `${PATH}.png`, `${CAMPAIGN}/../${OTHER}`]) {
      expect(await attachUpload(person().client, { ...input, path }), path).toEqual({ ok: false, code: 'VALIDATION_FAILED' });
    }
    expect(await attachUpload(person().client, { ...input, campaignId: 'x', path: 'x/x' })).toEqual({ ok: false, code: 'VALIDATION_FAILED' });
    expect(steps).toEqual([]);
  });

  it('never uses the secret key for a campaign the person cannot see, or one that is over', async () => {
    expect(await attachUpload(person({ campaign: null }).client, input)).toEqual({ ok: false, code: 'NOT_FOUND' });
    for (const status of ['completed', 'cancelled', 'settled']) {
      expect(await attachUpload(person({ campaign: { id: CAMPAIGN, status } }).client, input)).toEqual({ ok: false, code: 'INVALID_STATE' });
    }
    expect(new Set(steps)).toEqual(new Set(['read campaign']));
  });

  it('answers UPLOAD_NOT_FOUND when nothing is stored there', async () => {
    system.readUploadHead.mockResolvedValue(null);
    expect(await attachUpload(person().client, input)).toEqual({ ok: false, code: 'UPLOAD_NOT_FOUND' });
    expect(steps).toEqual(['read campaign']);
  });

  it.each([
    ['bytes of no accepted type', stored(Buffer.from('<!doctype html>'))],
    ['an empty file', stored(new Uint8Array(), null, 0)],
    ['an accepted type stored under another accepted type (P21)', stored(samples['image/jpeg'].buffer)],
    ['a stored type that could not be read', stored(png, null)],
  ])('deletes and refuses %s, and records nothing about it', async (_what, head) => {
    system.readUploadHead.mockResolvedValue(head);
    expect(await attachUpload(person().client, input)).toEqual({ ok: false, code: 'FILE_TYPE_NOT_ALLOWED' });
    expect(steps).toEqual(['read campaign', 'discard']);
    expect(system.discardUpload).toHaveBeenCalledWith(BUCKET, PATH);
  });

  it('deletes after a refused attestation only for a fault of the file itself', async () => {
    for (const code of errorCodes) {
      steps.length = 0;
      system.attestUpload.mockResolvedValue(code);
      expect(await attachUpload(person().client, input), code).toEqual({ ok: false, code });
      expect(steps, code).toEqual(['read campaign', 'read head', ...(['FILE_TYPE_NOT_ALLOWED', 'FILE_TOO_LARGE'].includes(code) ? ['discard'] : [])]);
    }
  });

  it('deletes after a refused registration only when the database had already found the file to be the caller’s', async () => {
    const afterOwnership: ErrorCode[] = ['TOO_MANY_FILES', 'VALIDATION_FAILED'];
    for (const code of errorCodes) {
      steps.length = 0;
      expect(await attachUpload(person({ rpc: { data: null, error: { message: code } } }).client, input), code).toEqual({ ok: false, code });
      expect(steps.includes('discard'), code).toBe(afterOwnership.includes(code));
    }
  });
});

describe('preparing an upload', () => {
  const file = { campaignId: CAMPAIGN, mime: 'image/png' as const, size: 70 };

  it('asks for a path and signs the address for it in the same call', async () => {
    const { client, calls } = person({ rpc: { data: { bucket: BUCKET, path: PATH, max_bytes: 1, expires_at: 'x' }, error: null } });
    expect(await prepareUpload(client, file)).toEqual({ ok: true, data: { path: PATH, uploadUrl: 'https://storage.test/signed' } });
    expect(calls).toEqual([['cmd_campaign_prepare_upload', { p_campaign: CAMPAIGN, p_mime: 'image/png', p_size: 70 }], ['sign upload', PATH]]);
  });

  it('passes the refusal on, and asks storage for nothing', async () => {
    const { client } = person({ rpc: { data: null, error: { message: 'TOO_MANY_FILES' } } });
    expect(await prepareUpload(client, file)).toEqual({ ok: false, code: 'TOO_MANY_FILES' });
    expect(steps).toEqual(['cmd_campaign_prepare_upload']);
  });

  it('calls an address storage will not sign, or an answer it cannot read, a fault of ours', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const answer = { data: { bucket: BUCKET, path: PATH }, error: null };
    expect(await prepareUpload(person({ rpc: answer, signed: { data: null, error: { message: 'no' } } }).client, file)).toEqual({ ok: false, code: 'INTERNAL' });
    expect(await prepareUpload(person({ rpc: { data: { bucket: 'other', path: PATH }, error: null } }).client, file)).toEqual({ ok: false, code: 'INTERNAL' });
    expect(await prepareUpload(person({ rpc: { data: null, error: null } }).client, file)).toEqual({ ok: false, code: 'INTERNAL' });
    vi.restoreAllMocks();
  });
});

describe('opening a file', () => {
  const opened = (over: Record<string, unknown> = {}) => ({ data: { bucket: BUCKET, path: PATH, mime: 'image/png', size_bytes: 70, title: 'Logo', campaign_id: CAMPAIGN, ...over }, error: null });

  it('asks the database first, under the person\u2019s session, and only then has the address signed for what it answered', async () => {
    const { client, calls } = person({ rpc: opened() });
    expect(await openFile(client, OTHER)).toEqual({ ok: true, data: { url: 'https://storage.test/signed' } });
    expect(steps).toEqual(['cmd_file_open', 'sign download']);
    // The person's own client asks storage for nothing: it could not read the bucket anyway.
    expect(calls).toEqual([['cmd_file_open', { p_file: OTHER }]]);
    // The bucket, the path, the title and the type are the command's answer, not the request's.
    expect(system.signDownload.mock.calls).toEqual([[BUCKET, PATH, 'Logo', 'image/png']]);
  });

  it('has nothing signed for anyone the database refused: no record, no address', async () => {
    for (const [message, code] of [['NOT_FOUND', 'P0001'], ['UNAUTHENTICATED', 'P0001'], ['permission denied for function cmd_file_open', '42501'], ['connection lost', undefined]] as const) {
      const result = await openFile(person({ rpc: { data: null, error: { message, code } } }).client, OTHER);
      expect(result.ok, message).toBe(false);
    }
    expect(system.signDownload).not.toHaveBeenCalled();
  });

  it('calls an answer it cannot read, a file outside the campaign bucket, or an address that was not signed, a fault of ours', async () => {
    for (const rpc of [opened({ bucket: 'private' }), opened({ path: '../secret' }), opened({ path: `${PATH}/x` }), opened({ mime: null }), { data: null, error: null }]) {
      expect(await openFile(person({ rpc }).client, OTHER)).toEqual({ ok: false, code: 'INTERNAL' });
    }
    expect(system.signDownload).not.toHaveBeenCalled();
    system.signDownload.mockResolvedValue(null);
    expect(await openFile(person({ rpc: opened() }).client, OTHER)).toEqual({ ok: false, code: 'INTERNAL' });
  });

  it('tells a missing session from a file that is not theirs, and asks nothing for an id that is not one', async () => {
    const refused = (message: string, code?: string) => person({ rpc: { data: null, error: { message, code } } }).client;
    expect(await openFile(refused('NOT_FOUND', 'P0001'), OTHER)).toEqual({ ok: false, code: 'NOT_FOUND' });
    expect(await openFile(refused('UNAUTHENTICATED', 'P0001'), OTHER)).toEqual({ ok: false, code: 'UNAUTHENTICATED' });
    expect(await openFile(refused('permission denied for function cmd_file_open', '42501'), OTHER)).toEqual({ ok: false, code: 'UNAUTHENTICATED' });
    steps.length = 0;
    expect(await openFile(person().client, '../secret')).toEqual({ ok: false, code: 'NOT_FOUND' });
    expect(steps).toEqual([]);
  });
});
