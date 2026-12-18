import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";

/*
  Shows a TikTok video through TikTok's official embed player, so the clip stays
  on its owner's account (nothing is downloaded or re-hosted). It plays muted on a loop.
  The player is loaded only when the card is near the screen, and the card shows a
  link to the clip until the player reports that it is ready - so a host that blocks
  embeds (or a visitor who blocks them) still gets a working link.
*/
export interface Clip {
  /** The number at the end of the TikTok video URL. */
  id: string;
  /** Account handle, shown as the credit. */
  handle: string;
  url: string;
  label?: string;
}

export default function TikTokClip({ clip }: { clip: Clip }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.tiktok.com") return;
      const frame = boxRef.current?.querySelector("iframe");
      if (frame && event.source === frame.contentWindow) setReady(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const src = `https://www.tiktok.com/player/v1/${clip.id}?autoplay=1&loop=1&muted=1&controls=1&music_info=0&description=0&rel=0`;

  return (
    <figure>
      <div
        ref={boxRef}
        className="relative aspect-[9/16] overflow-hidden rounded-3xl border border-white/15 bg-surface-2 shadow-[0_30px_80px_-30px_rgba(86,66,230,0.7)]"
      >
        <a
          href={clip.url}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center"
          tabIndex={ready ? -1 : 0}
          aria-hidden={ready}
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-brand text-white">
            <Play aria-hidden="true" className="size-7 translate-x-0.5 fill-current" />
          </span>
          <span className="font-semibold">
            شاهد المقطع على <span dir="ltr">TikTok</span>
          </span>
        </a>
        {near && (
          <iframe
            src={src}
            title={`مقطع من حساب ${clip.handle} على TikTok`}
            allow="autoplay; fullscreen; encrypted-media"
            loading="lazy"
            className={`absolute inset-0 size-full border-0 transition-opacity duration-300 ${ready ? "opacity-100" : "pointer-events-none opacity-0"}`}
          />
        )}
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
