import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useApp } from '@/app/state';
import { campaign, clip, PLATFORM } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { Icon } from '@/ui/icons';
import { cx, DemoTag } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag, poster } from '@/video/player';
import { Head, Section } from './base';

const LIST = 'c24 c06 c17 c02 c19 c01 c22 c03 c21 c05 c04'.split(' ').map(clip);
const FIRST = 5; // the row opens on its middle clip, with neighbours on both sides
/* aria-disabled, not disabled: the button keeps its focus at either end of the row. */
const step = 'grid size-11 place-items-center rounded-control bg-surface text-ink ring-1 ring-line transition-colors hover:bg-blue-100 hover:text-blue-700 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-surface aria-disabled:hover:text-ink';

/**
 * Framed clips in a row that runs past both edges of the screen. Native scroll with snap for touch and
 * trackpad, dragging for a mouse, arrow keys and buttons for everyone. Only the clip in the middle is a player.
 */
export function ClipRow() {
  const { t, p, dir, motion } = useApp();
  const rail = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(FIRST);
  const now = useRef(FIRST);
  const drag = useRef<{ x: number; from: number; last: number; time: number; speed: number; on: boolean } | null>(null);
  const dragged = useRef(false);
  const rtl = dir === 'rtl';

  /** Signed distance of each card's middle from the row's middle. */
  const offsets = useCallback(() => {
    const el = rail.current;
    if (!el) return [];
    const b = el.getBoundingClientRect(), mid = b.left + b.width / 2;
    return [...el.children].map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2 - mid; });
  }, []);
  const nearest = useCallback((shift = 0) => { let best = 0; const all = offsets(); all.forEach((x, i) => { if (Math.abs(x + shift) < Math.abs(all[best]! + shift)) best = i; }); return best; }, [offsets]);
  const to = useCallback((i: number, smooth = true) => {
    const x = offsets()[Math.max(0, Math.min(LIST.length - 1, i))];
    // A scroll by nothing makes a snapping row jump one clip back.
    if (x !== undefined && Math.abs(x) > 1) rail.current?.scrollBy({ left: x, behavior: smooth && motion === 'full' ? 'smooth' : 'auto' });
  }, [offsets, motion]);
  useLayoutEffect(() => {
    now.current = FIRST;
    setAt(FIRST);
    // Fires once on start, then keeps the same clip in the middle when the screen turns or resizes.
    const ro = new ResizeObserver(() => to(now.current, false));
    if (rail.current) ro.observe(rail.current);
    return () => ro.disconnect();
  }, [dir, to]);

  const frame = useRef(0);
  const onScroll = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => { frame.current = 0; now.current = nearest(); setAt(now.current); });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const d = e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : e.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
    if (d) { e.preventDefault(); to(at + d); }
    if (e.key === 'Home') { e.preventDefault(); to(0); }
    if (e.key === 'End') { e.preventDefault(); to(LIST.length - 1); }
  };

  const down = (e: PointerEvent<HTMLUListElement>) => {
    dragged.current = false;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, from: e.currentTarget.scrollLeft, last: e.clientX, time: e.timeStamp, speed: 0, on: false };
  };
  const move = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current, el = e.currentTarget;
    if (!d) return;
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.on = dragged.current = true;
      el.setPointerCapture(e.pointerId);
      el.style.scrollSnapType = 'none';
      el.style.cursor = 'grabbing';
    }
    const dt = Math.max(1, e.timeStamp - d.time);
    d.speed = 0.7 * ((e.clientX - d.last) / dt) + 0.3 * d.speed;
    d.last = e.clientX;
    d.time = e.timeStamp;
    el.scrollLeft = d.from - (e.clientX - d.x);
  };
  const up = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current, el = e.currentTarget;
    drag.current = null;
    if (!d?.on) return;
    el.style.cursor = '';
    to(nearest(e.timeStamp - d.time < 80 ? d.speed * 220 : 0));
    // Snapping comes back once the throw has settled, or it would cut the movement short.
    const back = () => { el.style.scrollSnapType = ''; el.removeEventListener('scrollend', back); clearTimeout(timer); };
    const timer = window.setTimeout(back, 900);
    el.addEventListener('scrollend', back);
  };

  return (
    <Section id="clips" className="overflow-hidden">
      {(h) => (
        <>
          <div className="shell"><Head id={h} badge={t('عمل الكليبرز', 'Clipper work')} title={t('مقاطع كما يراها جمهورك', 'Clips the way your audience sees them')} sub={t('يختار الكليبر اللحظة التي تستوقف المشاهد، ويكتبها على الشاشة، ثم ينشرها من حسابه لمن يتابعه أصلاً.', 'A clipper picks the moment that makes people stop, puts the words on screen, and posts it from an account people already follow.')} /></div>
          <div data-reveal className="mt-8 md:mt-11">
            <ul ref={rail} onScroll={onScroll} onKeyDown={onKeyDown} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} tabIndex={0} aria-label={t('المقاطع، استخدم الأسهم للتنقل', 'Clips, use the arrow keys')}
              onClickCapture={(e) => { if (dragged.current) { dragged.current = false; e.preventDefault(); e.stopPropagation(); } }}
              className="no-scrollbar flex cursor-grab snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain -my-8 py-10 -outline-offset-4 select-none [--w:min(74vw,300px)] md:gap-5">
              {LIST.map((c, i) => {
                const on = i === at;
                return (
                  <li key={c.id} aria-current={on || undefined} onClick={on ? undefined : () => to(i)} className={cx('w-(--w) shrink-0 snap-center rounded-stage bg-surface p-2 ring-1 transition-shadow duration-300 first:ms-[calc(50%-var(--w)/2)] last:me-[calc(50%-var(--w)/2)]', on ? 'ring-blue-300 md:shadow-float' : 'ring-line')}>
                    {on
                      ? <ClipPlayer media={c.media} label={p(c.title)} active className="aspect-[9/16] w-full" rounded="rounded-[13px]" soundClassName="end-2.5 bottom-3.5"><PlaceholderTag className="absolute start-2.5 top-2.5" /></ClipPlayer>
                      : <span className="relative block aspect-[9/16] w-full overflow-hidden rounded-[13px] bg-ink"><img src={poster(c.media)} alt="" draggable={false} loading="lazy" decoding="async" width={432} height={768} className="size-full object-cover" /><PlaceholderTag className="absolute start-2.5 top-2.5" /></span>}
                    <p className="flex min-h-13 items-center justify-between gap-1.5 px-1 pt-1.5"><span className="truncate font-display text-[17px] md:text-[18px] leading-tight font-bold">{p(campaign(c.campaign).client)}</span><span className="shrink-0 text-micro text-muted md:text-[13px]"><span className="fig font-bold text-ink">{formatCount(c.views)}</span> {t('مشاهدة', 'views')} · {p(PLATFORM[c.platform])}</span></p>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="shell mt-6 grid justify-items-center gap-5">
            <div className="flex items-center gap-4">
              <button type="button" aria-label={t('المقطع السابق', 'Previous clip')} aria-disabled={at === 0} onClick={() => to(at - 1)} className={step}><Icon name="chevron" size={20} className="rotate-180" /></button>
              <span aria-hidden="true" className="flex items-center gap-1.5">{LIST.map((c, i) => <span key={c.id} className={cx('h-2 rounded-full transition-[width,background-color] duration-300', i === at ? 'w-6 bg-blue-600' : 'w-2 bg-line')} />)}</span>
              <button type="button" aria-label={t('المقطع التالي', 'Next clip')} aria-disabled={at === LIST.length - 1} onClick={() => to(at + 1)} className={step}><Icon name="chevron" size={20} /></button>
            </div>
            <p role="status" className="sr-only">{t(`المقطع ${at + 1} من ${LIST.length}: ${p(LIST[at]!.title)}`, `Clip ${at + 1} of ${LIST.length}: ${p(LIST[at]!.title)}`)}</p>
            <p className="max-w-[64ch] text-center text-[13px] leading-[1.8] text-muted text-pretty">{t('مقاطع أعددناها لهذه المعاينة وليست أعمالاً سابقة، وأرقامها غير حقيقية. مكانها لمقاطع حملتك، ومع كل مقطع رابط منشوره.', 'Clips made for this preview, not past work, with figures that are not real. Their place is for your campaign’s clips, each with a link to its post.')} <DemoTag /></p>
          </div>
        </>
      )}
    </Section>
  );
}
