import { useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { Icon } from '@/ui/icons';
import { ClipPlayer, poster } from '@/video/player';

/** The same minute, raw on one side and finished on the other. */
export function BeforeAfter() {
  const { t } = useApp();
  // On a phone the finished clip fills most of the frame, so the line starts beside it.
  const [v, setV] = useState(() => (window.innerWidth < 640 ? 26 : 40));
  const box = useRef<HTMLDivElement>(null);
  const drag = (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setV(Math.max(4, Math.min(96, ((e.clientX - r.left) / r.width) * 100)));
  };
  const label = 'absolute bottom-3 z-20 rounded-chip bg-ink/75 px-2.5 py-1.5 text-micro font-semibold text-surface backdrop-blur-sm md:bottom-4';
  return (
    <section className="bg-surface pb-16 lg:pb-24" aria-label={t('قبل القصّ وبعده', 'Before and after the cut')}>
      <div className="shell grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)] lg:gap-14">
        <div data-reveal>
          <h2 className="d-1">{t('نفس الدقيقة، قبل القصّ وبعده', 'The same minute, before and after')}</h2>
          <p className="mt-3 text-muted">{t('اسحب الخط لترى ما الذي يضيفه الكليبر.', 'Drag the line to see what a clipper adds.')}</p>
          <ul className="mt-5 grid gap-2.5 text-[15px] font-medium">
            {[t('إطار عمودي على المتحدث', 'A vertical frame on the speaker'), t('نص على الشاشة يُقرأ بلا صوت', 'Words on screen, readable with the sound off'), t('بداية من أقوى جملة', 'An opening on the strongest line')].map((x) => <li key={x} className="flex items-center gap-2.5"><Icon name="check" size={18} strokeWidth={2.4} className="text-blue-600" />{x}</li>)}
          </ul>
        </div>
        <div ref={box} dir="ltr" data-reveal className="relative isolate aspect-[4/5] touch-pan-y overflow-hidden rounded-stage bg-ink select-none sm:aspect-video" onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); drag(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(e); }}>
          <img src={poster('wide')} alt={t('لقطة عريضة من الحلقة كما صُوّرت', 'A wide shot of the episode as filmed')} loading="lazy" draggable={false} className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 z-10" style={{ clipPath: `inset(0 0 0 ${v}%)` }}>
            <img src={poster('p01')} alt="" loading="lazy" draggable={false} className="absolute inset-0 size-full scale-125 object-cover blur-2xl" />
            <span className="absolute inset-0 bg-blue-600/80" />
            <ClipPlayer media="p01" label={t('المقطع بعد القصّ', 'The finished clip')} active className="absolute! end-[7%] top-[5%] h-[90%] aspect-[9/16] shadow-float sm:end-[12%]" />
          </div>
          <span className={`${label} left-3 md:left-4`}>{t('قبل', 'Before')}</span>
          <span className={`${label} right-3 md:right-4`}>{t('بعد', 'After')}</span>
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-20 w-[3px] -translate-x-1/2 bg-surface" style={{ left: `${v}%` }}><span className="absolute top-[88%] left-1/2 grid size-13 sm:top-1/2 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface text-blue-700 shadow-float"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg></span></div>
          <input type="range" min={4} max={96} value={Math.round(v)} onChange={(e) => setV(+e.target.value)} aria-label={t('موضع الخط بين قبل وبعد', 'Position of the line between before and after')} className="pointer-events-none absolute inset-x-0 bottom-0 z-30 opacity-0 focus-visible:opacity-100" />
        </div>
      </div>
    </section>
  );
}
