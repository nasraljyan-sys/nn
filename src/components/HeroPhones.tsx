import { useEffect, useState } from "react";
import TikTokPlayer from "./TikTokPlayer";
import { heroClips, type Clip } from "../data/clips";

/*
  A fanned stack of phones that rotates through the real clips in src/data/clips.ts.
  Each phone plays its clip muted through TikTok's own player, with the account's
  handle above it.
  If there are fewer than three clips, illustrated phones marked «مثال توضيحي» fill the stack.
*/

type Slide = { kind: "clip"; clip: Clip } | { kind: "example"; tag: string; caption: string; color: string };

const examples: Slide[] = [
  { kind: "example", tag: "مثال توضيحي", caption: "«ثلاث أشياء لو عرفتها بدري…»", color: "var(--color-clip-b)" },
  { kind: "example", tag: "مثال توضيحي", caption: "«هنا تغيّر كل شيء»", color: "var(--color-clip-c)" },
];

const slides: Slide[] = [
  ...heroClips.map((clip): Slide => ({ kind: "clip", clip })),
  ...examples.slice(0, Math.max(0, 3 - heroClips.length)),
];

// Position of each phone by its distance from the front one (0).
// Negative x moves towards the inline end in RTL (left), away from the text.
const place: Record<number, string> = {
  0: "translate-x-0 translate-y-0 scale-100 opacity-100 z-30",
  1: "-translate-x-[46%] -translate-y-[7%] scale-[0.84] opacity-80 z-20",
  2: "-translate-x-[80%] -translate-y-[12%] scale-[0.7] opacity-50 z-10",
  3: "-translate-x-[104%] -translate-y-[16%] scale-[0.58] opacity-30 z-0",
};

function Speaker() {
  return (
    <div className="mx-auto mt-auto flex h-[44%] w-[66%] flex-col items-center justify-end opacity-90" aria-hidden="true">
      <div className="aspect-square w-[34%] shrink-0 rounded-full bg-white/85" />
      <div className="mt-[6%] h-[40%] w-[78%] rounded-t-[999px] bg-white/85" />
    </div>
  );
}

export default function HeroPhones() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;

  useEffect(() => {
    if (paused || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % n), 6000);
    return () => window.clearTimeout(t);
  }, [active, paused, n]);

  return (
    <div
      className="relative mx-auto w-full max-w-[34rem]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Stage: the front phone sits towards the text, the rest fan out behind it */}
      <div className="relative mx-auto aspect-[9/17] w-[58%] translate-x-[14%] sm:w-[50%] lg:ms-[8%] lg:me-auto lg:translate-x-0">
        {slides.map((s, i) => {
          const d = (i - active + n) % n;
          const isFront = d === 0;
          const key = s.kind === "clip" ? s.clip.id : s.caption;
          return (
            <div
              key={key}
              className={`absolute inset-0 origin-bottom transition-all duration-700 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none ${place[Math.min(d, 3)]}`}
              aria-hidden={!isFront}
            >
              <p
                dir="ltr"
                className={`absolute inset-x-0 -top-10 text-center text-xl font-bold tracking-wide whitespace-nowrap text-ink sm:-top-12 sm:text-2xl ${isFront ? "" : "opacity-0"} transition-opacity duration-500`}
              >
                {s.kind === "clip" ? s.clip.handle : ""}
              </p>
              <div className="absolute inset-0 overflow-hidden rounded-[2.1rem] border-[7px] border-[#1d1d2a] bg-black shadow-[0_40px_80px_-30px_rgba(0,0,0,0.95)] ring-1 ring-white/10">
                {s.kind === "clip" ? (
                  <TikTokPlayer clip={s.clip} clean />
                ) : (
                  <div className="absolute inset-0 flex flex-col text-white" style={{ background: s.color }}>
                    <span className="m-3 mt-9 self-start rounded-md bg-black/40 px-2 py-0.5 text-xs font-semibold">{s.tag}</span>
                    <Speaker />
                    <p className="bg-black/50 px-3 py-3 text-sm font-medium">{s.caption}</p>
                  </div>
                )}
                {!isFront && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setActive(i)}
                    className="absolute inset-0 z-20 cursor-pointer"
                    aria-label="اعرض هذا المقطع"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dots */}
      {n > 1 && (
        <div className="mt-8 flex justify-center gap-2" role="group" aria-label="المقاطع">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={s.kind === "clip" ? `مقطع ${s.clip.handle}` : `مثال توضيحي ${i + 1}`}
              aria-current={i === active}
              className="flex h-6 items-center"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === active ? "w-6 bg-accent" : "w-1.5 bg-white/30"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
