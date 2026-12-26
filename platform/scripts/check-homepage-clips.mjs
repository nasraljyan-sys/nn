// Is every clip on the public pages still there, may it be embedded, and do the settings describe it rightly?
//
//   npm run check:clips                  every clip of content/homepage-clips.ts, demo-campaigns.ts and
//                                        content-fields.ts, with the campaigns' covers, then how they divide
//   npm run check:clips -- <address>     one post you may want to add: prints the entry to paste
//
// Asks each platform's public oEmbed address about each post, the same question any page asks before
// embedding one, and reads TikTok's own page of a clip for the names and the cover that its answer
// leaves out. It changes nothing and needs no key. It cannot hear a clip or judge it: watch each new one.

import { contentFields, fieldExamples } from '../content/content-fields.ts';
import { demoCampaigns } from '../content/demo-campaigns.ts';
import { clipCategories, homepageClips, homepageOriginal } from '../content/homepage-clips.ts';
import { readClipLink } from '../lib/clips/link.ts';

const get = (url, options) => fetch(url, { signal: AbortSignal.timeout(20000), ...options });
const REFUSED = { 400: 'not found', 401: 'its owner does not allow embedding: set embed: false', 403: 'its owner does not allow embedding: set embed: false', 404: 'not found, or private' };
const json = async (url) => {
  const answer = await get(url).catch((error) => ({ ok: false, status: error.cause?.code ?? error.name }));
  return answer.ok ? { post: await answer.json() } : { status: answer.status };
};

/** YouTube's pictures of an upright clip and of a lying video, as lib/site/posted-clips.ts names them. */
const FRAMES = { official: ['oardefault', 'maxresdefault'], start: ['oar1', 'maxres1'], middle: ['oar2', 'maxres2'], end: ['oar3', 'maxres3'] };
/** Asks for the picture itself: some of TikTok's picture servers refuse to only be asked about one. */
async function isPicture(url) {
  const answer = await get(url).catch(() => null);
  const found = Boolean(answer?.ok && answer.headers.get('content-type')?.startsWith('image/'));
  await answer?.body?.cancel();
  return found;
}

/** What a platform says about a clip: { creator?, handle, says, picture, upright? }, or { wrong }. */
const ASK = {
  async youtube(link, wide, thumbnail) {
    const { post, status } = await json(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(link.url)}`);
    if (!post) return { status };
    return { creator: post.author_name, handle: decodeURIComponent(post.author_url.split('@')[1] ?? ''), says: post.title, upright: post.height > post.width, picture: `https://i.ytimg.com/vi/${link.videoId}/${FRAMES[thumbnail][wide ? 1 : 0]}.jpg` };
  },
  async tiktok(link) {
    const { post, status } = await json(`https://www.tiktok.com/oembed?url=${encodeURIComponent(link.url)}`);
    if (!post) return { status };
    const page = await (await get(link.url)).text();
    const data = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s.exec(page)?.[1];
    const clip = data && JSON.parse(data).__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct;
    if (!clip) return { status: 404 };
    return { creator: clip.author.nickname.trim(), handle: clip.author.uniqueId, says: clip.desc, upright: clip.video.height > clip.video.width, picture: clip.video.cover };
  },
  async instagram(link) {
    const { post, status } = await json(`https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(link.url)}`);
    if (!post) return { status };
    return { handle: post.author_name, says: post.title, upright: post.thumbnail_height > post.thumbnail_width, picture: post.thumbnail_url };
  },
};

async function check(entry, wide = false) {
  const read = readClipLink(entry.url);
  if (!read.ok || !ASK[read.platform]) return { wrong: ['the address is not one clip on TikTok, Instagram or YouTube'] };
  const said = await ASK[read.platform]({ url: entry.url, videoId: read.videoId }, wide, entry.thumbnail ?? 'official').catch((error) => ({ status: error.name }));
  const facts = { platform: read.platform, videoId: read.videoId, ...said };
  if (!said.handle) {
    if (entry.embed === false && (said.status === 401 || said.status === 403)) return { wrong: [], says: 'embedding refused, as the settings say', facts };
    return { wrong: [REFUSED[said.status] ?? `no answer (${said.status})`], facts };
  }
  const wrong = [];
  const same = (name, mine, theirs) => { if (theirs !== undefined && mine !== theirs) wrong.push(`${name} should be '${theirs}'`); };
  same('platform', entry.platform, read.platform);
  same('videoId', entry.videoId, read.videoId);
  same('handle', entry.handle.toLowerCase(), said.handle.toLowerCase());
  // Instagram's answer has the handle only.
  if (said.creator && entry.creator && !said.creator.includes(entry.creator)) wrong.push(`the account is called "${said.creator}" there`);
  if (said.upright === wide) wrong.push(wide ? 'not a lying video' : 'not an upright video');
  if (!said.picture || !(await isPicture(said.picture))) wrong.push(read.platform === 'youtube' ? `no '${entry.thumbnail ?? 'official'}' picture: choose another of ${Object.keys(FRAMES).join(', ')}` : 'no preview picture: the card shows the platform’s mark instead');
  return { wrong, says: `${said.creator ?? ''} (@${said.handle}): ${(said.says ?? '').replace(/\s+/g, ' ').slice(0, 110)}`, facts };
}

const [address] = process.argv.slice(2);
if (address) {
  const url = address.split('?')[0].replace(/^http:/, 'https:');
  const { facts, says, wrong } = await check({ url, handle: '', creator: '' });
  if (!facts?.handle) { console.error(`✗ ${address}\n  ${wrong.join('\n  ')}`); process.exit(1); }
  const text = (value) => `'${value.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
  console.log(`✓ ${says}\n\nPaste this into content/homepage-clips.ts, then choose the order and the category and write both titles.\nCategories: ${clipCategories.join(', ')}\n
  {
    order: 15, category: 'entertainment', creator: ${text(facts.creator ?? facts.handle)}, handle: ${text(facts.handle)},
    platform: '${facts.platform}', videoId: '${facts.videoId}',
    url: ${text(url)},
    title: '',
    titleEn: '',
    thumbnail: '${wrong.some((x) => x.startsWith("no 'official'")) ? 'middle' : 'official'}',
  },`);
  process.exit(0);
}

/** The clips of the other two files name less: what is left out is read from the address, so it cannot be wrong. */
function entryOf(clip, order, category, handle) {
  const read = readClipLink(clip.url);
  return { ...clip, order, category, platform: read.platform, videoId: read.videoId, handle: clip.handle ?? handle, creator: '', title: clip.title.ar, thumbnail: clip.frame };
}
/** A cover or a profile picture taken from a video: there, embeddable, on the creator's own channel, with that frame. */
const stillOf = (still, order, category, channel) => [entryOf({ ...still, title: { ar: 'cover or profile picture' } }, order, category, channel), true];
const entries = [
  ...[...homepageClips].sort((a, b) => a.order - b.order).map((clip) => [clip, false]),
  ...(homepageOriginal ? [[homepageOriginal, true]] : []),
  ...contentFields.map((field) => [entryOf(fieldExamples[field], 'field', field), false]),
  ...demoCampaigns.flatMap(({ slug, field, creator, cover, clips }) => {
    const channel = creator.accounts.find(({ platform }) => platform === 'youtube').label.slice(1);
    return [stillOf(cover, slug, field, channel), ...(typeof creator.avatar === 'string' ? [] : [stillOf(creator.avatar, slug, field, channel)]), ...clips.map((clip) => [entryOf(clip, slug, field, creator.handle), false])];
  }),
];
const results = [];
// A few at a time: a platform may stop answering somebody who asks for everything at once.
for (let i = 0; i < entries.length; i += 3) results.push(...(await Promise.all(entries.slice(i, i + 3).map(([entry, wide]) => check(entry, wide)))));
let bad = 0;
entries.forEach(([entry], i) => {
  const { wrong, says } = results[i];
  if (wrong.length) bad += 1;
  console.log(`${wrong.length ? '✗' : '✓'} ${entry.order} [${entry.category}, ${entry.platform}] ${entry.creator}: ${entry.title}\n  ${entry.url}${says ? `\n  ${says}` : ''}${wrong.map((x) => `\n  ! ${x}`).join('')}`);
});

const count = (key) => Object.entries(Object.groupBy(homepageClips, (clip) => clip[key])).map(([name, all]) => `${name} ${all.length} (${Math.round((all.length / homepageClips.length) * 100)}%)`).join(', ');
console.log(`\n${homepageClips.length} clips in the homepage's reel\nBy platform: ${count('platform')}\nBy category: ${count('category')}`);
console.log(bad ? `\n${bad} to look at.` : '\nAll there.');
process.exitCode = bad ? 1 : 0;
