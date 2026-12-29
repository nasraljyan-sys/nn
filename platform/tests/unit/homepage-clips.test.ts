import { describe, expect, it, vi } from 'vitest';
import { clipCategories, homepageClips, homepageOriginal, type HomepageClip } from '@/content/homepage-clips';
import { readClipLink } from '@/lib/clips/link';
import { playerAddress, playerOrder, readPlayerNews, runsAsPicture, startsByItself } from '@/lib/site/clip-player';
import { playerOrigins, postedClips, postedOriginal, readPostedClip } from '@/lib/site/posted-clips';

vi.mock('server-only', () => ({}));
const { tiktokCovers } = await import('@/lib/site/clip-previews');

const entry = (more: Partial<HomepageClip>): HomepageClip => ({ order: 1, category: 'gaming', creator: 'a', handle: 'a', platform: 'youtube', videoId: 'trzjlrYu-sI', url: 'https://www.youtube.com/shorts/trzjlrYu-sI', title: 'ت', titleEn: 't', thumbnail: 'official', ...more });
const short = entry({});
const tiktok = entry({ platform: 'tiktok', videoId: '7228582317659278594', url: 'https://www.tiktok.com/@thmanyah/video/7228582317659278594' });
const reel = entry({ platform: 'instagram', videoId: 'C1aBcDeFgHi', url: 'https://www.instagram.com/reel/C1aBcDeFgHi/' });
const ordered = [...homepageClips].sort((a, b) => a.order - b.order);

describe('the settings file of the homepage clips', () => {
  it.each([...homepageClips, ...(homepageOriginal ? [homepageOriginal] : [])].map((clip) => [clip.url, clip] as const))('%s is one clip the page can show, and is described rightly', (_, clip) => {
    expect(readClipLink(clip.url)).toMatchObject({ ok: true, platform: clip.platform, videoId: clip.videoId });
    expect(readPostedClip(clip)).not.toBeNull();
    for (const text of [clip.creator, clip.handle, clip.title, clip.titleEn]) expect(text.trim()).not.toBe('');
    expect(clip.handle).not.toMatch(/^@/);
  });

  it('shows every clip once, each in a place of its own', () => {
    expect(new Set(postedClips().map((clip) => clip.id)).size).toBe(homepageClips.length);
    expect(new Set(homepageClips.map((clip) => clip.order)).size).toBe(homepageClips.length);
    expect(postedClips().map((clip) => clip.id)).toEqual(ordered.map((clip) => clip.videoId));
  });

  it('opens with five different fields, never puts two of one field or one creator side by side', () => {
    expect(new Set(ordered.slice(0, 5).map((clip) => clip.category)).size).toBe(5);
    // The band repeats, so the last clip stands beside the first.
    ordered.forEach((clip, i) => {
      const next = ordered[(i + 1) % ordered.length]!;
      expect([clip.category, next.category], `${clip.order} and ${next.order}`).not.toEqual([next.category, next.category]);
      expect(clip.creator).not.toBe(next.creator);
    });
  });

  it('has every field, and two clips of one creator at most', () => {
    expect(new Set(homepageClips.map((clip) => clip.category))).toEqual(new Set(clipCategories));
    const of = Map.groupBy(homepageClips, (clip) => clip.creator);
    for (const [creator, clips] of of) expect(clips.length, creator).toBeLessThanOrEqual(2);
  });
});

describe('reading one entry', () => {
  it('finds YouTube’s own pictures: the frame the settings name, then the next best', () => {
    const names = (clip: HomepageClip, wide = false) => readPostedClip(clip, 'ar', wide)?.previews.map((url) => url.split('/').pop());
    expect(readPostedClip(short)?.previews[0]).toBe('https://i.ytimg.com/vi/trzjlrYu-sI/oardefault.jpg');
    expect(names({ ...short, thumbnail: 'start' })).toEqual(['oar1.jpg', 'oar2.jpg', 'hqdefault.jpg']);
    expect(names({ ...short, thumbnail: 'middle' })).toEqual(['oar2.jpg', 'oardefault.jpg', 'hqdefault.jpg']);
    expect(names(short, true)).toEqual(['maxresdefault.jpg', 'hqdefault.jpg']);
    // Theirs are asked for on the server.
    expect(names(tiktok)).toEqual([]);
    expect(names(reel)).toEqual([]);
  });

  it('speaks the page’s language', () => {
    expect(readPostedClip(short, 'ar')?.title).toBe('ت');
    expect(readPostedClip(short, 'en')?.title).toBe('t');
  });

  it('refuses what is not one clip on the platform it names', () => {
    for (const url of ['https://www.youtube.com/@thmanyah', 'https://vm.tiktok.com/abc', 'https://example.com/shorts/trzjlrYu-sI', 'javascript:alert(1)', 'https://x.com/a/status/1234567890', tiktok.url]) {
      expect(readPostedClip({ ...short, url }), url).toBeNull();
    }
  });
});

describe('the official players', () => {
  const clip = (from: HomepageClip) => readPostedClip(from)!;

  it('are asked for by their own addresses', () => {
    expect(playerAddress(clip(short), 'sound')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/trzjlrYu-sI\?/);
    expect(playerAddress(clip(tiktok), 'sound')).toMatch(/^https:\/\/www\.tiktok\.com\/player\/v1\/7228582317659278594\?/);
    expect(playerAddress(clip(reel), 'sound')).toBe('https://www.instagram.com/reel/C1aBcDeFgHi/embed/');
  });

  it('have sound after a press, and never when they start by themselves', () => {
    expect(playerAddress(clip(short), 'sound')).not.toContain('mute=1');
    expect(playerAddress(clip(tiktok), 'sound')).not.toContain('muted=1');
    expect(playerAddress(clip(short), 'muted')).toContain('mute=1');
    for (const start of ['muted', 'picture'] as const) expect(playerAddress(clip(tiktok), start)).toContain('muted=1');
  });

  it('start by themselves only where the platform allows it, and run under our button only on TikTok', () => {
    expect([short, tiktok, reel].map((one) => startsByItself(clip(one)))).toEqual([true, true, false]);
    expect([short, tiktok, reel].map((one) => runsAsPicture(clip(one)))).toEqual([false, true, false]);
    expect(startsByItself(clip({ ...tiktok, embed: false }))).toBe(false);
  });

  it('are the only frames the pages allow, by their exact origin', () => {
    for (const origin of playerOrigins) expect(['https://www.youtube-nocookie.com', 'https://www.tiktok.com', 'https://www.instagram.com']).toContain(origin);
    expect(postedOriginal()?.wide ?? true).toBe(true);
  });
});

describe('what a player says', () => {
  it('understands YouTube', () => {
    expect(readPlayerNews('youtube', '{"event":"initialDelivery","info":{}}')).toBe('alive');
    expect(readPlayerNews('youtube', '{"event":"infoDelivery","info":{"playerState":1}}')).toBe('playing');
    expect(readPlayerNews('youtube', '{"event":"infoDelivery","info":{"playerState":0}}')).toBe('ended');
    expect(readPlayerNews('youtube', '{"event":"onStateChange","info":0}')).toBe('ended');
    expect(readPlayerNews('youtube', '{"event":"onError","info":150}')).toBe('failed');
  });

  it('understands TikTok, and tells one bad clip from a platform that has had enough', () => {
    expect(readPlayerNews('tiktok', { type: 'onPlayerReady', 'x-tiktok-player': true })).toBe('alive');
    expect(readPlayerNews('tiktok', { type: 'onStateChange', value: 1 })).toBe('playing');
    expect(readPlayerNews('tiktok', { type: 'onStateChange', value: 2 })).toBe('paused');
    expect(readPlayerNews('tiktok', { type: 'onStateChange', value: 0 })).toBe('ended');
    expect(readPlayerNews('tiktok', { type: 'onPlayerError', value: { errorCode: 1001, errorType: 'INVALID_VIDEO' } })).toBe('failed');
    expect(readPlayerNews('tiktok', { type: 'onPlayerError', value: { errorCode: 2005, errorType: 'TOO_MANY_REQUESTS' } })).toBe('refused');
  });

  it('ignores everything else', () => {
    for (const data of [null, 7, 'not json', '7', '{}', '{"info":0}']) expect(readPlayerNews('youtube', data)).toBeNull();
    for (const data of [null, 'text', {}, { value: 0 }]) expect(readPlayerNews('tiktok', data)).toBeNull();
    expect(readPlayerNews('instagram', { type: 'onStateChange', value: 1 })).toBeNull();
  });

  it('is asked in its own language', () => {
    expect(JSON.parse(String(playerOrder('youtube', 'pause')))).toEqual({ event: 'command', func: 'pauseVideo', args: [] });
    expect(JSON.parse(String(playerOrder('youtube', 'unMute')))).toEqual({ event: 'command', func: 'unMute', args: [] });
    expect(playerOrder('tiktok', 'pause')).toMatchObject({ type: 'pause', 'x-tiktok-player': true });
    expect(playerOrder('tiktok', 'listen')).toBeNull();
    expect(playerOrder('instagram', 'pause')).toBeNull();
  });
});

describe('the cover of a TikTok clip', () => {
  const page = (video: unknown) => `<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.video-detail': { itemInfo: { itemStruct: { video } } } } })}</script>`;
  it('is read from the clip’s public page, from TikTok’s own hosts only', () => {
    expect(tiktokCovers(page({ cover: 'https://p16-common-sign.tiktokcdn-us.com/a?x=1', originCover: 'https://p19-sign.tiktokcdn.com/b' }))).toEqual(['https://p16-common-sign.tiktokcdn-us.com/a?x=1', 'https://p19-sign.tiktokcdn.com/b']);
    expect(tiktokCovers(page({ cover: 'https://tiktokcdn.com.example.com/a', originCover: 7 }))).toEqual([]);
    expect(tiktokCovers('<html>please sign in</html>')).toEqual([]);
  });
});
