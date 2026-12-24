import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, clip, episode, PLATFORM, timecode } from '@/data/demo';
import { formatAmount, formatCount, rewardFor } from '@/data/rules';
import { Icon, PlatformIcon } from '@/ui/icons';
import { cx, DemoTag, Tag } from '@/ui/kit';
import { ClipPlayer, poster } from '@/video/player';
import { gsap, ScrollTrigger, scrollToY, useGSAP } from './motion';

type Box = { x: number; y: number; w: number; h: number };
const crop = (cx: number, y: number, h: number): Box => ({ w: (h * 9) / 16, h, x: cx - (h * 9) / 32, y });
/**
 * The stage is drawn on a fixed board and scaled to fit, so one set of positions serves every screen of its kind.
 * A phone gets its own upright board with three larger clips, not a shrunken copy of the wide one.
 * The crops sit on a photograph-like frame, so unlike the rest they are not mirrored for Arabic.
 */
const WIDE = {
  BW: 720, BH: 560, ids: ['c05', 'c04', 'c02', 'c01'], ep: { x: 20, y: 6, w: 680, h: 382 }, stripTop: 412, stripH: 64,
  crops: [crop(502, 78, 292), crop(216, 78, 292), crop(502, 104, 172), crop(216, 104, 172)],
  colW: 156, inY: 128, postY: 86, barMax: 250, small: 0.78, calcW: 440, calcBottom: 28,
};
const PHONE: typeof WIDE = {
  BW: 360, BH: 440, ids: ['c04', 'c02', 'c01'], ep: { x: 0, y: 44, w: 360, h: 202 }, stripTop: 266, stripH: 54,
  crops: [crop(104, 82, 154), crop(255, 82, 154), crop(104, 96, 91)],
  colW: 112, inY: 112, postY: 66, barMax: 236, small: 0.72, calcW: 236, calcBottom: 0,
};

export function Story() {
  const { t, p, lang, dir, motion } = useApp();
  const section = useRef<HTMLElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const st = useRef<ScrollTrigger | null>(null);
  const [step, setStep] = useState(0);
  const now = useRef(0);
  const [scale, setScale] = useState(1);
  const [phone, setPhone] = useState(() => window.innerWidth < 640);
  const { BW, BH, ids, ep: EP, stripTop, stripH, crops: CROP, colW: COL_W, inY, postY, barMax: BAR_MAX, small, calcW, calcBottom } = phone ? PHONE : WIDE;
  const clipsShown = useMemo(() => ids.map(clip), [ids]);
  const top = clipsShown[clipsShown.length - 1]!, MAX = top.views;
  const COL_H = (COL_W * 16) / 9, COL_GAP = (BW - clipsShown.length * COL_W) / (clipsShown.length - 1);
  const colX = (i: number) => i * (COL_W + COL_GAP);
  const rtl = dir === 'rtl';
  const full = motion === 'full';
  // Mirror a left-to-right board position for Arabic.
  const X = useCallback((x: number, w: number) => (rtl ? BW - x - w : x), [rtl, BW]);

  const reward = rewardFor(top.views, campaign('duha'));
  const steps = [
    { title: t('حلقة طويلة واحدة', 'One long episode'), body: t('يسلّم صانع المحتوى حلقته كاملة، ومعها موجز يوضح ما يُسمح به وما لا يُسمح.', 'The creator hands over the full episode, with a brief that says what is allowed and what is not.') },
    { title: t('الكليبر يلتقط اللحظة', 'Clippers find the moment'), body: t('كليبرز معتمدون يشاهدون الحلقة ويختارون الثواني التي تستحق أن تُقصّ.', 'Approved clippers watch the episode and pick the seconds worth cutting.') },
    { title: t('كل لحظة مقطع', 'Every moment becomes a clip'), body: t('إطار عمودي، ونص على الشاشة، وبداية تشدّ من الثانية الأولى.', 'A vertical frame, words on screen, and an opening that holds from the first second.') },
    { title: t('تُنشر على حساباتهم', 'Posted on their accounts'), body: t('ينشر كل كليبر مقطعه من حسابه الموثّق، على المنصات التي حددتها حملتك.', 'Each clipper posts from a verified account, on the platforms your campaign named.') },
    { title: t('المشاهدات تُقرأ وتُعتمد', 'Views are read and approved'), body: t('لكل رقم مصدر ووقت قراءة. ما لم يُعتمد لا يُحتسب.', 'Every number has a source and a reading time. What is not approved does not count.') },
    { title: t('ثم تُحتسب المكافأة', 'Then the reward is counted'), body: t('معادلة واحدة معلنة قبل البدء، والنتيجة بالهللة.', 'One formula, published before anyone starts, with a result to the halala.') },
  ];

  useLayoutEffect(() => {
    const el = holder.current;
    if (!el) return;
    const fit = () => { setPhone(el.clientWidth < 600); setScale(Math.min(el.clientWidth / BW, el.clientHeight / BH, 1.18)); };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [BW, BH]);

  useGSAP(() => {
    const q = gsap.utils.selector(board);
    // Label s0 to s5 mark the finished pictures. Scrolling picks the label, time plays the way to it.
    const T = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut', duration: 0.6 } });
    let b = 0.02;
    const rest = (i: number) => { T.addLabel(`s${i}`, T.duration()); b = T.duration() + 0.02; };
    T.addLabel('s0', 0);
    // 2 — the clipper marks moments
    T.to(q('[data-dim]'), { opacity: 0.62, duration: 0.4 }, b)
      .fromTo(q('[data-crop]'), { opacity: 0, scale: 1.25 }, { opacity: 1, scale: 1, stagger: 0.08, duration: 0.35, ease: 'back.out(1.6)' }, b)
      .fromTo(q('[data-cut]'), { scaleY: 0 }, { scaleY: 1, stagger: 0.08, duration: 0.3 }, b + 0.05);
    rest(1);
    // 3 — each frame leaves the episode as its own clip
    T.set(q('[data-crop]'), { opacity: 0 }, b)
      .set(q('[data-clip]'), { opacity: 1 }, b)
      .to(q('[data-ep]'), { opacity: 0, scale: 0.94, y: -22, duration: 0.45 }, b + 0.03)
      .to(q('[data-strip]'), { opacity: 0, y: 24, duration: 0.35 }, b)
      .fromTo(q('[data-clip]'), { x: (i: number) => CROP[i]!.x - (COL_W - CROP[i]!.w) / 2, y: (i: number) => CROP[i]!.y, scale: (i: number) => CROP[i]!.w / COL_W }, { x: (i: number) => X(colX(i), COL_W), y: inY, scale: 1, stagger: 0.05, duration: 0.5, ease: 'power3.inOut' }, b + 0.02);
    rest(2);
    // 4 — posted, each on its platform
    T.to(q('[data-clip]'), { y: postY, stagger: 0.04, duration: 0.4 }, b)
      .fromTo(q('[data-post]'), { opacity: 0, y: 26 }, { opacity: 1, y: 0, stagger: 0.07, duration: 0.35, ease: 'power3.out' }, b + 0.1);
    rest(3);
    // 5 — clips stand on their approved views
    const tallest = { each: 0.05, from: 'end' as const }; // first, so the bars are never out of order
    T.to(q('[data-post]'), { opacity: 0, duration: 0.2 }, b)
      .to(q('[data-clip]'), { y: (i: number) => BH - BAR_MAX * (clipsShown[i]!.views / MAX) - COL_H * small - 8, scale: small, duration: 0.55, stagger: tallest }, b + 0.04)
      .fromTo(q('[data-bar]'), { scaleY: 0 }, { scaleY: 1, duration: 0.55, stagger: tallest }, b + 0.04)
      .fromTo(q('[data-views]'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.25, stagger: tallest }, b + 0.32);
    rest(4);
    // 6 — one clip, one formula
    T.to(q('[data-other]'), { opacity: 0.16, duration: 0.35 }, b)
      .to(q('[data-other] [data-views]'), { opacity: 0, duration: 0.2 }, b) // or the card would cut their figures
      .fromTo(q('[data-calc]'), { opacity: 0, x: rtl ? 60 : -60 }, { opacity: 1, x: 0, duration: 0.45, ease: 'power3.out' }, b + 0.05)
      .fromTo(q('[data-line]'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2, stagger: 0.09 }, b + 0.2);
    rest(5);
    tl.current = T;

    if (!full) { T.time(T.labels[`s${now.current}`]!); st.current = null; return; }
    let placed = false;
    let play: gsap.core.Tween | undefined;
    const pick = (self: ScrollTrigger) => {
      const i = Math.min(5, Math.floor(self.progress * 6));
      if (placed && i === now.current) return;
      const to = T.labels[`s${i}`]!;
      // One step takes its own time. A long jump, either way, is played faster instead of being cut.
      if (placed) play = T.tweenTo(to, { duration: Math.min(1.1, Math.abs(to - T.time())), overwrite: true });
      else T.time(to);
      placed = true;
      now.current = i;
      setStep(i);
    };
    st.current = ScrollTrigger.create({ trigger: section.current, start: 'top top', end: 'bottom bottom', onUpdate: pick, onRefresh: pick });
    document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => { play?.kill(); };
  }, { scope: section, dependencies: [full, lang, phone], revertOnUpdate: true });

  const goTo = (i: number) => {
    const T = tl.current, s = st.current;
    if (!T) return;
    if (s) scrollToY(s.start + ((s.end - s.start) * (i ? i + 0.5 : 0)) / 6 + 2, motion);
    else { T.time(T.labels[`s${i}`]!); now.current = i; setStep(i); }
  };

  return (
    <section id="story" data-tone="ink" ref={section} aria-label={t('رحلة الحلقة من التسليم إلى المكافأة', 'The journey of an episode, from hand-over to reward')} className={cx('on-dark relative bg-ink text-surface', full && 'h-[430vh] lg:h-[520vh]')}>
      <div className={cx('overflow-hidden', full ? 'sticky top-(--bar) h-[calc(100svh-var(--bar))]' : 'py-16')}>
        <div className="shell grid h-full grid-cols-[minmax(0,1fr)] content-center gap-x-[5vw] gap-y-5 pt-[72px] pb-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-center lg:pt-16">
          <div className="order-2 lg:order-1">
            <div className="mb-7 hidden flex-wrap items-center gap-x-4 gap-y-2 lg:flex"><h2 className="d-1">{t('رحلة الحلقة', 'The journey of an episode')}</h2><DemoTag className="text-blue-300" /></div>
            <ol className="relative grid max-lg:min-h-[132px] lg:gap-0.5">
              {steps.map((s, i) => (
                <li key={i} className={cx('relative', i !== step && 'max-lg:hidden')}>
                  <button type="button" onClick={() => goTo(i)} aria-current={i === step ? 'step' : undefined} className="grid w-full grid-cols-[34px_1fr] items-start gap-x-3 rounded-control py-1.5 text-start">
                    <span className={cx('fig mt-0.5 grid size-8 place-items-center rounded-chip text-[16px] transition-colors duration-300', i === step ? 'bg-blue-600 text-surface' : i < step ? 'bg-surface/14 text-surface' : 'text-blue-300 ring-1 ring-inset ring-surface/20')}>{i + 1}</span>
                    <span className="min-w-0">
                      <span className={cx('block font-display font-extrabold transition-[color,opacity] duration-300 text-[21px] leading-9 lg:text-[22px]', i === step ? 'text-surface' : 'text-blue-300 hover:text-surface')}>{s.title}</span>
                      <span className={cx('grid transition-[grid-template-rows,opacity] duration-400 ease-out-soft', i === step ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}><span className="overflow-hidden text-[15.5px] leading-7 text-blue-on">{s.body}</span></span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-2 flex items-center gap-1.5 lg:hidden">{steps.map((s, i) => <button key={i} type="button" onClick={() => goTo(i)} aria-label={s.title} aria-current={i === step ? 'step' : undefined} className="grid h-7 flex-1 place-items-center"><span className={cx('h-1 w-full rounded-full transition-colors', i <= step ? 'bg-surface' : 'bg-surface/22')} /></button>)}<DemoTag className="ms-1.5 text-blue-300" /></div>
          </div>

          <div ref={holder} className="order-1 grid h-[min(56svh,440px)] place-items-center sm:h-[min(52svh,520px)] lg:order-2 lg:h-[min(72svh,660px)]">
            <h2 className="sr-only lg:hidden">{t('رحلة الحلقة', 'The journey of an episode')}</h2>
            <div dir="ltr" style={{ width: BW * scale, height: BH * scale }}>
              <div ref={board} className="relative origin-top-left" style={{ width: BW, height: BH, transform: `scale(${scale})` }}>
                <div data-ep className="absolute" style={{ left: EP.x, top: EP.y, width: EP.w, height: EP.h }}>
                  <ClipPlayer media="wide" label={t(episode.title.ar, episode.title.en)} active={step <= 1} controls={false} className="size-full" />
                  <div data-dim className="pointer-events-none absolute inset-0 rounded-card bg-ink opacity-0" />
                </div>
                {CROP.map((c, i) => (
                  <div key={i} data-crop className="absolute overflow-hidden rounded-[8px] opacity-0 ring-[3px] ring-surface" style={{ left: c.x, top: c.y, width: c.w, height: c.h, backgroundImage: 'url(./media/wide.jpg)', backgroundSize: `${EP.w}px ${EP.h}px`, backgroundPosition: `${EP.x - c.x}px ${EP.y - c.y}px` }} />
                ))}
                <div data-strip className="absolute" style={{ left: EP.x, top: stripTop, width: EP.w }}>
                  <div className="relative overflow-hidden rounded-chip bg-[length:auto_100%] bg-repeat-x" style={{ backgroundImage: 'url(./media/strip.jpg)', height: stripH }}>
                    <div data-dim className="absolute inset-0 bg-ink opacity-0" />
                    {(phone ? [0.1, 0.42, 0.74] : [0.12, 0.36, 0.61, 0.83]).map((f, i) => <span key={i} data-cut className="absolute inset-y-0 w-12 origin-bottom sm:w-14 rounded-[4px] border-x-4 border-y-2 border-surface bg-blue-600/45" style={{ [rtl ? 'right' : 'left']: `${f * 100}%` }} />)}
                  </div>
                  <div dir={dir} className="mt-3 flex justify-between text-[15px] text-blue-on sm:text-[17px]"><span className="font-semibold text-surface">{p(episode.title)}</span><span className="fig text-[17px] sm:text-[19px]">{timecode(episode.length)}</span></div>
                </div>
                {clipsShown.map((c, i) => {
                  const h = BAR_MAX * (c.views / MAX), isTop = c === top;
                  return (
                    <div key={c.id} {...(isTop ? {} : { 'data-other': '' })} className="pointer-events-none absolute inset-0">
                      <div data-bar className="absolute origin-bottom rounded-t-[8px] bg-blue-600" style={{ left: X(colX(i), COL_W), bottom: 0, width: COL_W, height: h, transform: 'scaleY(0)' }} />
                      <div data-views dir={dir} className="absolute grid justify-items-center gap-1 text-center opacity-0" style={{ left: X(colX(i), COL_W), bottom: Math.max(14, h / 2 - 30), width: COL_W }}><span className="fig text-[21px] sm:text-[27px]">{formatCount(c.views)}</span><span className="inline-flex items-center gap-1 text-[12px] font-medium whitespace-nowrap text-blue-on sm:text-[14px]">{!phone && <Icon name="check" size={15} strokeWidth={2.6} />}{c.source === 'platform' ? t('قراءة من المنصة', phone ? 'From platform' : 'Platform reading') : t('إدخال بإثبات', 'With proof')}</span></div>
                      <div data-clip className="absolute top-0 left-0 origin-top overflow-hidden rounded-[12px] opacity-0 shadow-clip" style={{ width: COL_W, height: COL_H }}><img src={poster(c.media)} alt="" loading="lazy" className="size-full object-cover" /></div>
                      <div data-post dir={dir} className="absolute grid justify-items-center gap-1.5 opacity-0" style={{ left: X(colX(i), COL_W), top: postY + COL_H + 16, width: COL_W }}><span className="grid size-11 place-items-center rounded-control bg-surface text-ink"><PlatformIcon name={c.platform} size={23} /></span><span className="text-[15px] font-semibold sm:text-[17px]">{p(PLATFORM[c.platform].format)}</span><span dir="ltr" className="text-[13px] text-blue-300 sm:text-[15px]">{c.handle}</span></div>
                    </div>
                  );
                })}
                <div data-calc dir={dir} className="absolute rounded-card bg-surface p-4 text-ink sm:p-6 opacity-0 shadow-float" style={{ [rtl ? 'right' : 'left']: 0, bottom: calcBottom, width: calcW }}>
                  {[
                    [t('مشاهدات معتمدة', 'Approved views'), formatCount(top.views)],
                    [t('لكل ألف مشاهدة', 'Per 1,000 views'), '÷ 1,000'],
                    [t('سعر الألف', 'Rate per 1,000'), `× ${formatAmount(campaign('duha').rate)}`],
                  ].map(([a, b], i) => <p key={i} data-line className="flex items-baseline justify-between py-1 text-[14px] sm:py-1.5 sm:text-[18px]"><span className="text-muted">{a}</span><span className="fig text-[19px] sm:text-[26px]">{b}</span></p>)}
                  <p data-line className="mt-2 flex flex-wrap items-baseline justify-between border-t-2 border-ink pt-2 sm:pt-3"><span className="inline-flex items-center gap-2 text-[15px] sm:text-[18px] font-semibold">{t('المكافأة', 'Reward')}<Tag className="text-muted">{t('محاكاة', 'Simulated')}</Tag></span><span className="inline-flex items-baseline gap-1.5"><span className="fig text-[32px] text-blue-600 sm:text-[38px]">{formatAmount(reward.total)}</span><span className="text-[15px] sm:text-[17px]">{t('ر.س', 'SAR')}</span></span></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
