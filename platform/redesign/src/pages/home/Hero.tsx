import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { clip, episode, timecode, type Clip } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { Icon, PlatformIcon } from '@/ui/icons';
import { buttonClass, cx, DemoTag } from '@/ui/kit';
import { poster, SoundButton, useClipVideo } from '@/video/player';
import { gsap, useGSAP } from './motion';
import { JoinButton } from './Requests';

interface Box { x: number; w: number; h: number; full: number }
interface Layout { boxes: Box[]; H: number; W: number }
const GAP = 10;

/**
 * Column sizes. Height is always proportional to approved views. A clip taller than its 9:16
 * frame at the base width grows wider, so faces are never stretched; a shorter one stays partly
 * inside the timeline it was cut from.
 */
export function solve(views: number[], W: number, H: number): Box[] {
  const max = Math.max(...views);
  const hs = views.map((v) => (v / max) * H);
  const width = (u: number) => hs.map((h) => Math.max(u, (h * 9) / 16));
  let lo = 40, hi = W;
  for (let i = 0; i < 30; i++) { const u = (lo + hi) / 2; if (width(u).reduce((a, b) => a + b, 0) + GAP * (views.length - 1) > W) hi = u; else lo = u; }
  const ws = width(lo);
  let x = 0;
  return ws.map((w, i) => { const b = { x, w, h: hs[i]!, full: Math.max(hs[i]!, (w * 16) / 9) }; x += w + GAP; return b; });
}

export function Hero() {
  const { t, dir, lang, motion, href } = useApp();
  const root = useRef<HTMLElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const [L, setL] = useState<Layout | null>(null);
  const [n, setN] = useState(7);
  const [active, setActive] = useState(6);
  const [running, setRunning] = useState(true);
  const all = useMemo(() => episode.cuts.map((c) => ({ ...c, clip: clip(c.clip) })), []);
  const shown = all.slice(all.length - n);
  const act = Math.min(active, n - 1);

  useLayoutEffect(() => {
    const measure = () => {
      const f = field.current, tx = text.current;
      if (!f || !tx) return;
      const W = f.clientWidth, wide = matchMedia('(min-width: 64rem)').matches;
      const count = wide ? (W > 1160 ? 7 : 5) : W > 560 ? 5 : 3;
      const views = all.slice(all.length - count).map((c) => c.clip.views);
      // Narrower than this and a column's number runs into its neighbour's.
      const least = 74;
      let H = wide ? Math.min(560, f.clientHeight - 96) : count === 5 ? 390 : 300;
      const tr = tx.getBoundingClientRect(), room = f.getBoundingClientRect().bottom - tr.bottom - 46;
      const fits = (h: number) => {
        const boxes = solve(views, W, h), end = boxes[boxes.length - 1]!;
        // Every column stays on the page, and those under the headline do not reach it.
        return end.x + end.w <= W + 1 && boxes.every((b) => b.w >= least && (!wide || b.x > tr.width + 16 || b.h <= room));
      };
      while (H > 220 && !fits(H)) H -= 6;
      setN(count);
      setL({ boxes: solve(views, W, H), H, W });
    };
    measure();
    document.fonts.ready.then(measure);
    const ro = new ResizeObserver(measure);
    if (field.current) ro.observe(field.current);
    if (text.current) ro.observe(text.current);
    return () => ro.disconnect();
  }, [all, lang]);

  const ready = !!L;
  useGSAP(() => {
    if (!ready || motion !== 'full') return;
    const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
    tl.from('[data-word]', { yPercent: 105, duration: 0.85, stagger: 0.07 }, 0)
      .from('[data-rise]', { yPercent: 118, duration: 1.05, stagger: 0.075, clearProps: 'transform' }, 0.12)
      .from('[data-lead]', { y: 18, opacity: 0.01, duration: 0.6, stagger: 0.08, ease: 'power2.out', clearProps: 'all' }, 0.25)
      .from('[data-tag]', { opacity: 0, y: 8, duration: 0.4, stagger: 0.075, clearProps: 'all' }, 0.75);
  }, { scope: root, dependencies: [ready, motion, lang] });

  const next = useCallback(() => setActive((a) => (Math.min(a, n - 1) - 1 + n) % n), [n]);
  const words = (s: string) => s.split(' ').map((w, i) => <span key={i} className="inline-block overflow-clip pt-[.24em] -mt-[.24em] pb-[.2em] -mb-[.2em] me-[.24em] align-top"><span data-word className="inline-block">{w}</span></span>);
  const cur = shown[act]!, box = L?.boxes[act];
  const sign = dir === 'rtl' ? -1 : 1;

  return (
    <section ref={root} data-tone="blue" aria-label={t('من حلقة واحدة إلى كل شاشة', 'One episode, every screen')} className="on-dark relative flex flex-col overflow-x-clip bg-blue-600 text-surface lg:h-[calc(100svh-var(--bar))] lg:max-h-[980px] lg:min-h-[740px]">
      <div className="shell relative flex flex-1 flex-col">
        <div ref={text} className="relative z-10 max-w-[620px] pt-[104px] lg:max-w-[46%] lg:pt-[clamp(96px,13vh,136px)]">
          <h1 className="d-hero" aria-label={t('من حلقة واحدة إلى كل شاشة', 'One episode. Every screen.')}>
            <span aria-hidden="true" className="block">{words(t('من حلقة واحدة', 'One episode.'))}</span>
            <span aria-hidden="true" className="block">{words(t('إلى كل شاشة', 'Every screen.'))}</span>
          </h1>
          <p data-lead className="mt-4 max-w-[33em] text-[17px] leading-[1.75] text-pretty text-blue-on md:text-[18px]">{t('كليبرز معتمدون يقصّون محتواك الطويل وينشرونه على حساباتهم. وأنت تدفع على المشاهدات الموثّقة فقط.', 'Approved clippers cut your long content and post it on their own accounts. You pay only for verified views.')}</p>
          <div data-lead className="mt-6 flex flex-wrap gap-2.5">
            <a href={href('advertiser', 'new')} className={buttonClass('white', 'lg')}>{t('ابدأ حملتك', 'Start a campaign')}<Icon name="arrow" size={19} /></a>
            <JoinButton />
          </div>
        </div>

        <div ref={field} className="relative mt-12 h-[290px] sm:h-[430px] lg:absolute lg:inset-x-[clamp(16px,3.4vw,40px)] lg:bottom-0 lg:mt-0 lg:h-[calc(100%-68px)]">
          <div className="absolute inset-0 [clip-path:inset(-400px_-60px_0_-60px)]" role="group" aria-label={t('مقاطع الحلقة. ارتفاع كل مقطع بقدر مشاهداته المعتمدة.', 'Clips from the episode. Each one stands as tall as its approved views.')}>
            {L && shown.map((c, i) => {
              const b = L.boxes[i]!;
              const h = i === act ? b.full : b.h;
              return <Column key={c.clip.id} c={c.clip} box={b} height={h} sign={sign} active={i === act} playing={running} onPick={() => setActive(i)} onDone={next} />;
            })}
          </div>
        </div>
      </div>

      <div data-tone="ink" className="relative z-10 bg-ink">
        <div className="shell relative py-3">
          <div className="relative h-[58px] overflow-hidden rounded-chip">
            <div aria-hidden="true" className="absolute inset-0 bg-[url('/media/strip.jpg')] bg-[length:auto_100%] bg-repeat-x opacity-35" style={{ backgroundImage: 'url(./media/strip.jpg)' }} />
            {L && shown.map((c, i) => {
              const b = L.boxes[i]!;
              return (
                <button key={c.clip.id} type="button" onClick={() => setActive(i)} aria-pressed={i === act} aria-label={t(`القصّة عند ${timecode(c.from)}`, `Cut at ${timecode(c.from)}`)}
                  className={cx('absolute inset-y-0 start-0 overflow-hidden rounded-chip border-x-[5px] border-y-2 transition-[border-color,background-color] duration-300 -outline-offset-2', i === act ? 'border-surface' : 'border-blue-300/50 hover:border-blue-300')} style={{ width: b.w, transform: `translateX(${sign * b.x}px)` }}>
                  <span aria-hidden="true" className={cx('absolute inset-0 bg-[length:auto_100%] transition-opacity duration-300', i === act ? 'opacity-100' : 'opacity-70')} style={{ backgroundImage: 'url(./media/strip.jpg)', backgroundPosition: `${i * 23}% 0` }} />
                  <span className="fig absolute start-1 bottom-1 rounded-[4px] bg-ink/80 px-1 py-0.5 text-[11px]">{timecode(c.from)}</span>
                </button>
              );
            })}
            {box && <span aria-hidden="true" className="absolute inset-y-0 start-0 w-0.5 bg-focus transition-transform duration-500 ease-out-soft" style={{ transform: `translateX(${sign * (box.x + box.w / 2)}px)` }} />}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-micro text-blue-on">
            <button type="button" onClick={() => setRunning((v) => !v)} aria-pressed={!running} className="inline-flex min-h-8 items-center gap-1.5 rounded-chip bg-surface/12 px-2.5 font-semibold text-surface hover:bg-surface/20"><Icon name={running && motion === 'full' ? 'pause' : 'play'} size={14} />{running && motion === 'full' ? t('أوقف العرض', 'Pause') : t('شغّل العرض', 'Play')}</button>
            <span className="hidden font-semibold text-surface md:inline">{t(episode.title.ar, episode.title.en)}</span>
            <span className="fig hidden md:inline">{timecode(episode.length)}</span>
            <span className="max-md:order-first max-md:w-full max-md:text-[13px]">{t('كل مقطع يرتفع بقدر مشاهداته المعتمدة', 'Each clip rises with its approved views')}</span>
            <DemoTag className="ms-auto text-blue-300" />
          </div>
          <p className="sr-only" aria-live="off">{t(cur.clip.title.ar, cur.clip.title.en)}</p>
        </div>
      </div>
    </section>
  );
}

function Column({ c, box, height, sign, active, playing, onPick, onDone }: { c: Clip; box: Box; height: number; sign: number; active: boolean; playing: boolean; onPick: () => void; onDone: () => void }) {
  const { p, t, motion } = useApp();
  const v = useClipVideo({ media: c.media, active: active && playing, loop: false, onEnded: () => { if (motion === 'full') onDone(); } });
  const press = () => { if (!active) onPick(); if (motion === 'calm' || active) v.toggle(); };
  const cardH = Math.max(box.full, (box.w * 16) / 9);
  return (
    <div className="absolute start-0 bottom-0 transition-transform duration-600 ease-out-soft will-change-transform" style={{ width: box.w, height: cardH, transform: `translate(${sign * box.x}px, ${cardH - height}px)` }}>
      <div data-rise className="absolute inset-0">
        <span data-tag className={cx('absolute inset-x-0 -top-7 flex items-center justify-center gap-1.5 text-[13px] transition-opacity duration-300', active ? 'opacity-100' : 'opacity-85')}><PlatformIcon name={c.platform} size={13} /><span className="fig text-[15px]">{formatCount(c.views)}</span></span>
        <div className={cx('absolute inset-0 overflow-hidden rounded-t-card bg-ink transition-shadow duration-300', active ? 'shadow-clip ring-[3px] ring-surface' : '')}>
          <img src={poster(c.media)} alt="" decoding="async" fetchPriority={c.id === 'c01' ? 'high' : 'auto'} className="absolute inset-0 size-full object-cover object-top" />
          <video {...v.props} aria-label={p(c.title)} className={cx('absolute inset-0 size-full object-cover object-top', !(v.playing || v.state === 'paused') && 'invisible')} />
          <span aria-hidden="true" className={cx('absolute inset-0 bg-blue-700 transition-opacity duration-300', active ? 'opacity-0' : 'opacity-22')} />
          <button type="button" onClick={press} aria-label={active && v.playing ? t(`أوقف: ${c.title.ar}`, `Pause: ${c.title.en}`) : t(`شغّل: ${c.title.ar}، ${formatCount(c.views)} مشاهدة`, `Play: ${c.title.en}, ${formatCount(c.views)} views`)} className="absolute inset-0 -outline-offset-4" />
          {active && !v.playing && <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[38%] mx-auto grid size-14 place-items-center rounded-full bg-surface text-blue-700"><Icon name="play" size={26} /></span>}
          {active && box.w > 130 && <SoundButton className="absolute end-2 top-2" />}
        </div>
      </div>
    </div>
  );
}
