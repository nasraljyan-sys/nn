// Readings from a platform's own interface: YouTube's answers, written after its discovery
// document, and what is recorded of them. No request leaves this machine.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ YOUTUBE_API_KEY: undefined as string | undefined }));
const system = vi.hoisted(() => ({ claimPlatformReads: vi.fn(), platformReadDone: vi.fn() }));
vi.mock('@/lib/env.server', () => ({ serverEnv: () => env }));
vi.mock('@/lib/supabase/system', () => system);

import { syncPlatforms } from '@/lib/platforms/sync';
import { youtube } from '@/lib/platforms/youtube';

const KEY = 'test-key-that-opens-nothing';
const asked = vi.fn();
const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
const video = (id: string, viewCount?: string, channelId = 'UC1') => ({ kind: 'youtube#video', id, snippet: { channelId }, statistics: { viewCount, likeCount: '3' } });
const channels = { items: [{ id: 'UC1', snippet: { customUrl: '@Creator.One' } }, { id: 'UC2', snippet: { customUrl: 'oldname' } }] };
const answers = (videos: unknown, owners: unknown = channels) =>
  asked.mockImplementation(async (url: URL) => json(url.pathname.endsWith('/videos') ? videos : owners));

beforeEach(() => {
  asked.mockReset();
  vi.stubGlobal('fetch', asked);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('YouTube', () => {
  it('reads the figures, whose video it is, and what is missing', async () => {
    answers({ items: [video('a', '1500'), video('b', '7'), video('c', undefined), video('d', '9', 'UC2')] });
    const read = await youtube(KEY).read([
      { id: 'a', handle: 'creator.one' }, { id: 'b', handle: 'someone.else' }, { id: 'c', handle: 'creator.one' },
      { id: 'd', handle: 'creator.one' }, { id: 'gone', handle: 'creator.one' },
    ]);
    expect(Object.fromEntries(read)).toEqual({
      a: { views: 1500, ownerMatches: true },
      b: { views: 7, ownerMatches: false },
      c: { problem: 'no_figure' },
      d: { views: 9, ownerMatches: null },
      gone: { problem: 'not_found' },
    });
  });

  it('keeps the key out of the address, and the figures when the channels cannot be read', async () => {
    asked.mockImplementation(async (url: URL) => (url.pathname.endsWith('/videos') ? json({ items: [video('a', '10')] }) : new Response('', { status: 500 })));
    expect((await youtube(KEY).read([{ id: 'a', handle: 'x' }])).get('a')).toEqual({ views: 10, ownerMatches: null });
    const [url, request] = asked.mock.calls[0]!;
    expect(String(url)).toMatch(/^https:\/\/youtube\.googleapis\.com\/youtube\/v3\/videos\?/);
    expect(String(url)).not.toContain(KEY);
    expect(request.headers).toEqual({ 'x-goog-api-key': KEY });
  });

  it.each([['a refusal', () => new Response('{}', { status: 403 })], ['an answer of another shape', () => json({ items: 'none' })]])('throws on %s', async (_, answer) => {
    asked.mockImplementation(async () => answer());
    await expect(youtube(KEY).read([{ id: 'a', handle: 'x' }])).rejects.toThrow();
  });
});

describe('recording what the platforms answered', () => {
  const clip = (id: string) => ({ clip_id: `clip-${id}`, video_id: id, handle: 'creator.one' });
  beforeEach(() => {
    env.YOUTUBE_API_KEY = KEY;
    system.claimPlatformReads.mockReset().mockResolvedValue([clip('a'), clip('gone')]);
    system.platformReadDone.mockReset().mockImplementation(async (_: string, answer: object) => 'views' in answer);
  });

  it('asks nobody anything without a key', async () => {
    env.YOUTUBE_API_KEY = undefined;
    expect(await syncPlatforms()).toBe(0);
    expect(system.claimPlatformReads).not.toHaveBeenCalled();
    expect(asked).not.toHaveBeenCalled();
  });

  it('asks YouTube nothing while no clip is due', async () => {
    system.claimPlatformReads.mockResolvedValue([]);
    expect(await syncPlatforms()).toBe(0);
    expect(asked).not.toHaveBeenCalled();
  });

  it('records each answer against its own clip', async () => {
    answers({ items: [video('a', '1500')] });
    expect(await syncPlatforms()).toBe(1);
    expect(system.platformReadDone.mock.calls).toEqual([
      ['clip-a', { views: 1500, ownerMatches: true }],
      ['clip-gone', { problem: 'not_found' }],
    ]);
  });

  it('leaves every clip to be read by hand when the platform fails', async () => {
    asked.mockResolvedValue(new Response('', { status: 503 }));
    expect(await syncPlatforms()).toBe(0);
    expect(system.platformReadDone.mock.calls.map(([, answer]) => answer)).toEqual([{ problem: 'unavailable' }, { problem: 'unavailable' }]);
  });
});
