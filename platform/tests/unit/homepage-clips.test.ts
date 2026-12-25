import { describe, expect, it } from 'vitest';
import { homepageClips, homepageEpisode } from '@/content/homepage-clips';
import { playerOrder, readPlayerNews } from '@/lib/site/clip-player';
import { playerOrigins, postedClips, postedEpisode, readPostedClip } from '@/lib/site/posted-clips';

const short = { url: 'https://www.youtube.com/shorts/trzjlrYu-sI', account: 'a', title: 't' };
const tiktok = { url: 'https://www.tiktok.com/@thmanyah/video/7228582317659278594', account: 'a', title: 't' };

describe('the settings file of the homepage clips', () => {
  it.each(homepageClips.map((clip) => [clip.url, clip] as const))('%s is one clip the page can show', (_, clip) => {
    expect(readPostedClip(clip)).not.toBeNull();
    expect(clip.account.trim()).not.toBe('');
    expect(clip.title.trim()).not.toBe('');
  });

  it('shows every entry once', () => {
    expect(new Set(postedClips.map((clip) => clip.id)).size).toBe(homepageClips.length);
  });

  it('names a full episode only on a platform that plays it here', () => {
    if (homepageEpisode) expect(postedEpisode?.player).toMatch(/^https:/);
  });
});

describe('reading one entry', () => {
  it('uses the official player and the official picture of the platform', () => {
    expect(readPostedClip(short)).toMatchObject({ id: 'trzjlrYu-sI', platform: 'youtube', player: expect.stringMatching(/^https:\/\/www\.youtube-nocookie\.com\/embed\/trzjlrYu-sI\?/) });
    expect(readPostedClip(short)?.previews[0]).toBe('https://i.ytimg.com/vi/trzjlrYu-sI/oardefault.jpg');
    expect(readPostedClip(tiktok)?.player).toMatch(/^https:\/\/www\.tiktok\.com\/player\/v1\/7228582317659278594\?/);
  });

  it('shows the frame the settings name, and falls back to the next one', () => {
    expect(readPostedClip({ ...short, cover: 1 })?.previews.map((url) => url.split('/').pop())).toEqual(['oar1.jpg', 'oar2.jpg', 'hqdefault.jpg']);
    expect(readPostedClip({ ...short, cover: 2 })?.previews.map((url) => url.split('/').pop())).toEqual(['oar2.jpg', 'oardefault.jpg', 'hqdefault.jpg']);
    expect(readPostedClip(short, true)?.previews.map((url) => url.split('/').pop())).toEqual(['maxresdefault.jpg', 'hqdefault.jpg']);
  });

  it('has no player for a clip that may not be embedded, nor for Instagram', () => {
    expect(readPostedClip({ ...short, embed: false })?.player).toBeNull();
    expect(readPostedClip({ ...short, url: 'https://www.instagram.com/reel/C1aBcDeFgHi/' })?.player).toBeNull();
  });

  it('refuses what is not one clip on a platform the page can show', () => {
    for (const url of ['https://www.youtube.com/@thmanyah', 'https://vm.tiktok.com/abc', 'https://example.com/shorts/trzjlrYu-sI', 'javascript:alert(1)', 'https://x.com/a/status/1234567890']) {
      expect(readPostedClip({ ...short, url }), url).toBeNull();
    }
  });
});

describe('the players the pages allow', () => {
  it('are only the platforms’ own, by their exact origin', () => {
    for (const origin of playerOrigins) expect(['https://www.youtube-nocookie.com', 'https://www.tiktok.com']).toContain(origin);
  });
});

describe('what a player says', () => {
  it('understands YouTube', () => {
    expect(readPlayerNews('youtube', '{"event":"initialDelivery","info":{}}')).toBe('alive');
    expect(readPlayerNews('youtube', '{"event":"infoDelivery","info":{"playerState":0}}')).toBe('ended');
    expect(readPlayerNews('youtube', '{"event":"onStateChange","info":0}')).toBe('ended');
    expect(readPlayerNews('youtube', '{"event":"onError","info":150}')).toBe('failed');
  });

  it('understands TikTok', () => {
    expect(readPlayerNews('tiktok', { type: 'onPlayerReady', 'x-tiktok-player': true })).toBe('alive');
    expect(readPlayerNews('tiktok', { type: 'onStateChange', value: 0 })).toBe('ended');
    expect(readPlayerNews('tiktok', { type: 'onStateChange', value: 1 })).toBe('alive');
    expect(readPlayerNews('tiktok', { type: 'onPlayerError', value: 1 })).toBe('failed');
  });

  it('ignores everything else', () => {
    for (const data of [null, 7, 'not json', '7', '{}', '{"info":0}']) expect(readPlayerNews('youtube', data)).toBeNull();
    for (const data of [null, 'text', {}, { value: 0 }]) expect(readPlayerNews('tiktok', data)).toBeNull();
  });

  it('is asked in its own language', () => {
    expect(JSON.parse(String(playerOrder('youtube', 'pause')))).toEqual({ event: 'command', func: 'pauseVideo', args: [] });
    expect(playerOrder('tiktok', 'pause')).toMatchObject({ type: 'pause', 'x-tiktok-player': true });
    expect(playerOrder('tiktok', 'listen')).toBeNull();
  });
});
