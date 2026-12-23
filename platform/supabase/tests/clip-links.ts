// THE LINK LIST — every form of a clip's address the system reads, and every form it refuses.
//
// One list for the two readers of an address: the database function internal.parse_clip_url
// (the authority: the duplicate key of BR-3.2 is built from its answer) and the application's
// own reader, which only gives the submit form an early answer. Both are tested against these
// rows, so they cannot drift apart. Pure data: no imports.
//
// Reading a row:   input    what a clipper pastes
//                  expect   the clip it names — rows with the same `key` are the same clip and
//                           must give the same (platform, videoId); different keys differ —
//                           or the `problem` it is refused with, and `why`
//                  handle   the account the address names, lower-cased; null when it names none
//                  sqlOnly  an input only the database can be handed (null)
//
// Every id, code and handle below is invented. The forms come from knowledge of the
// platforms, not from a check against them: hosts are compared strictly, id lengths loosely.

export type ClipLinkPlatform = 'tiktok' | 'instagram' | 'youtube' | 'snapchat' | 'x';
export type ClipLinkProblem = 'CLIP_LINK_INVALID' | 'CLIP_LINK_SHORT' | 'CLIP_LINK_UNSUPPORTED';

export interface ClipLinkAccepted {
  key: string;
  platform: ClipLinkPlatform;
  videoId: string;
  handle: string | null;
}
export interface ClipLinkRefused {
  problem: ClipLinkProblem;
  why: string;
}
export interface ClipLink {
  id: string;
  input: string | null;
  expect: ClipLinkAccepted | ClipLinkRefused;
  sqlOnly?: true;
}

// The clips. A/B, C/D, E/F, G/J and H/I are pairs that differ in one character.
const TT = '7301234567890123456';
const TT2 = '7301234567890123457';
const IG = 'C1aBcDeFgHi';
const IG2 = 'c1aBcDeFgHi';
const YT = 'Zx9-Kq_7TbA';
const YT2 = 'zx9-Kq_7TbA';
const SC = 'W7_EDlXWTBiXAEEniNoMPwAAYabcdefgh';
const SC2 = 'w7_edlxwtbixaeeninompwaayabcdefgh';
const XP = '1735939200123456789';
const XP2 = '1735939200123456788';

const clip = (key: string, platform: ClipLinkPlatform, videoId: string) => (handle: string | null = null): ClipLinkAccepted => ({ key, platform, videoId, handle });
const A = clip('A', 'tiktok', TT);
const B = clip('B', 'tiktok', TT2);
const C = clip('C', 'instagram', IG);
const D = clip('D', 'instagram', IG2);
const E = clip('E', 'youtube', YT);
const F = clip('F', 'youtube', YT2);
const G = clip('G', 'snapchat', SC);
const J = clip('J', 'snapchat', SC2);
const H = clip('H', 'x', XP);
const I = clip('I', 'x', XP2);

const invalid = (why: string): ClipLinkRefused => ({ problem: 'CLIP_LINK_INVALID', why });
const short = (why: string): ClipLinkRefused => ({ problem: 'CLIP_LINK_SHORT', why });
const unsupported = (why: string): ClipLinkRefused => ({ problem: 'CLIP_LINK_UNSUPPORTED', why });

/** The handles the accepted rows name, per platform: a test account with these handles can submit every form but L7. */
export const clipLinkHandles: Record<ClipLinkPlatform, string> = {
  tiktok: 'rayan.clips',
  instagram: 'rayan.clips',
  youtube: 'rayanclips',
  snapchat: 'rayan.clips',
  x: 'rayan_clips',
};

const tiktok = `https://www.tiktok.com/@rayan.clips/video/${TT}`;

export const clipLinks: ClipLink[] = [
  // ── TikTok ───────────────────────────────────────────────────────────────
  { id: 'L1', input: tiktok, expect: A('rayan.clips') },
  { id: 'L2', input: `https://tiktok.com/@rayan.clips/video/${TT}?is_from_webapp=1&sender_device=pc`, expect: A('rayan.clips') },
  { id: 'L3', input: `http://m.tiktok.com/v/${TT}.html`, expect: A() },
  { id: 'L4', input: `WWW.TikTok.com/@Rayan.Clips/video/${TT}/`, expect: A('rayan.clips') },
  { id: 'L5', input: `https://www.tiktok.com/embed/v2/${TT}`, expect: A() },
  { id: 'L6', input: `https://www.tiktok.com/%40rayan.clips/video/${TT}?_r=1#top`, expect: A('rayan.clips') },
  // The same clip by its text, under another handle: the key is A, and the submission is refused for the handle.
  { id: 'L7', input: `https://www.tiktok.com/@someone.else/video/${TT}`, expect: A('someone.else') },
  { id: 'L8', input: `https://www.tiktok.com/@rayan.clips/video/${TT2}`, expect: B('rayan.clips') },

  // ── Instagram ────────────────────────────────────────────────────────────
  { id: 'L9', input: `https://www.instagram.com/reel/${IG}/`, expect: C() },
  { id: 'L10', input: `https://instagram.com/reels/${IG}?igsh=MWx0abc==`, expect: C() },
  { id: 'L11', input: `https://www.instagram.com/p/${IG}/?utm_source=ig_web_copy_link`, expect: C() },
  { id: 'L12', input: `https://www.instagram.com/rayan.clips/reel/${IG}/`, expect: C('rayan.clips') },
  { id: 'L13', input: `https://instagr.am/p/${IG}`, expect: C() },
  { id: 'L14', input: `https://www.instagram.com/reel/${IG2}/`, expect: D() },

  // ── YouTube ──────────────────────────────────────────────────────────────
  { id: 'L15', input: `https://www.youtube.com/shorts/${YT}`, expect: E() },
  { id: 'L16', input: `https://youtu.be/${YT}?si=abc123`, expect: E() },
  { id: 'L17', input: `https://m.youtube.com/watch?v=${YT}&feature=share`, expect: E() },
  { id: 'L18', input: `https://www.youtube.com/watch?app=desktop&v=${YT}&t=5s`, expect: E() },
  { id: 'L19', input: `https://youtube.com/embed/${YT}`, expect: E() },
  { id: 'L20', input: `https://www.youtube.com/shorts/${YT2}`, expect: F() },

  // ── Snapchat ─────────────────────────────────────────────────────────────
  { id: 'L21', input: `https://www.snapchat.com/spotlight/${SC}?share_id=x&locale=ar`, expect: G() },
  { id: 'L22', input: `https://snapchat.com/@rayan.clips/spotlight/${SC}`, expect: G('rayan.clips') },

  // ── X ────────────────────────────────────────────────────────────────────
  { id: 'L23', input: `https://x.com/rayan_clips/status/${XP}?s=20&t=abc`, expect: H('rayan_clips') },
  { id: 'L24', input: `https://twitter.com/rayan_clips/status/${XP}`, expect: H('rayan_clips') },
  { id: 'L25', input: `https://mobile.twitter.com/i/web/status/${XP}`, expect: H() },
  { id: 'L26', input: `https://x.com/rayan_clips/status/${XP}/video/1`, expect: H('rayan_clips') },
  { id: 'L27', input: `https://x.com/rayan_clips/status/${XP2}`, expect: I('rayan_clips') },

  // ── Short links: the id is not in the text, and nothing opens a link ─────
  { id: 'L28', input: 'https://vm.tiktok.com/ZMabc123/', expect: short('TikTok share host') },
  { id: 'L29', input: 'https://vt.tiktok.com/ZSabc123/', expect: short('TikTok share host') },
  { id: 'L30', input: 'https://www.tiktok.com/t/ZTabc123/', expect: short('TikTok /t/ share path') },
  { id: 'L31', input: 'https://www.instagram.com/share/reel/BAabc123_x', expect: short('Instagram /share/ path') },
  { id: 'L32', input: 'https://t.snapchat.com/AbC123xy', expect: short('Snapchat share host') },
  { id: 'L33', input: 'https://t.co/AbC123xyz', expect: short('X share host') },

  // ── A supported host, but not a clip ─────────────────────────────────────
  { id: 'L34', input: 'https://www.tiktok.com/@rayan.clips', expect: invalid('a profile') },
  { id: 'L35', input: `https://www.tiktok.com/@rayan.clips/photo/${TT}`, expect: invalid('a picture post') },
  { id: 'L36', input: 'https://www.tiktok.com/@rayan.clips/video/12abc', expect: invalid('the id is not a number') },
  { id: 'L37', input: `https://www.youtube.com/watch?v=${YT}&v=aaaaaaaaaaa`, expect: invalid('two v parameters') },
  { id: 'L38', input: 'https://www.youtube.com/clip/UgkxAbCdEfGhIjKlMnOp', expect: invalid('a cut of another video, with an id of its own') },
  { id: 'L39', input: 'https://www.youtube.com/shorts/short', expect: invalid('the id is not 11 characters') },
  { id: 'L40', input: 'https://www.instagram.com/stories/rayan/3141592653589793238/', expect: invalid('a story') },
  { id: 'L41', input: 'https://www.instagram.com/reels/audio/123456789012345/', expect: invalid('an audio page') },

  // ── Other hosts, look-alikes, internal addresses, other schemes ──────────
  { id: 'L42', input: 'https://www.facebook.com/reel/123456789012345', expect: unsupported('a platform that is not supported') },
  { id: 'L43', input: `https://www.tiktok.com.evil.example/@a/video/${TT}`, expect: unsupported('the platform name is only the start of the host') },
  { id: 'L44', input: `https://www.tiktok.com@evil.example/@a/video/${TT}`, expect: unsupported('the platform name is a user name, the host is another') },
  { id: 'L45', input: `https://evil.example/?u=https://www.tiktok.com/@a/video/${TT}`, expect: unsupported('the platform address is only a parameter') },
  { id: 'L46', input: `https://www.tiktok.com:8443/@a/video/${TT}`, expect: unsupported('a port') },
  { id: 'L47', input: `http://127.0.0.1/@a/video/${TT}`, expect: unsupported('a loopback address') },
  { id: 'L48', input: 'http://169.254.169.254/latest/meta-data/', expect: unsupported('a link-local address') },
  { id: 'L49', input: 'javascript:alert(1)', expect: unsupported('not a web address') },
  { id: 'L50', input: 'file:///etc/passwd', expect: unsupported('not a web address') },

  // ── Characters that are refused before any host is compared ──────────────
  { id: 'L51', input: `https://www.tikt\u043Ek.com/@a/video/${TT}`, expect: invalid('a Cyrillic letter in the host') },
  { id: 'L52', input: `https://www.tiktok.com\\@evil.example/@a/video/${TT}`, expect: invalid('a backslash') },
  { id: 'L53', input: 'https://www.tiktok.com/@a/video/\u0667\u0663\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669\u0660\u0661\u0662\u0663\u0664\u0665\u0666', expect: invalid('Arabic-Indic digits') },
  { id: 'L54', input: `https://www.tiktok.com/@a/video/${TT}\nhttps://x.com`, expect: invalid('a line break inside') },
  { id: 'L55', input: `https://vxtwitter.com/a/status/${XP}`, expect: unsupported('a mirror of X') },
  { id: 'L56', input: "https://www.youtube.com/shorts/'%20or%201=1--", expect: invalid('not an id') },
  { id: 'L57', input: `${tiktok}?x=${'a'.repeat(500)}`, expect: invalid('longer than 500 characters') },

  // ── TikTok, the other forms ──────────────────────────────────────────────
  { id: 'L58', input: `https://m.tiktok.com/@rayan.clips/video/${TT}`, expect: A('rayan.clips') },
  { id: 'L59', input: `tiktok.com/@rayan.clips/video/${TT}`, expect: A('rayan.clips') },
  { id: 'L60', input: `HTTPS://WWW.TIKTOK.COM/@RAYAN.CLIPS/video/${TT}`, expect: A('rayan.clips') },
  { id: 'L61', input: `https://www.tiktok.com/embed/${TT}`, expect: A() },
  { id: 'L62', input: `https://www.tiktok.com/player/v1/${TT}`, expect: A() },
  { id: 'L63', input: `https://www.tiktok.com/share/video/${TT}`, expect: A() },
  { id: 'L64', input: `https://www.tiktok.com//@rayan.clips//video/${TT}//`, expect: A('rayan.clips') },
  { id: 'L65', input: `  ${tiktok}\n`, expect: A('rayan.clips') },
  { id: 'L66', input: `${tiktok}?x=${'a'.repeat(500 - tiktok.length - 3)}`, expect: A('rayan.clips') },   // exactly 500 characters
  { id: 'L67', input: 'https://www.tiktok.com/@rayan.clips/video/0301234567890123456', expect: invalid('an id that starts with zero') },
  { id: 'L68', input: `https://www.tiktok.com/@rayan.clips/Video/${TT}`, expect: invalid('the words of a path are read as written') },
  { id: 'L69', input: `${tiktok}/extra`, expect: invalid('something after the id') },
  { id: 'L70', input: `https://www.tiktok.com./@a/video/${TT}`, expect: unsupported('a dot after the host') },
  { id: 'L71', input: 'https://vm.tiktok.com', expect: short('TikTok share host, even without a path') },
  { id: 'L72', input: `${tiktok}1234`, expect: invalid('an id of 23 digits') },
  { id: 'L73', input: `https://www.tiktok.com?x=/@a/video/${TT}`, expect: invalid('the clip is only a parameter') },
  { id: 'L74', input: `https://ads.tiktok.com/@a/video/${TT}`, expect: unsupported('a host of the platform that is not on the list') },

  // ── Instagram, the other forms ───────────────────────────────────────────
  { id: 'L75', input: `https://m.instagram.com/reel/${IG}/`, expect: C() },
  { id: 'L76', input: `https://www.instagram.com/tv/${IG}/`, expect: C() },
  { id: 'L77', input: `https://www.instagram.com/reel/${IG}/embed`, expect: C() },
  { id: 'L78', input: `https://www.instagram.com/p/${IG}/embed/`, expect: C() },
  { id: 'L79', input: `https://www.instagram.com/Rayan.Clips/p/${IG}/`, expect: C('rayan.clips') },
  { id: 'L80', input: `INSTAGRAM.COM/reel/${IG}`, expect: C() },
  { id: 'L81', input: `https://www.instagram.com/reel/${IG}/?igshid=abc&utm_medium=copy_link#x`, expect: C() },
  { id: 'L82', input: 'https://www.instagram.com/share/p/BAabc123_x', expect: short('Instagram /share/ path') },
  { id: 'L83', input: 'https://www.instagram.com/share/BAabc123_x', expect: short('Instagram /share/ path') },
  { id: 'L84', input: 'https://www.instagram.com/rayan.clips/', expect: invalid('a profile') },
  { id: 'L85', input: 'https://www.instagram.com/reel/short/', expect: invalid('a code under 8 characters') },
  { id: 'L86', input: 'https://www.instagram.com/explore/tags/clips/', expect: invalid('a tag page') },
  { id: 'L87', input: `https://www.instagr.am/p/${IG}`, expect: unsupported('a host that is not on the list') },
  { id: 'L88', input: `https://help.instagram.com/reel/${IG}`, expect: unsupported('a host of the platform that is not on the list') },

  // ── YouTube, the other forms ─────────────────────────────────────────────
  { id: 'L89', input: `https://www.youtube.com/watch?v=${YT}`, expect: E() },
  { id: 'L90', input: `https://music.youtube.com/watch?v=${YT}&list=RDAMVM`, expect: E() },
  { id: 'L91', input: `https://www.youtube.com/live/${YT}?feature=share`, expect: E() },
  { id: 'L92', input: `https://www.youtube.com/v/${YT}`, expect: E() },
  { id: 'L93', input: `https://www.youtube.com/e/${YT}`, expect: E() },
  { id: 'L94', input: `https://www.youtube-nocookie.com/embed/${YT}`, expect: E() },
  { id: 'L95', input: `https://youtube-nocookie.com/embed/${YT}`, expect: E() },
  { id: 'L96', input: `youtu.be/${YT}`, expect: E() },
  { id: 'L97', input: `https://YouTu.Be/${YT}/`, expect: E() },
  { id: 'L98', input: `https://www.youtube.com/shorts/${YT}/`, expect: E() },
  { id: 'L99', input: `https://www.youtube.com/watch/?v=${YT}`, expect: E() },
  { id: 'L100', input: `https://www.youtube.com/watch?v=${YT}#&v=aaaaaaaaaaa`, expect: E() },   // what follows "#" is not read
  { id: 'L101', input: 'https://www.youtube.com/watch', expect: invalid('no v parameter') },
  { id: 'L102', input: `https://www.youtube.com/watch?V=${YT}`, expect: invalid('the parameter is v, in lower case') },
  { id: 'L103', input: 'https://www.youtube.com/@rayanclips', expect: invalid('a channel') },
  { id: 'L104', input: 'https://www.youtube.com/playlist?list=PLabc', expect: invalid('a playlist') },
  { id: 'L105', input: 'https://youtu.be/', expect: invalid('no id') },
  { id: 'L106', input: `https://www.youtube.com/watch?vv=${YT}`, expect: invalid('no v parameter') },
  { id: 'L107', input: `https://youtu.be/shorts/${YT}`, expect: invalid('the short host carries the id alone') },
  { id: 'L108', input: `https://www.youtube.com/watch?v=${YT}%20`, expect: invalid('not an id') },
  { id: 'L109', input: `https://www.youtube.com/shorts/${YT}/extra`, expect: invalid('something after the id') },
  { id: 'L110', input: `https://gaming.youtube.com/watch?v=${YT}`, expect: unsupported('a host of the platform that is not on the list') },
  { id: 'L111', input: `https://youtube.com.evil.example/shorts/${YT}`, expect: unsupported('the platform name is only the start of the host') },

  // ── Snapchat, the other forms ────────────────────────────────────────────
  { id: 'L112', input: `https://www.snapchat.com/spotlight/${SC}`, expect: G() },
  { id: 'L113', input: `https://www.snapchat.com/spotlight/${SC}/`, expect: G() },
  { id: 'L114', input: `https://www.snapchat.com/@Rayan.Clips/spotlight/${SC}?locale=en-US`, expect: G('rayan.clips') },
  { id: 'L115', input: `snapchat.com/spotlight/${SC}`, expect: G() },
  { id: 'L116', input: `https://www.snapchat.com/%40rayan.clips/spotlight/${SC}`, expect: G('rayan.clips') },
  { id: 'L117', input: `https://www.snapchat.com/spotlight/${SC2}`, expect: J() },
  { id: 'L118', input: 'https://www.snapchat.com/t/AbC123xy', expect: short('Snapchat /t/ share path') },
  { id: 'L119', input: 'https://www.snapchat.com/add/rayan.clips', expect: invalid('a profile') },
  { id: 'L120', input: 'https://www.snapchat.com/p/abc-123/456', expect: invalid('a saved story') },
  { id: 'L121', input: 'https://www.snapchat.com/spotlight/short', expect: invalid('an id under 16 characters') },
  { id: 'L122', input: 'https://story.snapchat.com/s/abcdefghijklmnop1234', expect: unsupported('a host of the platform that is not on the list') },

  // ── X, the other forms ───────────────────────────────────────────────────
  { id: 'L123', input: `https://www.x.com/rayan_clips/status/${XP}`, expect: H('rayan_clips') },
  { id: 'L124', input: `https://mobile.x.com/rayan_clips/status/${XP}`, expect: H('rayan_clips') },
  { id: 'L125', input: `https://m.twitter.com/rayan_clips/status/${XP}`, expect: H('rayan_clips') },
  { id: 'L126', input: `https://www.twitter.com/Rayan_Clips/statuses/${XP}`, expect: H('rayan_clips') },
  { id: 'L127', input: `https://x.com/i/status/${XP}`, expect: H() },
  { id: 'L128', input: `https://x.com/rayan_clips/status/${XP}/photo/1`, expect: H('rayan_clips') },
  { id: 'L129', input: `X.com/rayan_clips/status/${XP}/`, expect: H('rayan_clips') },
  { id: 'L130', input: 'https://x.com/rayan_clips', expect: invalid('a profile') },
  { id: 'L131', input: 'https://x.com/rayan_clips/status/0735939200123456789', expect: invalid('an id that starts with zero') },
  { id: 'L132', input: `https://x.com/rayan_clips/status/${XP}0`, expect: invalid('an id of 20 digits') },
  { id: 'L133', input: 'https://x.com/i/spaces/1abcDEFghiJKL', expect: invalid('a space, not a post') },
  { id: 'L134', input: `https://x.com/rayan_clips/status/${XP}/analytics`, expect: invalid('something after the id') },
  { id: 'L135', input: 'https://t.co', expect: short('X share host, even without a path') },
  { id: 'L136', input: `https://fxtwitter.com/rayan_clips/status/${XP}`, expect: unsupported('a mirror of X') },

  // ── Not an address at all ────────────────────────────────────────────────
  { id: 'L137', input: '', expect: invalid('empty') },
  { id: 'L138', input: '   ', expect: invalid('spaces only') },
  { id: 'L139', input: null, expect: invalid('nothing'), sqlOnly: true },
  { id: 'L140', input: 'https://', expect: unsupported('no host') },
  { id: 'L141', input: `//www.tiktok.com/@a/video/${TT}`, expect: unsupported('no host before the first slash') },
  { id: 'L142', input: `ftp://www.tiktok.com/@a/video/${TT}`, expect: unsupported('another scheme') },
  { id: 'L143', input: `${tiktok} https://x.com/a/status/1`, expect: invalid('a space inside') },
  { id: 'L144', input: `https://www.tiktok.com/@a/video/\t${TT}`, expect: invalid('a tab inside') },
  { id: 'L145', input: `http://localhost:3000/shorts/${YT}`, expect: unsupported('this machine') },
  { id: 'L146', input: `http://[::1]/shorts/${YT}`, expect: unsupported('a loopback address') },
  { id: 'L147', input: `https://10.0.0.1/shorts/${YT}`, expect: unsupported('a private address') },
  { id: 'L148', input: `https://www.tiktok.com#/@a/video/${TT}`, expect: invalid('the clip is only a fragment') },
  { id: 'L149', input: '<script>alert(1)</script>', expect: unsupported('markup, not an address') },
  { id: 'L150', input: `${tiktok}"onmouseover="x`, expect: invalid('something after the id') },

  // ── YouTube: the last character of an id carries four bits, so only sixteen can end one.
  // A neighbour of a real id could be the same video under another key: refused, not repaired.
  { id: 'L151', input: `https://www.youtube.com/watch?v=${YT.slice(0, 10)}B`, expect: invalid('no id ends in this character') },
  { id: 'L152', input: `https://youtu.be/${YT.slice(0, 10)}C`, expect: invalid('no id ends in this character') },
  { id: 'L153', input: `https://www.youtube.com/shorts/${YT.slice(0, 10)}D`, expect: invalid('no id ends in this character') },
  { id: 'L154', input: `https://www.youtube.com/embed/${YT.slice(0, 10)}_`, expect: invalid('no id ends in this character') },
  ...[...'EIMQUYcgkosw048'].map((last, i): ClipLink => ({
    id: `L${155 + i}`, input: `https://youtu.be/${YT.slice(0, 10)}${last}`, expect: clip('Y' + last, 'youtube', YT.slice(0, 10) + last)(),
  })),
];
