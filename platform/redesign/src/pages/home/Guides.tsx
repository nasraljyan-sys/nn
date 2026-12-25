import type { ReactNode } from 'react';
import { useApp } from '@/app/state';
import { Icon } from '@/ui/icons';
import { cx, DemoTag, useDemoAction } from '@/ui/kit';
import { poster } from '@/video/player';
import { Head, phoneWide, Rail, Section, TileLink } from './base';

/** Four pages of the site worth reading first, each with a picture of what it explains. */
export function Guides() {
  const { t, lang, href } = useApp();
  const demo = useDemoAction();
  const shot = (k: string) => `./media/${k}-${lang}.webp`;
  const guides: { title: string; text: string; art: ReactNode }[] = [
    { title: t('كيف نعمل', 'How we work'), text: t('أربع مراحل، وفي كل منها ما عليك وما علينا وما تراه.', 'Four stages, and at each one what you do, what we do and what you see.'), art: <Board src={shot('s-campaign')} /> },
    { title: t('للمعلنين', 'For advertisers'), text: t('ما تأخذه من الحملة، وكيف نسعّرها، وما تراه في لوحتك.', 'What a campaign gives you, how we price it and what your dashboard shows.'), art: <Phones src={shot('m-overview')} clip="p01" /> },
    { title: t('للكليبرز', 'For clippers'), text: t('كيف تنضم، وقواعد القص والنشر، ومتى تصل المكافأة.', 'How to join, the rules for cutting and posting, and when a reward is paid.'), art: <Board src={shot('s-wallet')} /> },
    { title: t('الأسئلة الشائعة', 'Common questions'), text: t('إجابات قصيرة عن الحملات والمقاطع والمكافآت.', 'Short answers about campaigns, clips and rewards.'), art: <Asked /> },
  ];
  return (
    <Section id="guides">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('أدلة', 'Guides')} title={t('اقرأ قبل أن تبدأ', 'Read before you start')} sub={<span className="block text-balance">{t('أربع صفحات تجيب عمّا يُسأل عادةً قبل أول مكالمة.', 'Four pages that answer what people usually ask before a first call.')}</span>} />
          <Rail className="mt-10 lg:mt-14" grid="lg:grid-cols-4 lg:gap-5" label={t('الأدلة', 'Guides')} items={guides.map((x) => (
            <article key={x.title} data-reveal className="group relative flex h-full flex-col rounded-stage border border-line bg-surface p-3 transition-colors duration-200 hover:border-blue-300">
              {x.art}
              <div className="flex flex-1 flex-col items-start px-3 pt-5 pb-2">
                <h3 className="h-item">{x.title}</h3>
                <p className="mt-2 mb-4 text-[15px] leading-[1.75] text-muted text-pretty">{x.text}</p>
                <button type="button" onClick={() => demo(`صفحة «${x.title}» جزء من الموقع، ولم تُنقل إلى هذه المعاينة.`, `The “${x.title}” page is part of the site. It was not brought into this preview.`)} className="mt-auto inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-blue-700 after:absolute after:inset-0 after:rounded-stage">
                  {t('اقرأ الدليل', 'Read the guide')}<span className="sr-only">{t(`: ${x.title}`, `: ${x.title}`)}</span><Icon name="arrow" size={16} className="transition-[translate] duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                </button>
              </div>
            </article>
          ))} />
          <p className="mt-5 flex flex-wrap items-center justify-center gap-2 text-micro text-muted lg:mt-7"><DemoTag />{t('اللوحات في الصور من هذه المعاينة نفسها.', 'The dashboards pictured are the ones in this preview.')}</p>
          <div className="mt-7 flex justify-center lg:mt-9"><TileLink v="outline" href={href('campaign')} className={phoneWide}>{t('شاهد حملة كاملة', 'See a full campaign')}</TileLink></div>
        </div>
      )}
    </Section>
  );
}

/* ── The pictures ────────────────────────────────────────────────────────── */
function Frame({ pale = false, children }: { pale?: boolean; children: ReactNode }) {
  return (
    <div aria-hidden="true" className={cx('relative isolate aspect-[8/5] shrink-0 overflow-hidden rounded-control', pale ? 'bg-blue-100' : 'bg-blue-600')}>
      <svg viewBox="0 0 160 100" className="absolute inset-0 -z-10 size-full"><path d="M58 118 144 -2.400" strokeWidth="30" className={pale ? 'stroke-surface/70' : 'stroke-blue-700'} /></svg>
      {children}
    </div>
  );
}
/** One of our dashboards, slightly turned, running past the edge. */
function Board({ src }: { src: string }) {
  return <Frame><img src={src} alt="" width={1200} height={900} loading="lazy" decoding="async" className="absolute start-[9%] top-[17%] w-[88%] -rotate-4 rounded-control shadow-float transition-transform duration-500 ease-out-soft group-hover:-translate-y-1 group-hover:-rotate-3 rtl:rotate-4 rtl:group-hover:rotate-3" /></Frame>;
}
/** The dashboard on a phone, beside a clip on another. */
function Phones({ src, clip }: { src: string; clip: 'p01' }) {
  const body = 'absolute w-[33%] rounded-card bg-ink p-1 shadow-float transition-transform duration-500 ease-out-soft';
  return (
    <Frame pale>
      <span className={cx(body, 'start-[17%] top-[13%] -rotate-6 group-hover:-translate-y-1 rtl:rotate-6')}><img src={poster(clip)} alt="" width={540} height={960} loading="lazy" decoding="async" className="aspect-[1/2] w-full rounded-control object-cover" /></span>
      <span className={cx(body, 'end-[16%] top-[7%] rotate-4 group-hover:translate-y-1 rtl:-rotate-4')}><img src={src} alt="" width={780} height={1560} loading="lazy" decoding="async" className="aspect-[1/2] w-full rounded-control object-cover object-top" /></span>
    </Frame>
  );
}
/** Three of the questions as the page lists them. */
function Asked() {
  const { t } = useApp();
  const list = [t('كم تكلّف الحملة؟', 'What does it cost?'), t('من يراجع المقاطع؟', 'Who reviews the clips?'), t('أين يذهب المتبقي؟', 'What if some is left?')];
  return (
    <Frame pale>
      <span className="absolute start-[13%] top-[15%] grid w-[78%] rotate-3 gap-2 transition-transform duration-500 ease-out-soft group-hover:-translate-y-1 group-hover:rotate-2 rtl:-rotate-3 rtl:group-hover:-rotate-2">
        {list.map((x, i) => (
          <span key={x} className={cx('flex items-center justify-between gap-2 rounded-control px-3.5 py-2.5 font-display text-[16px] leading-6 font-bold shadow-card', i ? 'bg-surface text-ink' : 'bg-blue-600 text-surface')}>{x}<Icon name={i ? 'plus' : 'minus'} size={16} strokeWidth={2.2} className={i ? 'text-blue-600' : ''} /></span>
        ))}
      </span>
    </Frame>
  );
}
