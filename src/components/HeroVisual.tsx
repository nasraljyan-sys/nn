import { ArrowDown } from "lucide-react";

/*
  Original illustration, drawn in markup: one horizontal podcast episode
  becomes three vertical clips, each from a different angle of the same material.
  No real footage, people or brands are shown.
*/
const clips = [
  { tag: "سؤال لافت", caption: "«وش أكبر غلطة سويتها في أول سنة؟»", time: "0:24", color: "var(--color-clip-a)", start: "12%", width: "14%" },
  { tag: "إجابة قصيرة", caption: "«ثلاث أشياء لو عرفتها بدري…»", time: "0:41", color: "var(--color-clip-b)", start: "43%", width: "18%" },
  { tag: "لحظة تستحق المشاركة", caption: "«هنا تغيّر كل شيء»", time: "0:18", color: "var(--color-clip-c)", start: "76%", width: "11%" },
];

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
    <figure className="relative mx-auto w-full max-w-md lg:max-w-none">
      <span className="absolute -top-3 start-4 z-10 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted shadow-sm">
        مثال توضيحي
      </span>

      <div className="rounded-3xl border border-line bg-surface p-4 shadow-[0_20px_60px_-30px_rgba(14,18,33,0.35)] sm:p-5">
        {/* Long horizontal episode */}
        <div className="overflow-hidden rounded-2xl bg-ink text-white">
          <div className="flex items-center justify-between px-4 pt-3 text-xs text-white/70">
            <span>حلقة بودكاست كاملة</span>
            <span dir="ltr" className="tabular-nums">48:20</span>
          </div>
          <div className="relative flex aspect-[16/7] items-end justify-center gap-[14%] px-[12%] pt-3">
            <Speaker className="h-full w-[20%] justify-end" />
            <div className="mb-[4%] h-[34%] w-[3px] rounded-full bg-white/40" aria-hidden="true" />
            <Speaker className="h-full w-[20%] justify-end" />
          </div>
          {/* Timeline with the three picked moments */}
          <div className="px-4 pt-3 pb-4" dir="ltr">
            <div className="relative h-2.5 rounded-full bg-white/15">
              {clips.map((c, i) => (
                <span
                  key={c.tag}
                  className="seg absolute inset-y-0 rounded-full"
                  style={{ left: c.start, width: c.width, background: c.color, filter: "brightness(1.5)", animationDelay: `${i * 1.2}s` }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="my-3 grid grid-cols-3 gap-3" aria-hidden="true">
          {clips.map((c) => (
            <ArrowDown key={c.tag} className="mx-auto size-5" style={{ color: c.color }} />
          ))}
        </div>

        {/* Three vertical clips */}
        <ul className="grid grid-cols-3 gap-3">
          {clips.map((c, i) => (
            <li
              key={c.tag}
              className="clip-card relative flex aspect-[9/16] flex-col overflow-hidden rounded-xl text-white"
              style={{ background: c.color, animationDelay: `${0.25 + i * 0.15}s` }}
            >
              <span className="m-1.5 self-start rounded-md bg-black/35 px-1.5 py-0.5 text-[0.62rem] leading-tight font-semibold sm:text-[0.7rem]">
                {c.tag}
              </span>
              <Speaker className="mx-auto mt-auto h-[46%] w-[70%] justify-end opacity-90" />
              <div className="bg-black/45 px-1.5 py-1.5">
                <p className="text-[0.62rem] leading-snug font-medium sm:text-[0.72rem]">{c.caption}</p>
                <span dir="ltr" className="mt-0.5 block text-end text-[0.6rem] tabular-nums text-white/80">
                  {c.time}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <figcaption className="mt-3 text-center text-sm text-muted">
        حلقة واحدة، وثلاث زوايا مختلفة من المادة نفسها.
      </figcaption>
    </figure>
  );
}
