import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { Icon } from '@/ui/icons';
import { cx, Dialog } from '@/ui/kit';
import { poster, SoundButton, useClipVideo } from '@/video/player';
import { phoneWide, TileLink } from './base';
import { gsap, useGSAP } from './motion';
import { Story } from './Story';

/** One word carried by a drawn stroke. */
function Stroke({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 top-[96%] h-[0.13em] w-full overflow-visible"><path data-stroke d="M3 10.500C52 4 128 2.500 197 6.500" pathLength={1} fill="none" className="stroke-blue-600" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
    </span>
  );
}

export function Hero() {
  const { t, lang, motion, href } = useApp();
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useGSAP(() => {
    if (motion !== 'full' || !root) return;
    gsap.timeline({ defaults: { ease: 'power3.out', duration: 0.7 } })
      .from('[data-in]', { y: 22, stagger: 0.06, clearProps: 'transform' }, 0) // text stays readable from the first frame
      .fromTo('[data-stroke]', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 0.35);
  }, { scope: { current: root }, dependencies: [root, motion, lang], revertOnUpdate: true });
  const facts = [t('سعر الألف مكتوب قبل البدء', 'The rate is written before you start'), t('المقطع المرفوض لا يُحسب عليك', 'Rejected clips cost you nothing'), t('المتبقي من ميزانيتك لك', 'What is left of your budget stays yours')];
  return (
    <section ref={setRoot} aria-labelledby="hero-title" className="bg-surface pt-[104px] pb-10 md:pt-[124px] md:pb-12">
      <div className="shell grid justify-items-center text-center">
        <p data-in className="flex items-center gap-3 text-[14px] md:text-[15px]">
          <span aria-hidden="true" className="flex">{(['p01', 'coffee', 'football'] as const).map((k, i) => <img key={k} src={poster(k)} alt="" width={36} height={36} className={cx('size-9 rounded-full object-cover ring-3 ring-surface', i > 0 && '-ms-2.5')} style={{ objectPosition: '50% 28%' }} />)}</span>
          <span className="text-muted">{t('تدفع على ', 'You pay for ')}<strong className="font-semibold text-ink">{t('المشاهدة الموثّقة', 'verified views')}</strong>{t('، لا على الوعد.', ', not for promises.')}</span>
        </p>
        <h1 id="hero-title" data-in className="h-hero mt-5 max-w-[15em]">{t('نحوّل محتواك الطويل', 'We turn long content')} <br className="max-sm:hidden" />{t('إلى مشاهدات ', 'into ')}<Stroke>{t('موثّقة', 'verified')}</Stroke>{t('', ' views')}</h1>
        <p data-in className="mt-6 max-w-[56ch] text-[16px] leading-[1.8] text-muted text-pretty md:text-[18px]">{t('لقطة وكالة سعودية تقصّ حلقاتك وبثوثك إلى مقاطع قصيرة، وينشرها كليبرز معتمدون على تيك توك وريلز وشورتس. ندير الحملة من أولها إلى آخرها، ونحاسبك على المشاهدات التي اعتمدناها فقط.', 'Laqta is a Saudi agency that cuts your episodes and streams into short clips, posted by approved clippers on TikTok, Reels and Shorts. We run the campaign from start to finish, and you pay only for the views we approve.')}</p>
        <div data-in className="mt-7 flex flex-wrap justify-center gap-3 max-sm:w-full max-sm:flex-col">
          <TileLink href={href('advertiser', 'new')} className={phoneWide}>{t('ابدأ حملتك', 'Start a campaign')}</TileLink>
          <TileLink v="outline" href={href('campaign')} className={phoneWide}>{t('شاهد حملة كاملة', 'See a full campaign')}</TileLink>
        </div>
        <ul data-in className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-small text-muted">{facts.map((x) => <li key={x} className="inline-flex items-center gap-1.5"><Icon name="check" size={16} strokeWidth={2.4} className="text-blue-600" />{x}</li>)}</ul>
      </div>
    </section>
  );
}

/* ── The band under the hero ─────────────────────────────────────────────── */
/** The cuts lean at the angle of our mark: ten across for every fourteen up. */
const lean = (h: string) => `calc(${h} * 0.714)`;

export function Reel() {
  const { t, dir, href } = useApp();
  const [phone, setPhone] = useState(() => matchMedia('(max-width: 47.99rem)').matches);
  useEffect(() => { const m = matchMedia('(max-width: 47.99rem)'); const on = () => setPhone(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  const [view, setView] = useState<'reel' | 'wide'>('reel');
  const [how, setHow] = useState(false);
  const media = view === 'wide' ? 'wide' : phone ? 'reel-phone' : 'reel';
  const v = useClipVideo({ media, active: true, share: 0.12 });
  const rtl = dir === 'rtl';
  const cut = lean('var(--strip)');
  const top = rtl ? `polygon(0 0, 100% 0, 100% 100%, ${cut} 100%)` : `polygon(0 0, 100% 0, calc(100% - ${cut}) 100%, 0 100%)`;
  const bottom = rtl ? `polygon(0 0, calc(100% - ${cut}) 0, 100% 100%, 0 100%)` : `polygon(${cut} 0, 100% 0, 100% 100%, 0 100%)`;
  const kinds = [t('بودكاست', 'Podcasts'), t('بثوث مباشرة', 'Live streams'), t('مقابلات', 'Interviews'), t('مباريات', 'Matches'), t('وصفات', 'Recipes'), t('رحلات', 'Trips'), t('مراجعات أجهزة', 'Device reviews')];
  const who = [[t('بودكاست', 'Podcasts'), 'audience'], [t('علامات تجارية', 'Brands'), 'audience'], [t('مشاهير', 'Public figures'), 'audience'], [t('رياضة', 'Sports'), 'audience']] as const;
  const round = 'grid size-12 place-items-center rounded-full bg-ink/60 text-surface transition-colors hover:bg-ink/85';
  return (
    <section id="reel" aria-label={t('عرض المقاطع', 'Showreel')} className="on-dark relative isolate h-[560px] overflow-hidden bg-ink text-surface [--strip:76px] md:h-[clamp(520px,46vw,680px)] md:[--strip:104px]">
      <img src={poster(media)} alt="" className="absolute inset-0 size-full object-cover" />
      <video key={media} {...v.props} aria-label={t('مقاطع قصيرة تخرج من حلقة واحدة، بلا كلام', 'Short clips coming out of one episode, without words')} className="absolute inset-0 size-full object-cover" />

      {/* What we cut. Real client or press logos can stand here once there are any. */}
      <div className="absolute start-0 top-0 h-(--strip) w-[82%] bg-surface text-ink md:w-[58%]" style={{ clipPath: top, WebkitClipPath: top } as CSSProperties}>
        <div className="grid h-full content-center gap-1.5 ps-4 md:gap-2 md:ps-[clamp(20px,3.4vw,40px)]" style={{ paddingInlineEnd: cut }}>
          <p className="text-micro font-semibold text-muted">{t('نقصّ لك من', 'We clip from')}</p>
          <div className="overflow-hidden [mask-image:linear-gradient(to_left,transparent,#000_12%,#000_88%,transparent)]">
            <div className="drift flex w-max" style={{ '--drift': rtl ? '50%' : '-50%', '--drift-time': '34s' } as CSSProperties}>
              {[0, 1].map((k) => <ul key={k} aria-hidden={k === 1 || undefined} className="flex shrink-0 items-center">{kinds.map((x) => <li key={x} className="flex items-center font-display text-[18px] leading-none font-bold whitespace-nowrap md:text-[23px]">{x}<span aria-hidden="true" className="mx-4 text-blue-600 md:mx-5">/</span></li>)}</ul>)}
            </div>
          </div>
        </div>
      </div>

      <div role="group" aria-label={t('ماذا يعرض الفيديو', 'What the video shows')} className="absolute end-4 top-[calc(var(--strip)+14px)] flex rounded-[13px] bg-ink/70 p-1 md:end-[clamp(20px,3.4vw,40px)] md:top-7">
        {([['reel', t('المقاطع', 'The clips')], ['wide', t('الحلقة الأصلية', 'The original episode')]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={cx('min-h-9 rounded-[9px] px-3.5 text-small font-semibold transition-colors', view === k ? 'bg-surface text-ink' : 'text-blue-on hover:text-surface')}>{label}</button>)}
      </div>

      <div className="absolute start-4 bottom-[calc(var(--strip)+14px)] flex gap-2 md:start-[clamp(20px,3.4vw,40px)] md:bottom-7">
        <button type="button" onClick={v.toggle} aria-label={v.playing ? t('أوقف العرض', 'Pause the video') : t('شغّل العرض', 'Play the video')} className={round}><Icon name={v.playing ? 'pause' : 'play'} size={20} /></button>
        {view === 'wide' && <SoundButton className="size-12! bg-ink/60!" />}
      </div>

      <button type="button" aria-haspopup="dialog" onClick={() => setHow(true)} className="group absolute end-4 bottom-[calc(var(--strip)+14px)] grid w-[196px] overflow-hidden rounded-card bg-ink text-start shadow-float ring-1 ring-surface/20 md:end-[clamp(20px,3.4vw,40px)] md:bottom-[calc(var(--strip)+24px)] md:w-[260px]">
        <span className="relative block h-[72px] overflow-hidden md:h-[104px]"><img src={poster('wide')} alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" /></span>
        <span className="absolute start-1/2 top-[72px] grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-blue-600 transition-transform duration-200 group-hover:scale-110 md:top-[104px] md:size-12 rtl:translate-x-1/2"><Icon name="play" size={20} /></span>
        <span className="grid gap-0.5 px-4 pt-7 pb-3"><span className="text-[15px] leading-6 font-semibold">{t('كيف تعمل لقطة؟', 'How does Laqta work?')}</span><span className="text-micro text-blue-300">{t('ست خطوات، أقل من دقيقة', 'Six steps, under a minute')}</span></span>
      </button>

      <nav aria-label={t('لمن ندير الحملات', 'Who we run campaigns for')} className="absolute end-0 bottom-0 h-(--strip) w-full bg-surface text-ink md:w-[74%]" style={{ clipPath: bottom, WebkitClipPath: bottom } as CSSProperties}>
        <ul className="no-scrollbar flex h-full items-center gap-x-1 overflow-x-auto md:justify-center" style={{ paddingInlineStart: `calc(${cut} + 14px)`, paddingInlineEnd: 16 }}>
          <li className="pe-3 text-micro font-semibold whitespace-nowrap text-blue-700 md:pe-5 md:text-small">{t('حملات لـ', 'Campaigns for')}</li>
          {who.map(([label, sub], i) => <li key={label} className={cx('flex items-center', i > 0 && 'border-s border-line')}><a href={href('home', sub)} className="inline-flex min-h-11 items-center gap-1.5 px-3 font-display text-[18px] font-bold whitespace-nowrap transition-colors hover:text-blue-700 md:px-5 md:text-[21px]">{label}<Icon name="arrow" size={14} className="-rotate-45 text-muted rtl:rotate-45" /></a></li>)}
        </ul>
      </nav>
      <Dialog open={how} onClose={() => setHow(false)} title={t('كيف تعمل لقطة؟', 'How does Laqta work?')} wide><div className="-m-5"><Story /></div></Dialog>
    </section>
  );
}
