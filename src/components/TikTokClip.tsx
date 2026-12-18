import TikTokPlayer from "./TikTokPlayer";
import type { Clip } from "../data/clips";

/* A clip card for the "نماذج مقاطع" section: the player with its controls, and a credit. */
export default function TikTokClip({ clip }: { clip: Clip }) {
  return (
    <figure>
      <div className="relative aspect-[9/16] overflow-hidden rounded-3xl border border-white/15 shadow-[0_30px_80px_-30px_rgba(86,66,230,0.7)]">
        <TikTokPlayer clip={clip} />
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-3 text-sm text-muted">
        <span>{clip.label}</span>
        <a href={clip.url} target="_blank" rel="noopener noreferrer" dir="ltr" className="font-medium text-ink transition-colors hover:text-accent">
          {clip.handle}
        </a>
      </figcaption>
    </figure>
  );
}
