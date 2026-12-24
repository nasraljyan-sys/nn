import { useEffect, useMemo, useRef, type KeyboardEvent } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useApp } from '@/app/state';
import { clip, episode, timecode } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { useCompact, useWidth } from '@/ui/charts';
import { cx } from '@/ui/kit';
import { Poster } from '@/video/viewer';
import { clipsAr, ME, type View } from './parts';

export const cuts = episode.cuts.map((k) => ({ ...k, x: clip(k.clip), at: (k.from + k.to) / 2 / episode.length }));
/** A clipper is shown their own clips and nobody else's: the platform's access rules allow no more. */
export const cutsFor = (view: View) => (view === 'clipper' ? cuts.filter((k) => k.x.handle === ME) : cuts);
const ticks = Array.from({ length: 7 }, (_, i) => i * 600);

/**
 * The whole episode as one line, and every clip cut from it standing where it was cut.
 * A column's height is the clip's approved views. Time runs in the reading direction.
 */
export function Timeline({ view, selected, onSelect }: { view: View; selected: string; onSelect: (id: string) => void }) {
  const { t, p, dir, motion } = useApp();
  const compact = useCompact();
  const scroller = useRef<HTMLDivElement>(null);
  const [inner, w] = useWidth<HTMLDivElement>();
  const cuts = useMemo(() => cutsFor(view), [view]);
  const top = Math.max(...cuts.map((k) => k.x.views)), cutViews = cuts.reduce((s, k) => s + k.x.views, 0), cutSeconds = cuts.reduce((s, k) => s + k.to - k.from, 0);
  const now = cuts.find((k) => k.clip === selected) ?? cuts[0]!;
  const sign = dir === 'rtl' ? -1 : 1;

  // Columns rise from the episode once.
  useGSAP(() => {
    if (motion === 'calm') return;
    gsap.from('[data-bar]', { scaleY: 0, duration: 0.7, ease: 'power3.out', stagger: 0.045 });
    gsap.from('[data-cap]', { y: (_, el: HTMLElement) => (el.nextElementSibling as HTMLElement | null)?.offsetHeight ?? 0, duration: 0.7, ease: 'power3.out', stagger: 0.045 });
  }, { scope: inner });

  // On narrow screens the line is wider than the screen: keep the chosen cut in the middle.
  const first = useRef(true);
  useEffect(() => {
    const box = scroller.current;
    if (!box || !w || box.scrollWidth <= box.clientWidth) return;
    const x = sign * (now.at * w - box.clientWidth / 2 + parseFloat(getComputedStyle(box).paddingInlineStart));
    box.scrollTo({ left: x, behavior: first.current || motion === 'calm' ? 'instant' : 'smooth' });
    first.current = false;
  }, [now.at, w, sign, motion]);

  const key = (e: KeyboardEvent) => {
    const i = cuts.indexOf(now);
    const step = e.key === 'ArrowRight' ? sign : e.key === 'ArrowLeft' ? -sign : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? cuts.length - 1 : step ? (i + step + cuts.length) % cuts.length : -1;
    const next = cuts[to];
    if (!next) return;
    e.preventDefault();
    onSelect(next.clip);
    inner.current?.querySelector<HTMLElement>(`[data-cut="${next.clip}"]`)?.focus({ preventScroll: true });
  };

  return (
    <section aria-label={t('خط زمن الحلقة', 'Episode timeline')} className="relative min-w-0">
      <div className="mb-3 md:mb-2 lg:pointer-events-none lg:absolute lg:start-0 lg:top-0 lg:z-10 lg:mb-0">
        <h2 className="d-3 md:text-[26px]">{view === 'clipper' ? t('مقاطعك من هذه الحلقة', 'Your clips from this episode') : t(`حلقة واحدة، ${clipsAr(cuts.length)}`, `One episode, ${cuts.length} clips`)}</h2>
        <p className="text-small text-blue-300">{t(`${formatCount(cutViews)} مشاهدة معتمدة من ${timecode(cutSeconds)} دقائق مقصوصة`, `${formatCount(cutViews)} approved views from ${timecode(cutSeconds)} minutes of cuts`)}</p>
      </div>
      <div ref={scroller} className="no-scrollbar -mx-4 snap-x snap-proximity overflow-x-auto overflow-y-hidden px-4 md:mx-0 md:overflow-visible md:px-0">
        <div ref={inner} className="relative w-[740px] pb-8 [--bm:76px] md:w-full md:[--bm:98px]">
          <div role="tablist" aria-label={t('المقاطع المأخوذة من الحلقة، بترتيب وقتها. كل عمود مقطع، وارتفاعه مشاهداته المعتمدة', 'Clips cut from the episode, in order of time. Each column is a clip; its height is its approved views')} onKeyDown={key} className="relative h-[calc(var(--bm)+130px)] md:h-[calc(var(--bm)+131px)]">
            {cuts.map((k) => {
              const on = k === now;
              return (
                <button key={k.clip} id={`cut-${k.clip}`} type="button" role="tab" data-cut={k.clip} aria-selected={on} aria-controls="cut-facts" tabIndex={on ? 0 : -1} onClick={() => onSelect(k.clip)}
                  className="group/cut absolute bottom-0 w-14 snap-center rounded-t-[8px] ltr:-translate-x-1/2 rtl:translate-x-1/2 md:w-[60px]" style={{ insetInlineStart: `${k.at * 100}%` }}>
                  <span data-cap className="relative z-10 block">
                    <span className={cx('block pb-1.5 text-center font-display text-[15px] leading-tight font-extrabold whitespace-nowrap transition-colors duration-200', on ? 'text-surface' : 'text-blue-300 group-hover/cut:text-surface')}>{compact(k.x.views)}<span className="sr-only">{t(` مشاهدة معتمدة، ${k.x.title.ar}، من ${timecode(k.from)} إلى ${timecode(k.to)}`, ` approved views, ${p(k.x.title)}, ${timecode(k.from)} to ${timecode(k.to)}`)}</span></span>
                    <span data-poster className={cx('relative block aspect-[9/16] overflow-hidden rounded-t-[8px] bg-ink transition-shadow duration-200', on ? 'ring-2 ring-surface' : 'ring-1 ring-surface/20')}>
                      <Poster media={k.x.media} />
                      <span className={cx('absolute inset-0 bg-ink transition-opacity duration-200', on ? 'opacity-0' : 'opacity-25 group-hover/cut:opacity-0')} />
                    </span>
                  </span>
                  <span data-bar className={cx('block origin-bottom transition-colors duration-200', on ? 'bg-blue-600 ring-2 ring-surface' : 'bg-blue-600/60 group-hover/cut:bg-blue-600')} style={{ height: `calc(var(--bm) * ${k.x.views / top})` }} />
                </button>
              );
            })}
          </div>
          <div className="relative h-2.5 rounded-full bg-surface/16">
            {cuts.map((k) => <span key={k.clip} aria-hidden="true" className={cx('absolute inset-y-0 min-w-1.5 rounded-[2px] transition-colors duration-200', k === now ? 'bg-surface' : 'bg-blue-300')} style={{ insetInlineStart: `${(k.from / episode.length) * 100}%`, width: `${((k.to - k.from) / episode.length) * 100}%` }} />)}
          </div>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-7 text-micro text-blue-300">
            {/* `fig` sets its own direction, so the position lives on a wrapper that keeps the page's. */}
            {ticks.map((s) => <span key={s} className={cx('absolute bottom-0 transition-opacity duration-200', s > 0 && 'ltr:-translate-x-1/2 rtl:translate-x-1/2', w > 0 && Math.abs(s / episode.length - now.at) * w < 80 && 'opacity-0')} style={{ insetInlineStart: `${(s / episode.length) * 100}%` }}><span className="fig block leading-5">{timecode(s)}</span></span>)}
            <span className={cx('absolute end-0 bottom-0 transition-opacity duration-200', w > 0 && (1 - now.at) * w < 104 && 'opacity-0')}><span className="fig block leading-5">{timecode(episode.length)}</span></span>
            {/* The playhead: moved with a transform, so choosing a cut slides it along the episode. */}
            <span className="absolute start-0 bottom-0 h-7 w-0" style={{ transform: `translateX(${sign * now.at * w}px)`, transition: motion === 'full' ? 'transform 480ms var(--ease-out-soft)' : 'none' }}>
              <span className="absolute -top-0.5 h-3 w-0.5 bg-surface ltr:-translate-x-1/2 rtl:translate-x-1/2" />
              <span dir="ltr" className="fig absolute start-0 bottom-0 inline-flex h-5 -translate-x-1/2 items-center rounded-chip bg-surface px-2 text-micro whitespace-nowrap text-ink">{timecode(now.from)} – {timecode(now.to)}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
