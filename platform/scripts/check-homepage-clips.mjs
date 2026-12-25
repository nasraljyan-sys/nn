// Is every clip on the homepage still there, and may it be embedded?
//
//   npm run check:clips
//
// Reads content/homepage-clips.ts and asks each platform's public oEmbed address about each post:
// the same question any page asks before embedding one. It changes nothing and needs no key.
// It cannot hear a clip or read its captions: watch each new one yourself.

import { homepageClips, homepageEpisode } from '../content/homepage-clips.ts';
import { readClipLink } from '../lib/clips/link.ts';

const ASK = {
  youtube: (url) => `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`,
  tiktok: (url) => `https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`,
};
const get = (url, options) => fetch(url, { signal: AbortSignal.timeout(15000), ...options });

/** What is wrong with one entry, and what its platform says about it. */
async function check(entry, wide = false) {
  const link = readClipLink(entry.url);
  if (!link.ok) return { wrong: ['the address is not one clip'] };
  const ask = ASK[link.platform];
  if (!ask) return { wrong: [], says: `${link.platform}: opens on its platform; look at it by hand` };
  const answer = await get(ask(entry.url)).catch((error) => ({ ok: false, status: error.cause?.code ?? error.name }));
  if (!answer.ok) {
    if (entry.embed === false && (answer.status === 401 || answer.status === 403)) return { wrong: [], says: 'embedding refused, as the settings say' };
    return { wrong: [{ 400: 'not found', 401: 'its owner does not allow embedding: set embed: false', 403: 'its owner does not allow embedding: set embed: false', 404: 'not found, or private' }[answer.status] ?? `no answer (${answer.status})`] };
  }
  const post = await answer.json();
  const wrong = [];
  if (link.platform === 'youtube') {
    const upright = post.height > post.width;
    if (upright === wide) wrong.push(wide ? 'not a lying video' : 'not an upright video');
    const picture = `https://i.ytimg.com/vi/${link.videoId}/${wide ? 'maxresdefault' : entry.cover ? `oar${entry.cover}` : 'oardefault'}.jpg`;
    const { ok } = await get(picture, { method: 'HEAD' }).catch(() => ({ ok: false }));
    if (!ok) wrong.push('no such preview picture; another frame is used');
    if (post.author_name !== entry.account) wrong.push(`the account is called "${post.author_name}" on YouTube`);
  } else if (!post.thumbnail_url) wrong.push('the platform gives no preview picture: the card shows its mark instead');
  return { wrong, says: [post.author_name, post.title].filter(Boolean).join(': ') };
}

let bad = 0;
for (const [entry, wide] of [...homepageClips.map((clip) => [clip, false]), ...(homepageEpisode ? [[homepageEpisode, true]] : [])]) {
  const { wrong, says } = await check(entry, wide);
  if (wrong.length) bad += 1;
  console.log(`${wrong.length ? '✗' : '✓'} ${entry.account}: ${entry.title}\n  ${entry.url}${says ? `\n  ${says}` : ''}${wrong.map((x) => `\n  ! ${x}`).join('')}`);
}
console.log(bad ? `\n${bad} to look at.` : '\nAll there.');
process.exitCode = bad ? 1 : 0;
