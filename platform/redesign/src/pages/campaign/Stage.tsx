import { useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useApp } from '@/app/state';
import { clipReward, episode, formatDay, readAt, timecode, type MediaKey } from '@/data/demo';
import { Icon } from '@/ui/icons';
import { buttonClass, CampaignStatusBadge, Count, cx, DemoTag, Money, PlatformTag, SourceTag } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag, poster } from '@/video/player';
import { cutsFor, Timeline } from './Timeline';
import { daysAr, daysLeft, DUHA, Fact, FRAME_AT, secondsAr, type View } from './parts';

/** Share of a 16:9 picture's width that a full-height 9:16 frame takes. */
const FRAME_W = (9 / 16) * (9 / 16);

/**
 * The opening: the long episode, the frame a clip was cut from, the clip itself, and the
 * line of the whole episode under them. The same stage serves both views; only the facts
 * beside it change with who is looking.
 */
export function Stage({ view, selected, onSelect, action, second }: { view: View; selected: string; onSelect: (id: string) => void; action: ReactNode; second?: ReactNode }) {
  const { t, p, lang, motion } = useApp();
  const root = useRef<HTMLElement>(null);
  const [auto, setAuto] = useState(false);
  const [wide, setWide] = useState(false);
  const cuts = cutsFor(view);
  const cut = cuts.find((k) => k.clip === selected) ?? cuts[0]!;
  const x = cut.x;
  const before = useRef<MediaKey>(x.media);
  const [under, setUnder] = useState<MediaKey>(x.media);

  const choose = (id: string) => { if (id !== selected) { setUnder(before.current); setAuto(true); onSelect(id); } };

  // The chosen poster leaves its column and becomes the large clip: same picture, same 9:16 shape.
  useGSAP(() => {
    if (before.current === x.media) return;
    before.current = x.media;
    const box = root.current;
    const from = box?.querySelector(`[data-cut="${selected}"] [data-poster]`), to = box?.querySelector('[data-featured]');
    if (motion === 'calm' || !from || !to) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    gsap.killTweensOf(['[data-ghost]', '[data-live]', '[data-cut-text]']);
    gsap.fromTo('[data-ghost]', { x: a.left - b.left, y: a.top - b.top, scale: a.width / b.width, opacity: 1, transformOrigin: '0 0' }, { x: 0, y: 0, scale: 1, duration: 0.5, ease: 'power3.inOut', onComplete: () => { gsap.set('[data-ghost]', { opacity: 0 }); } });
    gsap.fromTo('[data-live]', { opacity: 0 }, { opacity: 1, duration: 0.01, delay: 0.49 });
    gsap.fromTo('[data-cut-text]', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, delay: 0.12, stagger: 0.04, ease: 'power2.out' });
  }, { scope: root, dependencies: [selected, motion] });

  // Changing who is looking swaps the facts, not the stage.
  const seen = useRef(view);
  useGSAP(() => {
    if (seen.current === view) return;
    seen.current = view;
    if (motion === 'full') gsap.from('[data-who] > *', { opacity: 0, y: 12, duration: 0.36, stagger: 0.05, ease: 'power2.out' });
  }, { scope: root, dependencies: [view, motion] });

  const frame = (FRAME_AT[x.media] ?? 0.5) - FRAME_W / 2;
  const period = <><span className="whitespace-nowrap">{t(`من ${formatDay(DUHA.startsAt, lang)}`, formatDay(DUHA.startsAt, lang))}</span> <span className="whitespace-nowrap">{t(`إلى ${formatDay(DUHA.endsAt, lang, true)}`, `to ${formatDay(DUHA.endsAt, lang, true)}`)}</span></>;

  return (
    <section ref={root} aria-label={t('الحلقة ومقاطعها', 'The episode and its clips')} className="on-dark overflow-x-clip bg-ink text-surface">
      <div className="shell grid grid-cols-[minmax(0,200px)_minmax(0,1fr)] gap-x-4 gap-y-5 py-4 md:grid-cols-[minmax(0,1fr)_212px] md:gap-6 md:py-6 desk:grid-cols-[minmax(250px,292px)_minmax(0,1fr)_258px] desk:gap-x-8 desk:gap-y-4 desk:py-5">

        {/* Who and what */}
        <header key={view} data-who className="col-span-2 flex flex-col gap-1 md:grid md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-6 desk:col-span-1 desk:row-span-2 desk:flex desk:gap-0">
          <p className="order-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-blue-on desk:order-none"><span className="font-semibold">{p(DUHA.client)}</span><CampaignStatusBadge s={DUHA.status} /><DemoTag className="text-blue-300" /></p>
          <h1 className="order-1 font-display text-[26px] leading-[1.2] font-black md:text-balance md:text-[36px] desk:order-none desk:mt-3 desk:text-[48px] desk:leading-[1.04]">{p(DUHA.name)}</h1>
          {view === 'clipper' && (
            <p className="order-3 mt-5 hidden desk:order-none desk:block"><Money v={DUHA.rate} className="text-[44px]" /><span className="block text-small text-blue-on">{t('لكل 1,000 مشاهدة معتمدة', 'per 1,000 approved views')}</span></p>
          )}
          <dl className="order-3 mt-5 hidden gap-3 desk:order-none desk:grid">
            <Fact dark label={t('المدة', 'Dates')}><span className="text-small font-medium">{period}</span> <span className="text-small whitespace-nowrap text-blue-300">{t(`(بقي ${daysAr(daysLeft)})`, `(${daysLeft} days left)`)}</span></Fact>
            <Fact dark label={t('المنصات', 'Platforms')}><span className="flex flex-wrap gap-x-4 gap-y-1 text-small font-medium">{DUHA.platforms.map((n) => <PlatformTag key={n} name={n} />)}</span></Fact>
            {view === 'advertiser' && <Fact dark label={t('المقاطع المقبولة', 'Accepted clips')}><span className="text-small font-medium"><Count v={DUHA.accepted} className="text-[17px]" /> {t('من', 'of')} <Count v={DUHA.submitted} className="text-[17px]" /> {t('سُلّمت', 'submitted')}</span></Fact>}
          </dl>
          <div className="order-4 hidden gap-2 md:col-start-2 md:row-span-2 md:row-start-1 md:flex md:flex-row-reverse md:self-center desk:order-none desk:mt-auto desk:grid desk:self-auto desk:pt-6">{action}{second}</div>
        </header>

        {/* The source episode, with the frame the chosen clip was cut from */}
        <figure className="order-4 col-span-2 min-w-0 md:order-none md:col-span-1">
          <div className="relative">
            <ClipPlayer media="wide" label={p(episode.title)} eager onPlayingChange={(on) => { setWide(on); if (on) setAuto(false); }} className="aspect-video w-full">
              <span className={cx('absolute inset-0 transition-opacity duration-300', wide && 'opacity-0')} dir="ltr" aria-hidden="true">
                <span className="absolute inset-y-0 start-0 overflow-hidden rounded-[4px]" style={{ width: `${FRAME_W * 100}%`, transform: `translateX(${(frame / FRAME_W) * 100}%)`, transition: motion === 'full' ? 'transform 480ms var(--ease-out-soft)' : 'none', boxShadow: 'inset 0 0 0 2px var(--color-surface), 0 0 0 999px var(--color-scrim)' }} />
                <span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-surface text-blue-700"><Icon name="play" size={26} /></span>
              </span>
              <span className="absolute start-3 top-3 inline-flex items-center gap-2 rounded-chip bg-ink px-2.5 py-1.5 text-micro font-semibold"><Icon name="scissors" size={15} />{t('الحلقة المصدر', 'Source episode')}<span className="fig text-blue-300">{timecode(episode.length)}</span></span>
            </ClipPlayer>
          </div>
          <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 text-micro text-blue-300 desk:sr-only"><span>{p(episode.title)}</span><span>{t('الإطار الأبيض هو ما قُصّ', 'The white frame is what was cut')}</span></figcaption>
        </figure>

        {/* The clip itself */}
        <div className="order-1 min-w-0 md:order-none md:row-span-2">
          <div className="relative aspect-[9/16]" data-featured>
            <img src={poster(under)} alt="" className="absolute inset-0 size-full rounded-card object-cover" />
            <div data-live key={x.id} className="absolute inset-0"><ClipPlayer media={x.media} label={p(x.title)} active={auto} eager className="size-full"><PlaceholderTag className="absolute start-2.5 top-4" /></ClipPlayer></div>
            <img data-ghost src={poster(x.media)} alt="" className="pointer-events-none absolute inset-0 z-40 size-full rounded-card object-cover opacity-0 shadow-clip" />
          </div>
        </div>

        {/* What the chosen clip did */}
        <div id="cut-facts" role="tabpanel" aria-labelledby={`cut-${x.id}`} className="order-2 flex min-w-0 flex-col gap-4 md:order-none md:flex-row md:items-start md:justify-between md:gap-x-6 desk:gap-x-8">
          <div className="min-w-0 md:max-w-[340px] md:flex-1" data-cut-text>
            <p className="text-micro text-blue-300">{view === 'clipper' ? t('مقطعك المختار', 'Your selected clip') : t('المقطع المختار', 'Selected clip')}</p>
            <h2 className="d-3 mt-0.5">{p(x.title)}</h2>
            <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-small text-blue-on"><span dir="ltr">{x.handle}</span><PlatformTag name={x.platform} /><span className={cx('hidden', view === 'advertiser' && 'md:inline')}>{t(secondsAr(cut.to - cut.from), `${cut.to - cut.from} seconds`)}</span></p>
          </div>
          <dl className="grid gap-4 md:flex md:shrink-0 md:gap-6 desk:gap-8">
            <Fact dark cutText label={t('مشاهدات معتمدة', 'Approved views')} note={<SourceTag source={x.source} at={readAt(x)} className="!text-blue-300" />}><Count v={x.views} className="text-[30px] md:text-[26px] desk:text-[34px]" /></Fact>
            {view === 'advertiser'
              ? <Fact dark cutText label={t('صُرف عليه', 'Spent on it')} note={t('محاكاة', 'Simulated')}><Money v={clipReward(x).total} className="text-[22px] md:text-[26px] desk:text-[34px]" /></Fact>
              : <Fact dark cutText label={t('طول المقطع', 'Clip length')} note={<>{t('يبدأ عند', 'Starts at')} <span className="fig">{timecode(cut.from)}</span></>}><Count v={cut.to - cut.from} className="text-[22px] md:text-[26px] desk:text-[34px]" /> <span className="text-micro">{t('ثانية', 'seconds')}</span></Fact>}
          </dl>
        </div>

        <div className="order-3 col-span-2 min-w-0 md:order-none md:mt-1 desk:col-span-3"><Timeline view={view} selected={x.id} onSelect={choose} /></div>
      </div>
    </section>
  );
}
export const stageAction = (extra = '') => buttonClass('primary', 'lg', cx('w-full', extra));
