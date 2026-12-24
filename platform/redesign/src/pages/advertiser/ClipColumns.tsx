import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useApp } from '@/app/state';
import { clipReward, formatDay, readAt, readings, type Clip, type MediaKey } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { Spark, useWidth } from '@/ui/charts';
import { Icon } from '@/ui/icons';
import { Count, cx, Money, PlatformTag, SourceTag } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag, poster } from '@/video/player';
import { useViewer } from '@/video/viewer';
import { MoreLink, OpinionMark } from './parts';
import { useStore } from './store';

gsap.registerPlugin(useGSAP);

/** Which part of a still survives the crop. Faces sit high; a caption is kept whole or left out whole. */
const FOCUS: Partial<Record<MediaKey, string>> = { p04: '50% 55%', p05: '50% 6%', p06: '50% 64%', p12: '50% 74%' };

/**
 * «أعمدة المقاطع»: the clips themselves are the chart. Every poster stands on one baseline and is
 * cropped to a height proportional to its approved views. The figure above it is the exact value.
 */
export function ClipColumns({ clips, rest, scope }: { clips: Clip[]; rest: { views: number; count?: number }; scope: string }) {
  const { t, p, lang, motion, href } = useApp();
  const { open } = useViewer();
  const { opinions } = useStore();
  const [box, w] = useWidth<HTMLDivElement>();
  const root = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<string | null>(null);
  const phone = w < 620;
  const tall = phone ? 208 : 268;
  const shown = clips.slice(0, phone ? 8 : Math.max(4, Math.min(8, Math.floor(w / 128) - 1)));
  const more = rest.views + clips.slice(shown.length).reduce((s, x) => s + x.views, 0);
  const moreCount = rest.count === undefined ? undefined : rest.count + clips.length - shown.length;
  const top = shown[0]?.views ?? 1;
  const list = clips.map((x) => x.id);
  /** Few columns leave room beside them, so the details stand there instead of under the chart. */
  const side = w > 860 && shown.length <= 5;
  const x = shown.find((c) => c.id === at) ?? shown[0];

  useGSAP(() => {
    if (motion === 'calm' || !w) return;
    gsap.from('[data-rise]', { yPercent: 101, duration: 0.6, ease: 'power3.out', stagger: 0.035, clearProps: 'transform' });
    gsap.from('[data-fig]', { opacity: 0, duration: 0.3, delay: 0.25, stagger: 0.035, clearProps: 'opacity' });
  }, { scope: root, dependencies: [scope, motion, w > 0], revertOnUpdate: true });

  return (
    <div ref={box}>
      <div ref={root}>
        <div className="no-scrollbar -mx-4 overflow-x-auto px-2.5 md:mx-0 md:overflow-visible md:px-0">
          <ol className="flex min-w-max md:min-w-0" onPointerLeave={() => setAt(null)}>
            {w > 0 && shown.map((c, i) => {
              const h = Math.max(34, Math.round((c.views / top) * tall));
              return (
                <li key={c.id} className={cx('flex w-[92px] shrink-0 flex-col md:w-auto md:max-w-[152px] md:min-w-0 md:flex-1 md:shrink [&_[data-dim]]:transition-opacity [&_[data-dim]]:duration-150', at && at !== c.id && '[&_[data-dim]]:opacity-45')}>
                  <button type="button" onClick={() => open(c.id, list, 'advertiser')} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setAt(c.id); }} onFocus={() => setAt(c.id)} onBlur={() => setAt(null)}
                    className="relative flex flex-1 flex-col text-start -outline-offset-2"><span className="sr-only">{t('شاهد: ', 'Watch: ')}</span>
                    <span className="flex w-full flex-col justify-end border-b-2 border-ink px-1.5 md:px-[7px]" style={{ height: tall + 34 }}>
                      <span data-dim className={cx('mb-1.5 text-center leading-none', i === 0 ? 'text-[22px] text-blue-700' : 'text-[17px]')}><span data-fig className="fig inline-block">{formatCount(c.views)}</span><span className="sr-only">{t(' مشاهدة معتمدة، ', ' approved views, ')}</span></span>
                      <span data-dim className="relative block overflow-hidden rounded-t-[10px]" style={{ height: h }}>
                        <span data-rise className="absolute inset-0 overflow-hidden rounded-t-[10px] bg-ink"><img src={poster(c.media)} alt="" decoding="async" className="size-full object-cover" style={{ objectPosition: FOCUS[c.media] ?? '50% 24%' }} />
                          <Icon name="play" size={15} className="absolute start-1.5 top-1.5 text-surface drop-shadow-[0_0_3px_var(--color-ink)]" />
                        </span>
                      </span>
                    </span>
                    <span data-dim className="px-1.5 pt-2 md:px-[7px]"><span className="line-clamp-2 text-[12.5px] leading-snug font-semibold">{p(c.title)}</span><PlatformTag name={c.platform} className="mt-1 text-[11.5px] text-muted" /></span>
                  </button>
                </li>
              );
            })}
            {more > 0 && (
              <li className="flex w-[130px] shrink-0 flex-col md:w-auto md:min-w-[120px] md:flex-1">
                <span className="flex flex-col justify-end border-b-2 border-ink ps-3 pb-3" style={{ height: tall + 34 }}>
                  <Count v={more} className="self-start text-[17px] text-muted" />
                  <span className="mt-0.5 text-[12.5px] leading-snug text-muted">{moreCount ? <>{t('من ', 'from ')}<span className="fig">{moreCount}</span>{t(' مقطعاً آخر', ' more clips')}</> : t('من بقية المقاطع', 'from the other clips')}</span>
                </span>
                <MoreLink href={href('advertiser', 'clips')} className="ps-3 pt-1">{t('كل المقاطع', 'All clips')}</MoreLink>
              </li>
            )}
            {x && side && (
              <li className="flex flex-[1.6] flex-col">
                <div className="flex flex-col justify-end border-b-2 border-ink ps-6 pb-4" style={{ height: tall + 34 }}>
                  <div className="ms-auto grid w-full max-w-[270px] gap-3.5">
                    <div aria-hidden="true"><p className="mb-1 text-micro text-muted">{t('نمو مشاهداته المعتمدة', 'How its approved views grew')}</p><Spark values={readings(x)} width={132} height={40} /></div>
                    <div><p className="font-semibold">{p(x.title)}</p><p dir="ltr" className="text-small text-muted rtl:text-right">{x.handle}</p></div>
                    <dl className="grid gap-1 text-small"><Read label={t('نُشر', 'Posted')}>{formatDay(x.postedAt, lang)}</Read><Read label={t('صُرف عليه', 'Spent on it')}><Money v={clipReward(x).total} className="text-[16px]" sim /></Read></dl>
                    <div className="flex flex-wrap gap-x-4 gap-y-1"><SourceTag source={x.source} at={readAt(x)} />{opinions[x.id] && <OpinionMark v={opinions[x.id]!.v} />}</div>
                  </div>
                </div>
              </li>
            )}
          </ol>
        </div>
        {x && !side && (
          <div className="mt-4 hidden min-h-13 flex-wrap items-center gap-x-7 gap-y-1.5 border-t border-line-soft pt-3 text-small md:flex">
            <p className="min-w-0 truncate font-semibold max-xl:basis-full xl:flex-1">{p(x.title)} <span dir="ltr" className="ms-1.5 font-normal text-muted">{x.handle}</span></p>
            <dl className="flex items-baseline gap-x-7"><Read label={t('نُشر', 'Posted')}>{formatDay(x.postedAt, lang)}</Read><Read label={t('صُرف عليه', 'Spent on it')}><Money v={clipReward(x).total} className="text-[16px]" sim /></Read></dl>
            {opinions[x.id] && <OpinionMark v={opinions[x.id]!.v} />}
            <SourceTag source={x.source} at={readAt(x)} />
          </div>
        )}
      </div>
    </div>
  );
}
function Read({ label, children }: { label: string; children: React.ReactNode }) { return <div className="flex items-baseline gap-1.5"><dt className="text-micro text-muted">{label}</dt><dd className="font-medium">{children}</dd></div>; }

/** With one or two accepted clips a chart says nothing. The best clip is shown whole, with its figures. */
export function BestClip({ x, rest }: { x: Clip; rest: { views: number; count?: number } }) {
  const { t, p, lang, href } = useApp();
  const { opinions } = useStore();
  const { open } = useViewer();
  return (
    <div className="grid gap-5 sm:grid-cols-[190px_1fr] md:gap-8">
      <ClipPlayer media={x.media} label={p(x.title)} className="aspect-[9/16] w-full max-w-[200px]"><PlaceholderTag className="absolute start-2.5 top-3" /></ClipPlayer>
      <div className="grid content-center gap-5">
        <div><p className="text-micro font-semibold text-blue-700">{t('الأعلى مشاهدة', 'Most watched')}</p><p className="d-2 mt-1">{p(x.title)}</p><p className="mt-1 flex flex-wrap items-center gap-x-3 text-small text-muted"><PlatformTag name={x.platform} /><span dir="ltr">{x.handle}</span><span>{formatDay(x.postedAt, lang)}</span></p></div>
        <dl className="flex flex-wrap items-end gap-x-10 gap-y-3">
          <div><dt className="text-micro text-muted">{t('مشاهدات معتمدة', 'Approved views')}</dt><dd><Count v={x.views} className="text-[36px]" /></dd></div>
          <div><dt className="text-micro text-muted">{t('صُرف عليه', 'Spent on it')}</dt><dd><Money v={clipReward(x).total} className="text-[22px]" sim /></dd></div>
        </dl>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1"><SourceTag source={x.source} at={readAt(x)} />{opinions[x.id] && <OpinionMark v={opinions[x.id]!.v} />}<button type="button" onClick={() => open(x.id, [x.id], 'advertiser')} className="min-h-9 text-small font-semibold text-blue-700 hover:underline">{t('تفاصيل المقطع', 'Clip details')}</button></div>
        {rest.views > 0 && <p className="border-t border-line-soft pt-3 text-small text-muted"><Count v={rest.views} className="text-ink" /> {t('مشاهدة أخرى من بقية المقاطع المقبولة.', 'more views from the other accepted clips.')} <MoreLink href={href('advertiser', 'clips')}>{t('كل المقاطع', 'All clips')}</MoreLink></p>}
      </div>
    </div>
  );
}
