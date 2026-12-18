import { ArrowDown, ArrowLeft } from "lucide-react";
import TikTokPlayer from "./TikTokPlayer";
import { heroClips, type Clip } from "../data/clips";

/*
  One horizontal podcast episode becomes three vertical clips, each from a different
  angle of the same material. The episode and the side cards are an original illustration
  drawn in markup. When a real clip is set (src/data/clips.ts), it plays in the middle card
  through TikTok's own player, and the caption says which part is real.
*/
const clips = [
  { tag: "سؤال لافت", caption: "«وش أكبر غلطة سويتها في أول سنة؟»", time: "0:24", color: "var(--color-clip-a)", start: "12%", width: "14%", tilt: "lg:rotate-[5deg] lg:translate-y-4" },
  { tag: "إجابة قصيرة", caption: "«ثلاث أشياء لو عرفتها بدري…»", time: "0:41", color: "var(--color-clip-b)", start: "43%", width: "18%", tilt: "lg:-translate-y-2" },
  { tag: "لحظة تستحق المشاركة", caption: "«هنا تغيّر كل شيء»", time: "0:18", color: "var(--color-clip-c)", start: "76%", width: "11%", tilt: "lg:-rotate-[5deg] lg:translate-y-4" },
];

// Card order on screen is [right, middle, left] in RTL; the first real clip takes the middle.
const realBySlot: (Clip | undefined)[] = [heroClips[1], heroClips[0], heroClips[2]];
const hasReal = heroClips.length > 0;
const allReal = realBySlot.every(Boolean);

function RealTag() {
  return (
    <span className="pointer-events-none absolute start-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[0.62rem] leading-tight font-semibold text-white sm:text-xs">
      مقطع حقيقي
    </span>
  );
}

function Speaker({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center ${className}`} aria-hidden="true">
      <div className="aspect-square w-[34%] shrink-0 rounded-full bg-white/85" />
      <div className="mt-[6%] h-[40%] w-[78%] rounded-t-[999px] bg-white/85" />
    </div>
  );
}

export default function HeroVisual() {
  return (
    <figure className="mx-auto w-full max-w-5xl">
      <div className="flex flex-col items-center gap-5 lg:flex-row lg:gap-8">
        {/* Long horizontal episode */}
        <div className="w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-surface-2 shadow-[0_30px_80px_-30px_rgba(86,66,230,0.55)] lg:max-w-none lg:flex-[5]">
          <div className="flex items-center justify-between px-5 pt-4 text-xs text-muted">
            <span>حلقة بودكاست كاملة</span>
            <span dir="ltr" className="tabular-nums">48:20</span>
          </div>
          <div className="relative flex aspect-[16/8] items-end justify-center gap-[14%] px-[12%] pt-3">
            <Speaker className="h-full w-[20%] justify-end" />
            <div className="mb-[4%] h-[34%] w-[3px] rounded-full bg-white/40" aria-hidden="true" />
            <Speaker className="h-full w-[20%] justify-end" />
          </div>
          {/* Timeline with the three picked moments */}
          <div className="px-5 pt-4 pb-5" dir="ltr">
            <div className="relative h-2.5 rounded-full bg-white/10">
              {clips.map((c, i) => (
                <span
                  key={c.tag}
                  className="seg absolute inset-y-0 rounded-full"
                  style={{ left: c.start, width: c.width, background: c.color, filter: "brightness(1.6)", animationDelay: `${i * 1.2}s` }}
                />
              ))}
            </div>
          </div>
        </div>

        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-accent">
          <ArrowDown className="size-5 lg:hidden" />
          <ArrowLeft className="hidden size-5 lg:block" />
        </span>

        {/* Three vertical clips */}
        <ul
          className={`grid w-full max-w-md items-center gap-3 lg:max-w-none lg:flex-[6] lg:gap-4 ${realBySlot[1] ? "grid-cols-[1fr_1.45fr_1fr]" : "grid-cols-3"}`}
        >
          {clips.map((c, i) => {
            const real = realBySlot[i];
            if (real && i === 1) {
              return (
                <li key={real.id} className="relative z-10">
                  <div
                    className="clip-card relative aspect-[9/16] overflow-hidden rounded-2xl border border-white/25 shadow-[0_30px_70px_-20px_rgba(86,66,230,0.85)]"
                    style={{ animationDelay: "0.4s" }}
                  >
                    <TikTokPlayer clip={real} clean />
                    <RealTag />
                  </div>
                </li>
              );
            }
            if (real) {
              return (
                <li key={real.id} className={c.tilt}>
                  <div
                    className="clip-card relative aspect-[9/16] overflow-hidden rounded-2xl border border-white/20 shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)]"
                    style={{ animationDelay: `${0.25 + i * 0.15}s` }}
                  >
                    <TikTokPlayer clip={real} clean />
                    <RealTag />
                  </div>
                </li>
              );
            }
            return (
              <li key={c.tag} className={c.tilt}>
                <div
                  className="clip-card relative flex aspect-[9/16] flex-col overflow-hidden rounded-2xl border border-white/15 text-white shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)]"
                  style={{ background: c.color, animationDelay: `${0.25 + i * 0.15}s` }}
                >
                  <span className="m-2 self-start rounded-md bg-black/40 px-1.5 py-0.5 text-[0.62rem] leading-tight font-semibold sm:text-xs">
                    {c.tag}
                  </span>
                  <Speaker className="mx-auto mt-auto h-[46%] w-[70%] justify-end opacity-90" />
                  <div className="bg-black/50 px-2 py-2">
                    <p className="text-[0.62rem] leading-snug font-medium sm:text-xs">{c.caption}</p>
                    <span dir="ltr" className="mt-0.5 block text-end text-[0.6rem] tabular-nums text-white/80">
                      {c.time}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <figcaption className="mt-8 text-center text-sm text-muted">
        {!allReal && (
          <span className="me-2 rounded-full border border-white/15 px-2.5 py-1 text-xs font-semibold text-ink">مثال توضيحي</span>
        )}
        حلقة واحدة، وثلاث زوايا مختلفة من المادة نفسها.
        {hasReal && (
          <span className="mt-2 block">
            {allReal ? "المقاطع حقيقية من حسابات " : "البطاقات المعلّمة «مقطع حقيقي» من حسابات "}
            {heroClips.map((clip, i) => (
              <span key={clip.id}>
                {i > 0 && "، "}
                <a href={clip.url} target="_blank" rel="noopener noreferrer" dir="ltr" className="font-medium text-ink underline-offset-4 hover:underline">
                  {clip.handle}
                </a>
              </span>
            ))}
            {allReal ? "." : "، والباقي رسم توضيحي."}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
