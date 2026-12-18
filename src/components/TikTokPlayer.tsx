import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import type { Clip } from "../data/clips";

/*
  TikTok's official embed player, filling its parent box.
  `clean` hides the player's controls so the clip plays like a muted looping video.
  The iframe loads only when the box is near the screen. Until the player reports
  that it is ready, a link to the clip on TikTok shows in its place, so a page or
  visitor that blocks embeds still gets something that works.
*/
export default function TikTokPlayer({ clip, clean = false }: { clip: Clip; clean?: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const showPlayer = ready && !failed;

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
    // The player posts {type: "onPlayerReady"} once it can play, and
    // {type: "onError" | "onPlayerError"} if it cannot (video removed, private, blocked, rate-limited).
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.tiktok.com") return;
      const frame = boxRef.current?.querySelector("iframe");
      if (!frame || event.source !== frame.contentWindow) return;
      let data: unknown = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      const type = (data as { type?: string } | null)?.type;
      if (type === "onPlayerReady") setReady(true);
      if (type === "onError" || type === "onPlayerError") setFailed(true);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const params = new URLSearchParams({
    autoplay: "1",
    loop: "1",
    muted: "1",
    music_info: "0",
    description: "0",
    rel: "0",
    native_context_menu: "0",
    closed_caption: "0",
    ...(clean
      ? { controls: "0", progress_bar: "0", play_button: "0", volume_control: "0", fullscreen_button: "0", timestamp: "0" }
      : { controls: "1" }),
  });

  return (
    <div ref={boxRef} className="absolute inset-0 bg-black">
      <a
        href={clip.url}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 text-center text-white"
        tabIndex={showPlayer ? -1 : 0}
        aria-hidden={showPlayer}
      >
        <span className={`flex items-center justify-center rounded-full bg-brand ${clean ? "size-11" : "size-16"}`}>
          <Play aria-hidden="true" className={`translate-x-0.5 fill-current ${clean ? "size-5" : "size-7"}`} />
        </span>
        <span className={`font-semibold ${clean ? "text-xs" : ""}`}>
          شاهد المقطع على <span dir="ltr">TikTok</span>
        </span>
      </a>
      {near && !failed && (
        <iframe
          src={`https://www.tiktok.com/player/v1/${clip.id}?${params}`}
          title={`مقطع من حساب ${clip.handle} على TikTok`}
          allow="autoplay; fullscreen; encrypted-media"
          className={`absolute inset-0 size-full border-0 transition-opacity duration-300 ${showPlayer ? "opacity-100" : "pointer-events-none opacity-0"}`}
        />
      )}
    </div>
  );
}
