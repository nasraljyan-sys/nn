import type { Platform } from '@/lib/campaigns/types';
import type { LinkProblem, LinkReading } from './types';

/**
 * Reads the address of a clip from its text: the platform, the clip's id and the account it
 * names. It exists only so that the submit form can answer while the person is still typing.
 * **The database decides**: `cmd_clip_submit` reads the address again itself
 * (`internal.parse_clip_url`), and nothing worked out here is ever sent to it.
 *
 * It follows that function step by step, and both are tested against the same list of
 * addresses (supabase/tests/clip-links.ts): a change here without a change there is wrong.
 * No address is ever opened, here or on the server.
 */

const handle = '(?<handle>[A-Za-z0-9._-]{1,60})';
const tiktokId = '(?<id>[1-9][0-9]{14,19})';
const instagramId = '(?<id>[A-Za-z0-9_-]{8,40})';
// The last character of an id carries four bits, so only sixteen characters can end one.
const youtubeId = '(?<id>[A-Za-z0-9_-]{10}[AEIMQUYcgkosw048])';
const snapchatId = '(?<id>[A-Za-z0-9_-]{16,128})';
const xId = '(?<id>[1-9][0-9]{0,18})';

const whole = (pattern: string): RegExp => new RegExp(`^${pattern}$`);

interface Site {
  platform: Platform;
  hosts: readonly string[];
  /** A share path: the clip's id is not in its text. */
  short?: RegExp;
  /** The path that carries its id in the query, as `v`. */
  watch?: string;
  /** Every other form of a clip's path. */
  forms: readonly RegExp[];
}

/** Hosts whose every address is a share link. */
const shortHosts = ['vm.tiktok.com', 'vt.tiktok.com', 't.snapchat.com', 't.co'];

const sites: readonly Site[] = [
  {
    platform: 'tiktok',
    hosts: ['www.tiktok.com', 'm.tiktok.com', 'tiktok.com'],
    short: /^t\/./,
    forms: [whole(`@${handle}/video/${tiktokId}`), whole(`v/${tiktokId}\\.html`), whole(`(?:embed|embed/v2|player/v1|share/video)/${tiktokId}`)],
  },
  {
    platform: 'instagram',
    hosts: ['www.instagram.com', 'm.instagram.com', 'instagram.com', 'instagr.am'],
    short: /^share(?:\/|$)/,
    // The same code under /reel, /reels, /p or /tv is the same post.
    forms: [whole(`(?:reel|reels|p|tv)/${instagramId}(?:/embed)?`), whole(`${handle}/(?:reel|p)/${instagramId}`)],
  },
  // A short host, but the id is in its text.
  { platform: 'youtube', hosts: ['youtu.be'], forms: [whole(youtubeId)] },
  {
    platform: 'youtube',
    hosts: ['www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'youtube-nocookie.com'],
    watch: 'watch',
    forms: [whole(`(?:shorts|embed|live|v|e)/${youtubeId}`)],
  },
  {
    platform: 'snapchat',
    hosts: ['www.snapchat.com', 'snapchat.com'],
    short: /^t\/./,
    forms: [whole(`(?:@${handle}/)?spotlight/${snapchatId}`)],
  },
  {
    platform: 'x',
    hosts: ['x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com', 'm.twitter.com'],
    forms: [whole(`(?:${handle}/status(?:es)?|i/web/status)/${xId}(?:/(?:video|photo)/[1-4])?`)],
  },
];

const refused = (problem: LinkProblem): LinkReading => ({ ok: false, problem });

/** The id in the query of a watch page: the value of `v`, when it is written exactly once. */
function watchedId(query: string): string | null {
  const values = query.split('&').filter((parameter) => parameter.startsWith('v='));
  const [only] = values;
  return values.length === 1 && only !== undefined && whole(youtubeId).test(only.slice(2)) ? only.slice(2) : null;
}

export function readClipLink(input: string): LinkReading {
  const text = input.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');
  // Visible ASCII only ("!" to "~"), no backslash, at most 500 characters.
  if (text === '' || text.length > 500 || !/^[!-~]+$/.test(text) || text.includes('\\')) return refused('CLIP_LINK_INVALID');

  // The host is everything up to the first "/", "?" or "#", compared whole; the fragment is
  // dropped, and so are the empty parts of the path.
  const address = text.replace(/^https?:\/\//i, '');
  const host = (/^[^/?#]*/.exec(address)?.[0] ?? '').toLowerCase();
  const [rest = ''] = address.slice(host.length).split('#');
  const [typedPath = ''] = rest.split('?');
  const query = rest.slice(typedPath.length + 1);
  const path = typedPath
    .split('/')
    .filter((part) => part !== '')
    .map((part) => part.replace(/^%40/, '@'))
    .join('/');

  if (shortHosts.includes(host)) return refused('CLIP_LINK_SHORT');
  const site = sites.find(({ hosts }) => hosts.includes(host));
  if (!site) return refused('CLIP_LINK_UNSUPPORTED');
  if (site.short?.test(path)) return refused('CLIP_LINK_SHORT');

  if (path === site.watch) {
    const videoId = watchedId(query);
    return videoId === null ? refused('CLIP_LINK_INVALID') : { ok: true, platform: site.platform, videoId, handle: null };
  }
  for (const form of site.forms) {
    const parts = form.exec(path)?.groups;
    if (parts?.id === undefined) continue;
    const named = parts.handle?.toLowerCase() ?? null;
    // On X, "/i/status/…" names nobody.
    return { ok: true, platform: site.platform, videoId: parts.id, handle: site.platform === 'x' && named === 'i' ? null : named };
  }
  // A platform we know, and not a clip: a profile, a story, a picture post.
  return refused('CLIP_LINK_INVALID');
}
