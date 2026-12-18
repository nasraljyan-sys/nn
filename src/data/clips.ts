/*
  Real clips, shown through TikTok's own player (nothing is downloaded or re-hosted).
  Add only clips you have the right to show.
  To add one: copy the video link and put the number at its end in `id`.
  The first clips rotate as phones in the home page hero (up to four);
  any others appear in the "نماذج مقاطع" section.
*/
export interface Clip {
  /** The number at the end of the TikTok video URL. */
  id: string;
  /** Account handle, shown as the credit. */
  handle: string;
  url: string;
  label?: string;
  /** Optional real, approved figures shown under the phone, e.g. "1.2M+". Leave out if not confirmed. */
  views?: string;
  likes?: string;
}

export const clips: Clip[] = [
  {
    id: "7712607446442806529",
    handle: "@wa3y.3",
    url: "https://www.tiktok.com/@wa3y.3/video/7712607446442806529",
    label: "مقطع قصير",
  },
  {
    id: "7719953664160320775",
    handle: "@sosy_u",
    url: "https://www.tiktok.com/@sosy_u/video/7719953664160320775",
    label: "مقطع قصير",
  },
  {
    id: "7639452551061966087",
    handle: "@biker..content",
    url: "https://www.tiktok.com/@biker..content/video/7639452551061966087",
    label: "مقطع قصير",
  },
];

export const heroClips: Clip[] = clips.slice(0, 4);
export const moreClips: Clip[] = clips.slice(4);
