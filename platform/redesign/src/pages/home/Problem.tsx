import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, duhaDaily, formatDay, PLATFORM, type Platform } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { useCompact } from '@/ui/charts';
import { Icon, PlatformIcon, type IconName } from '@/ui/icons';
import { cx, DemoTag } from '@/ui/kit';
import { Branch, Head, phoneWide, Rail, Section, TextLink, TileLink, useSeen } from './base';

const DUHA = campaign('duha');
const byPlatform = (k: Platform) => duhaDaily.reduce((a, d) => a + d[k], 0);

export function Problem() {
  const { t, href } = useApp();
  return (
    <Section id="problem">
      {(h) => (
        <div className="shell">
          <Head id={h} badge={t('المشكلة', 'The problem')} title={t('المحتوى الجيد نادراً ما يصل أبعد من متابعيك', 'Good videos rarely travel past your own followers')} sub={t('كثيرون يتجاوزون الإعلان. أما المقطع فيصلهم كمحتوى من حسابات كثيرة، عليه وسم «إعلان» بوضوح، وتُحسب مكافآته على المشاهدات المعتمدة وحدها.', 'Many people skip ads. A clip reaches them as content from many accounts, clearly labelled as an ad, and its rewards are counted on approved views alone.')} />
          <Rail label={t('المشكلة والحل وما نلتزم به', 'The problem, the solution and our commitments')} grid="lg:grid-cols-3 lg:gap-x-12 wide:gap-x-16" item="w-[88%] sm:w-[62%] md:w-[47%]" className="mt-10 md:mt-16" items={[<Heard key="1" />, <Solution key="2" />, <Commitments key="3" />]} />
          <Team href={href('home', 'booking')} />
        </div>
      )}
    </Section>
  );
}

/** One of the three columns: open on desktop, a hairline card on the phone's rail. */
function Column({ n, label, children }: { n: string; label: string; children: ReactNode }) {
  return (
    <article className="flex h-full flex-col max-lg:rounded-card max-lg:p-5 max-lg:ring-1 max-lg:ring-line max-lg:ring-inset">
      <h3 className="mb-4 flex items-center gap-2.5 text-[15px] font-semibold"><span aria-hidden="true" className="fig grid h-6 w-8 place-items-center rounded-chip bg-ink text-[13px] text-surface">{n}</span>{label}</h3>
      {children}
    </article>
  );
}

/* ── 01 ──────────────────────────────────────────────────────────────────── */
function Heard() {
  const { t, motion } = useApp();
  const [ref, seen] = useSeen<HTMLUListElement>();
  const said = [t('«ترند خلال يوم»', '“Trending within a day”'), t('«ملايين المشاهدات بأقل سعر»', '“Millions of views, lowest price”'), t('«ادفع الآن والنتيجة لاحقاً»', '“Pay now, results later”')];
  const found: [string, string][] = [
    [t('تدفع على الظهور', 'You pay for impressions'), t('كثير من الإعلانات يُحسب بمجرد ظهوره، حتى لو تجاوزه الناس.', 'Many ads are billed the moment they appear, even when people scroll past.')],
    [t('جمهور واحد', 'One audience'), t('إعلان المؤثر الواحد يصل غالباً إلى متابعي حسابه وحدهم.', 'One influencer’s post mostly reaches that account’s own followers.')],
    [t('رقم بلا مصدر', 'A number with no source'), t('تقرير لا يذكر مصدر العدد ولا وقت قراءته.', 'A report that does not say where the count came from, or when it was read.')],
  ];
  return (
    <Column n="01" label={t('المشكلة', 'The problem')}>
      <p className="text-small text-muted">{t('ما تسمعه عادةً', 'What you usually hear')}</p>
      <ul ref={ref} className="mt-2.5 grid gap-2.5">
        {said.map((x, i) => (
          <li key={x} className="font-display text-[19px] leading-7 font-bold text-muted xl:text-[21px]">
            <s className="relative inline-block whitespace-nowrap no-underline">{x}<span aria-hidden="true" className="absolute inset-x-0 top-[54%] h-0.5 origin-(--bar-origin) rounded-full bg-blue-600" style={{ transform: seen || motion !== 'full' ? 'none' : 'scaleX(0)', transition: motion === 'full' ? `transform 620ms var(--ease-out-soft) ${250 + i * 240}ms` : 'none' }} /></s>
          </li>
        ))}
      </ul>
      <h4 className="h-item mt-8">{t('وما تكتشفه لاحقاً', 'What you find out afterwards')}</h4>
      <ul className="@container mt-4 grid flex-1 auto-rows-fr gap-2">
        {found.map(([a, b]) => <li key={a} className="grid content-center items-baseline gap-x-4 gap-y-1 rounded-card bg-blue-100 p-4 @min-[340px]:grid-cols-[minmax(0,6.6em)_minmax(0,1fr)]"><strong className="font-display text-[18px] leading-6 font-extrabold">{a}</strong><span className="text-[15px] leading-6 text-ink/80">{b}</span></li>)}
      </ul>
    </Column>
  );
}

/* ── 02 ──────────────────────────────────────────────────────────────────── */
function Solution() {
  const { t, p, href } = useApp();
  return (
    <Column n="02" label={t('الحل', 'The solution')}>
      <h4 className="h-item">{t('تظهر كمحتوى يُشاهَد، لا كمساحة إعلان', 'Seen as something to watch, not as an ad slot')}</h4>
      <p className="mt-2 text-[15px] leading-7 text-muted">{t('نأخذ فيديو لديك أصلاً، فيقصّه كليبرز معتمدون وينشرونه من حساباتهم، ويصل إلى الناس بين ما يشاهدونه.', 'We take a video you already have. Approved clippers cut it and post it from their own accounts, so it reaches people among the things they watch.')}</p>
      <div className="mt-5">
        <div className="relative aspect-[16/9.400] overflow-hidden rounded-card bg-ink">
          <img src="./media/wide.jpg" width={854} height={480} loading="lazy" alt={t('ضيف ومقدّم يتحدثان في استوديو بودكاست', 'A guest and a host talking in a podcast studio')} className="size-full object-cover" />
          <span className="absolute start-3 top-3 rounded-chip bg-surface px-2.5 py-1 text-small font-semibold text-ink">{t('محتواك', 'Your content')}</span>
        </div>
        <Branch n={2} height={36} />
        <ul className="grid grid-cols-2 gap-2">
          {(['tiktok', 'instagram'] as const).map((k) => (
            <li key={k} className="grid justify-items-center gap-1 rounded-card px-2 py-3.5 text-center ring-1 ring-line ring-inset">
              <span className="inline-flex items-center gap-1.5 text-small font-medium"><PlatformIcon name={k} size={14} />{p(PLATFORM[k])}</span>
              <span className="fig text-[25px]">{formatCount(byPlatform(k))}</span>
              <span className="text-small text-muted">{t('مشاهدة معتمدة', 'approved views')}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-center text-small text-muted">{t(`بودكاست الضحى: ${formatCount(DUHA.views)} مشاهدة معتمدة من ${DUHA.accepted} مقطعاً، والباقي على يوتيوب.`, `Duha Podcast: ${formatCount(DUHA.views)} approved views from ${DUHA.accepted} clips, the rest on YouTube.`)} <TextLink href={href('campaign')}>{t('شاهد الحملة', 'See the campaign')}</TextLink> <DemoTag className="ms-1 align-middle" /></p>
      </div>
    </Column>
  );
}

/* ── 03 ──────────────────────────────────────────────────────────────────── */
function Commitments() {
  const { t } = useApp();
  const lines = [
    t('بجانب كل عدد مصدره ووقت قراءته.', 'Every count shows its source and when it was read.'),
    t('مراجِع يقرر في كل مقطع، والمرفوض لا يُحسب عليك.', 'A reviewer decides on every clip, and rejected ones cost you nothing.'),
    t('المكافآت لا تتجاوز الميزانية التي اعتمدتها.', 'Rewards never go over the budget you approved.'),
    t('ما لم يُصرف من ميزانيتك يُسوّى لك عند الإغلاق.', 'What is left of your budget is settled back to you at the close.'),
  ];
  return (
    <Column n="03" label={t('ما نلتزم به', 'What we commit to')}>
      <h4 className="h-item">{t('مشاهدات موثّقة، بشروط مكتوبة', 'Verified views, on written terms')}</h4>
      <ul className="mt-4 grid gap-3">
        {lines.map((x) => <li key={x} className="flex gap-3 text-[15px] leading-6"><span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-chip bg-blue-600 text-surface"><Icon name="check" size={13} strokeWidth={3} /></span>{x}</li>)}
      </ul>
      <Cumulative />
      <p className="mt-4 text-[15px] leading-7 text-muted"><strong className="font-semibold text-ink">{t('ما لا نعد به:', 'What we do not promise:')}</strong> {t('أن ينتشر مقطع بعينه في موعد محدد.', 'that a given clip will take off on a given date.')}</p>
    </Column>
  );
}

/** Approved views of the podcast campaign, added up day by day. One series, one axis, the last value written at the line's end. */
function Cumulative() {
  const { t, lang, dir, motion } = useApp();
  const compact = useCompact();
  const box = useRef<HTMLDivElement>(null);
  const [[w, H], setSize] = useState([0, 0]); // the plot fills whatever the column leaves it
  useLayoutEffect(() => {
    const el = box.current!;
    const read = () => setSize([el.clientWidth, el.clientHeight]);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [seenRef, seen] = useSeen<HTMLDivElement>();
  const svg = useRef<SVGSVGElement>(null);
  const [on, setOn] = useState<number | null>(null);
  const sums = useMemo(() => { let s = 0; return duhaDaily.map((d) => (s += d.tiktok + d.instagram + d.youtube)); }, []);
  const rtl = dir === 'rtl', top = 26, bottom = 24, axis = 52, max = 1300000, n = sums.length - 1;
  const inner = Math.max(10, w - axis - 6);
  const X = (i: number) => { const x = axis + (i / n) * inner; return rtl ? w - x : x; }; // time runs in the reading direction
  const Y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const line = sums.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const drawn = seen || motion !== 'full';
  const point = (e: PointerEvent) => { const r = svg.current!.getBoundingClientRect(); const x = rtl ? r.right - e.clientX : e.clientX - r.left; setOn(Math.max(0, Math.min(n, Math.round(((x - axis) / inner) * n)))); };
  const key = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : e.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
    if (!step) return;
    e.preventDefault();
    setOn((v) => Math.max(0, Math.min(n, (v ?? (step > 0 ? -1 : n + 1)) + step)));
  };
  const day = (i: number) => formatDay(duhaDaily[i]!.day, lang);
  const total = sums[n]!;
  return (
    <div ref={seenRef} className="mt-6 flex flex-1 flex-col rounded-card bg-paper p-4">
      <p className="flex flex-wrap items-center justify-between gap-2 text-small font-semibold">{t('مشاهدات معتمدة، تراكمياً', 'Approved views, cumulative')}<DemoTag className="text-muted" /></p>
      <div ref={box} dir="ltr" className="relative mt-2 min-h-[176px] flex-1">
        {w > 0 && (
          <svg ref={svg} width={w} height={H} role="img" tabIndex={0} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setOn(null)} onKeyDown={key} onBlur={() => setOn(null)} className="absolute inset-0 touch-pan-y rounded-chip"
            aria-label={t(`المشاهدات المعتمدة لحملة بودكاست الضحى، تراكمياً: من ${formatCount(sums[0]!)} في ${day(0)} إلى ${formatCount(total)} في ${day(n)}`, `Approved views of the Duha Podcast campaign, cumulative: from ${formatCount(sums[0]!)} on ${day(0)} to ${formatCount(total)} on ${day(n)}`)}>
            {[0, 500000, 1000000].map((v) => (
              <g key={v} className="text-muted">
                <line x1={rtl ? 0 : axis} x2={rtl ? w - axis : w} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v ? 0.16 : 0.42} />
                <text x={rtl ? w : 0} y={Y(v) + 4} textAnchor="start" direction={dir} fontSize="12" fill="currentColor">{compact(v)}</text>
              </g>
            ))}
            {[0, Math.round(n / 2), n].map((i, k) => (k !== 1 || inner > 230) && <text key={i} x={X(i)} y={H - 5} textAnchor={(['start', 'middle', 'end'] as const)[k]} direction={dir} fontSize="12" fill="currentColor" className="text-muted">{day(i)}</text>)}
            <path d={`${line}L${X(n)} ${Y(0)}L${X(0)} ${Y(0)}Z`} className="fill-blue-600" style={{ opacity: drawn ? 0.1 : 0, transition: motion === 'full' ? 'opacity 600ms ease-out 700ms' : 'none' }} />
            <path d={line} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={drawn ? 0 : 1} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="stroke-blue-600" style={{ transition: motion === 'full' ? 'stroke-dashoffset 1100ms var(--ease-out-soft) 100ms' : 'none' }} />
            {on !== null && <line x1={X(on)} x2={X(on)} y1={top - 6} y2={Y(0)} className="stroke-ink" strokeOpacity=".35" />}
            <g style={{ opacity: drawn ? 1 : 0, transition: motion === 'full' ? 'opacity 300ms ease-out 900ms' : 'none' }}>
              <circle cx={X(on ?? n)} cy={Y(sums[on ?? n]!)} r="4.500" className="fill-blue-600 stroke-paper" strokeWidth="2" />
              {on === null && <text x={X(n) + (rtl ? -4 : 4)} y={Y(total) - 11} textAnchor={rtl ? 'start' : 'end'} className="fill-ink font-display font-extrabold" fontSize="17">{formatCount(total)}</text>}
            </g>
          </svg>
        )}
        {on !== null && <p aria-live="polite" dir={dir} className="pointer-events-none absolute top-0 z-10 flex -translate-x-1/2 items-baseline gap-2 rounded-chip bg-ink px-2.5 py-1 text-micro whitespace-nowrap text-surface" style={{ left: Math.max(66, Math.min(w - 66, X(on))) }}><span className="text-blue-on">{day(on)}</span><span className="fig text-[14px]">{formatCount(sums[on]!)}</span></p>}
      </div>
    </div>
  );
}

/* ── Who runs it ─────────────────────────────────────────────────────────── */
function Team({ href }: { href: string }) {
  const { t, href: to } = useApp();
  const roles: [IconName, string][] = [['megaphone', 'bg-blue-600 text-surface'], ['eye', 'bg-ink text-surface'], ['receipt', 'bg-blue-100 text-blue-700']];
  return (
    <div data-reveal className="mt-12 flex flex-col gap-5 md:mt-16 lg:flex-row lg:items-center lg:gap-7">
      <span aria-hidden="true" className="flex shrink-0">{roles.map(([icon, c], i) => <span key={icon} className={cx('grid size-16 place-items-center rounded-card ring-4 ring-surface', c, i > 0 && '-ms-3.5')} style={{ zIndex: 3 - i }}><Icon name={icon} size={26} /></span>)}</span>
      <div className="min-w-0 flex-1">
        <h3 className="h-item">{t('فريق واحد يدير حملتك', 'One team runs your campaign')}</h3>
        <p className="mt-1 max-w-[78ch] text-[15px] leading-7 text-muted">{t('مدير الحملة يكتب الموجز معك ويتابع التنفيذ، والمراجِع يقرر في كل مقطع ويعتمد مشاهداته، والمالية تسوّي ميزانيتك عند الإغلاق.', 'The campaign manager writes the brief with you and follows the work. The reviewer decides on every clip and approves its views. Finance settles your budget at the close.')} <TextLink href={to('home', 'about')}>{t('تعرّف على لقطة', 'About Laqta')}</TextLink></p>
      </div>
      <TileLink href={href} className={cx('shrink-0 sm:max-lg:self-start', phoneWide)}>{t('احجز مكالمة', 'Book a call')}</TileLink>
    </div>
  );
}
