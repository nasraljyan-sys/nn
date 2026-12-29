import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { Icon, type IconName } from '@/ui/icons';
import { cx, DemoTag } from '@/ui/kit';
import { card, Head, Section, TextLink } from './base';

/* aria-disabled, not disabled: the button keeps its focus at either end of the row. */
const step = 'grid size-11 place-items-center rounded-control bg-surface text-ink ring-1 ring-line transition-colors hover:bg-blue-100 hover:text-blue-700 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-surface aria-disabled:hover:text-ink';

export function Dashboards() {
  const { t, lang, dir, motion, href } = useApp();
  const rail = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const slides: { img: string; who: string; icon: IconName; title: string; a: string; b: string; to: string }[] = [
    {
      img: 'overview', who: t('لوحة المعلن', 'Advertiser dashboard'), icon: 'building', to: href('advertiser'),
      title: t('الميزانية أمامك كل يوم', 'Your budget, in view every day'),
      a: t('ما صُرف، وما حُجز لمقاطع قيد المراجعة، وما بقي، في شريط واحد أعلى الصفحة.', 'What is spent, what is held for clips under review and what is left, in one bar at the top of the page.'),
      b: t('وتحته المشاهدات المعتمدة على كل منصة، وأعلى مقاطعك، ووقت آخر قراءة.', 'Under it, approved views on each platform, your top clips and the time of the last reading.'),
    },
    {
      img: 'campaign', who: t('صفحة الحملة', 'Campaign page'), icon: 'megaphone', to: href('campaign'),
      title: t('الحلقة، وكل ما خرج منها', 'The episode, and everything cut from it'),
      a: t('ترى موضع كل مقطع في الحلقة الأصلية، ومشاهداته المعتمدة، وما صُرف عليه.', 'See where each clip sits in the original episode, its approved views and what was spent on it.'),
      b: t('وتفتحها كما يراها المعلن أو كما يراها الكليبر، ولكل منهما ما يخصه فقط.', 'Open it as the advertiser sees it or as the clipper does. Each gets only what concerns them.'),
    },
    {
      img: 'review', who: t('لوحة فريق لقطة', 'Laqta team dashboard'), icon: 'shield', to: href('admin', 'review'),
      title: t('شروطك أمام المراجِع', 'Your terms, in front of the reviewer'),
      a: t('يشاهد المراجِع المقطع وبجانبه شروط حملتك، فيؤشر عليها واحداً واحداً ثم يقرر.', 'The reviewer watches the clip beside your campaign’s terms, ticks them one by one, then decides.'),
      b: t('قبول، أو طلب تعديل، أو رفض. والأخيران لا يُرسلان بلا سبب مكتوب.', 'Accept, ask for an edit, or reject. The last two cannot be sent without a written reason.'),
    },
    {
      img: 'reports', who: t('لوحة المعلن', 'Advertiser dashboard'), icon: 'building', to: href('advertiser', 'reports'),
      title: t('تقرير تعيد حسابه بنفسك', 'A report you can work out yourself'),
      a: t('تكلفة الألف الفعلية هي ما صُرف مقسوماً على المشاهدات المعتمدة، وبجانبها السعر المتفق عليه.', 'The actual cost per thousand is what was spent divided by approved views, with the agreed rate beside it.'),
      b: t('والمشاهدات يوماً بيوم لكل منصة، رسماً أو جدولاً، مع نسخة للطباعة.', 'Views day by day for each platform, as a chart or a table, with a copy to print.'),
    },
    {
      img: 'wallet', who: t('لوحة الكليبر', 'Clipper dashboard'), icon: 'scissors', to: href('clipper', 'wallet'),
      title: t('والكليبر يعرف كيف حُسبت مكافأته', 'The clipper sees how the reward was worked out'),
      a: t('كل سطر في محفظته يبيّن المشاهدات والسعر والناتج، ومتى تصير المكافأة متاحة للسحب.', 'Each line in the wallet shows the views, the rate and the result, and when the reward can be withdrawn.'),
      b: t('ولا يرى ميزانية حملتك بالريال، بل النسبة المتبقية منها فقط.', 'Your budget in riyals stays private. Clippers only see the percentage that is left.'),
    },
  ];
  const n = slides.length;
  const to = useCallback((i: number, smooth = true) => { const el = rail.current; if (el) el.scrollTo({ left: Math.max(0, Math.min(n - 1, i)) * el.clientWidth * (dir === 'rtl' ? -1 : 1), behavior: smooth && motion === 'full' ? 'smooth' : 'auto' }); }, [dir, motion, n]);
  const now = useRef(0);
  useEffect(() => { // the same slide stays in place when the screen turns, resizes or changes language
    const ro = new ResizeObserver(() => to(now.current, false));
    if (rail.current) ro.observe(rail.current);
    return () => ro.disconnect();
  }, [to]);
  const onScroll = () => { const el = rail.current; if (el) { now.current = Math.round(Math.abs(el.scrollLeft) / el.clientWidth); setAt(now.current); } };
  const roles: IconName[] = ['building', 'shield', 'scissors'];
  const facts = [
    { k: t('قراءة كل عدد', 'Every count'), v: t('بمصدرها ووقتها', 'Source and time beside it') },
    { k: t('كل رفض أو طلب تعديل', 'Each rejection or edit'), v: t('بسبب مكتوب', 'Written reason') },
    { k: t('كل حركة مال', 'Each money movement'), v: t('بقيد مقابل', 'Matching entry') },
  ];
  return (
    <Section id="dashboards">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('الدليل', 'Proof')} title={t('اللوحات التي تقف خلف كل رقم', 'The dashboards behind every number')} sub={t('هذه الشاشات نفسها التي يعمل عليها المعلن والكليبر وفريقنا، ببيانات تجريبية. افتح أي واحدة منها وجرّبها.', 'The same screens the advertiser, the clipper and our team work in, with demo data. Open any of them and try it.')} />
          <div className="mt-10 grid gap-8 md:mt-14 lg:grid-cols-[minmax(0,390fr)_minmax(0,840fr)] lg:gap-14">
            <div data-reveal className="flex flex-col justify-between gap-7 lg:pb-[68px]">
              <div className="grid gap-4 max-lg:justify-items-center max-lg:text-center">
                <span aria-hidden="true" className="flex">{roles.map((k, i) => <span key={k} className={cx('grid size-13 place-items-center rounded-card ring-4 ring-surface', i > 0 && '-ms-2.5', ['bg-blue-600 text-surface', 'bg-ink text-surface', 'bg-blue-100 text-blue-700'][i])}><Icon name={k} size={23} /></span>)}</span>
                <div className="grid gap-1.5"><h3 className="h-item">{t('ثلاث لوحات، ورقم واحد فيها كلها', 'Three dashboards, one figure in all of them')}</h3><p className="max-w-[44ch] text-[15px] leading-[1.75] text-muted text-pretty">{t('العدد الذي يعتمده المراجِع هو نفسه الذي يظهر للمعلن، وهو نفسه الذي تُحسب عليه مكافأة الكليبر.', 'The count a reviewer approves is the one the advertiser sees, and the one the clipper’s reward is worked out on.')}</p></div>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-center">
                {facts.map((x, i) => <div key={i} className={cx(card, 'grid content-center gap-1 px-3 py-4', i === 0 && 'col-span-2')}><dt className="text-[13px] leading-snug text-muted">{x.k}</dt><dd className="font-display text-[19px] leading-tight font-bold">{x.v}</dd></div>)}
              </dl>
            </div>
            <div data-reveal role="group" aria-roledescription={t('شرائح', 'carousel')} aria-label={t('شاشات من اللوحات', 'Screens from the dashboards')} className="min-w-0"
              onKeyDown={(e) => { const d = e.key === 'ArrowLeft' ? (dir === 'rtl' ? 1 : -1) : e.key === 'ArrowRight' ? (dir === 'rtl' ? -1 : 1) : 0; if (d) { e.preventDefault(); to(at + d); } }}>
              <div className="overflow-hidden rounded-stage bg-surface ring-1 ring-line">
                <ul ref={rail} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
                  {slides.map((s, i) => (
                    <li key={s.img} inert={i !== at} aria-label={`${i + 1} / ${n}`} className="grid w-full shrink-0 snap-start snap-always content-start p-1.5 md:grid-cols-[minmax(0,1.38fr)_minmax(0,1fr)]">
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[15px] bg-paper ring-1 ring-line-soft md:aspect-auto md:min-h-[364px]">
                        <img src={`./media/s-${s.img}-${lang}.webp`} alt={t(`لقطة من ${s.who}: ${s.title}`, `Screenshot of the ${s.who.toLowerCase()}: ${s.title}`)} width={1200} height={900} loading="lazy" className="absolute inset-0 size-full object-cover" style={{ objectPosition: dir === 'rtl' ? '100% 0' : '0 0' }} />
                      </div>
                      <div className="flex min-w-0 flex-col items-start gap-3 px-3.5 pt-5 pb-5 md:px-6 md:py-6">
                        <span className="inline-flex items-center gap-2 text-small font-medium text-blue-700"><Icon name={s.icon} size={17} />{s.who}</span>
                        <h3 className="h-item">{s.title}</h3>
                        <p className="text-[15px] leading-[1.8] text-muted text-pretty md:text-[16px]">{s.a}</p>
                        <p className="text-[15px] leading-[1.8] text-muted text-pretty md:text-[16px]">{s.b}</p>
                        <p className="mt-auto w-full border-t border-line pt-3.5"><TextLink href={s.to} className="inline-flex min-h-8 items-center gap-1.5">{t('افتح اللوحة', 'Open the dashboard')}<Icon name="arrow" size={16} /></TextLink></p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <DemoTag className="text-muted" />
                <button type="button" aria-label={t('الشاشة السابقة', 'Previous screen')} aria-disabled={at === 0} onClick={() => to(at - 1)} className={cx(step, 'ms-auto')}><Icon name="chevron" size={20} className="rotate-180" /></button>
                <button type="button" aria-label={t('الشاشة التالية', 'Next screen')} aria-disabled={at === n - 1} onClick={() => to(at + 1)} className={step}><Icon name="chevron" size={20} /></button>
                <p aria-live="polite" className="ms-2 min-w-9 text-end" dir="ltr"><span className="sr-only">{t(`الشاشة ${at + 1} من ${n}`, `Screen ${at + 1} of ${n}`)}</span><span aria-hidden="true" className="fig text-[24px]">{at + 1}</span><span aria-hidden="true" className="fig text-[16px] font-normal text-muted">/{n}</span></p>
              </div>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
