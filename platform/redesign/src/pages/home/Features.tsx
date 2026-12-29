import { useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, duhaDaily, formatDay, formatStamp, LAST_READ, PLATFORM, type Platform } from '@/data/demo';
import { actualCpm, formatAmount, formatCount, viewsCovered } from '@/data/rules';
import { Legend, SERIES, TimeColumns } from '@/ui/charts';
import { Mark, PlatformIcon } from '@/ui/icons';
import { BudgetBar, cx, DemoTag, Money } from '@/ui/kit';
import { poster } from '@/video/player';
import { Branch, card, Head, phoneWide, Rail, Section, TextLink, TileLink, useSeen } from './base';
import { Ring } from './FeaturesRing';

const DUHA = campaign('duha');
const COVERED = viewsCovered(DUHA.budget, DUHA.rate);
const PLATFORMS: Platform[] = ['tiktok', 'instagram', 'youtube'];
const BY_PLATFORM = PLATFORMS.map((k) => duhaDaily.reduce((sum, d) => sum + d[k], 0));
const TOTAL = BY_PLATFORM.reduce((a, b) => a + b, 0);
/** Clips that arrived and clips that were accepted in each week of the campaign. They add up to its 51 and 38. */
const WEEKS = [
  { from: '2026-11-22', sent: 8, ok: 6 }, { from: '2026-11-29', sent: 12, ok: 9 }, { from: '2026-12-06', sent: 14, ok: 11 },
  { from: '2026-12-13', sent: 10, ok: 8 }, { from: '2026-12-20', sent: 7, ok: 4 },
];

export function Features() {
  const { t, href } = useApp();
  return (
    <Section id="features">
      {(h) => (
        <div className="shell">
          <Head id={h} className="max-sm:[&>div]:w-full" badge={t('ما نقدّمه', 'What we do')} title={t('ما الذي تحصل عليه مع لقطة', 'What you get with Laqta')}
            sub={<span className="block text-balance">{t('يدير فريق واحد الحملة كلها، من كتابة الموجز إلى التقرير الختامي، وترى أنت كل ما يجري فيها.', 'One team runs the whole campaign, from writing the brief to the final report, and you can see everything that happens in it.')}</span>}
            action={<TileLink v="outline" href={href('home', 'process')} className={phoneWide}>{t('شاهد طريقة العمل', 'See how it works')}</TileLink>} />
          <div className="mt-12 lg:mt-20 lg:grid lg:grid-cols-2 lg:gap-x-[clamp(40px,6.8vw,98px)] lg:gap-y-20">
            <Rail className="lg:contents" grid="lg:contents!" item="w-[88%] sm:w-[60%]" label={t('ما الذي تحصل عليه', 'What you get')} items={[<Platforms key="a" />, <Counted key="b" />, <Report key="c" />]} />
            <div className="max-lg:mt-14">
              <Block title={t('من حلقتك إلى تقريرك', 'From your episode to your report')} text={t('ندير كل ما بينهما: إعداد الحملة، ونشر المقاطع، ومراجعة كل واحد منها، واحتساب المشاهدات التي تدفع عنها.', 'We run everything in between: setting up the campaign, getting the clips posted, checking every one of them, and counting the views you pay for.')} open>
                <Ring />
                <Budget />
              </Block>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

/** Text above, picture below. Open on the desktop page; a card in the phone's swipe rail. */
function Block({ title, text, children, open = false }: { title: string; text: string; children: ReactNode; open?: boolean }) {
  return (
    <article data-reveal className={cx('relative flex h-full flex-col', !open && 'max-lg:rounded-card max-lg:p-5 max-lg:ring-1 max-lg:ring-line max-lg:ring-inset')}>
      <h3 className="h-item">{title}</h3>
      <p className="lead mt-2 max-w-[54ch]">{text}</p>
      <div className={cx('flex flex-1 flex-col', open ? 'mt-7 lg:mt-9' : 'mt-8 justify-end lg:mt-14')}>{children}</div>
    </article>
  );
}

/* ── a. One episode, three platforms ─────────────────────────────────────── */
function Platforms() {
  const { t, p } = useApp();
  return (
    <Block title={t('نشر على ثلاث منصات', 'Published on three platforms')} text={t('تعطينا حلقة أو بثاً واحداً، وينشر كليبرز معتمدون المقاطع من حساباتهم على تيك توك وريلز وشورتس.', 'You hand us one episode or stream, and approved clippers post the clips from their own accounts on TikTok, Reels and Shorts.')}>
      <div className="mx-auto w-full max-w-[470px]">
        <span className="mx-auto block w-fit rounded-[36px] p-2 ring-2 ring-blue-100"><span className="block rounded-[28px] p-2 ring-1 ring-blue-300"><Mark size={72} /></span></span>
        <Branch n={3} height={58} />
        <ul className="grid grid-cols-3">
          {PLATFORMS.map((k, i) => (
            <li key={k} className="px-1 sm:px-2">
              <span className={cx(card, 'flex min-h-16 flex-col items-center justify-center gap-1 px-1 py-2.5 text-[15px] font-semibold sm:flex-row sm:gap-2.5 sm:text-[16px]')}><PlatformIcon name={k} size={20} />{p(PLATFORM[k].format)}</span>
              <img src={poster((['p01', 'p02', 'p09'] as const)[i]!)} alt="" width={432} height={768} loading="lazy" className="mt-2 aspect-[4/5] w-full rounded-card object-cover object-[50%_60%] lg:hidden" />
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 text-center text-small text-balance text-muted">{t('الحلقة نفسها، من حسابات كثيرة لكل منها جمهوره', 'The same episode, from many accounts that each have their own audience')}</p>
    </Block>
  );
}

/* ── b. What arrived against what was accepted ───────────────────────────── */
function Counted() {
  const { t, lang, motion } = useApp();
  const [ref, seen] = useSeen<HTMLDivElement>();
  const [on, setOn] = useState<number | null>(null);
  const week = on === null ? null : WEEKS[on]!;
  const top = Math.max(...WEEKS.map((x) => x.sent));
  const shown = seen || motion !== 'full';
  const bar = (name: string, v: number, colour: string, delay: number) => (
    <span className="flex h-full w-[clamp(16px,34%,24px)] flex-col justify-end">
      <span className="fig pb-1 text-center text-[13px] text-ink"><span className="sr-only">{name} </span>{v}</span>
      <span className={cx('block origin-bottom rounded-t-[4px] transition-transform duration-700 ease-out-soft', colour)} style={{ height: `${(v / top) * 84}%`, transform: shown ? 'none' : 'scaleY(0)', transitionDelay: motion === 'full' ? `${delay}ms` : '0ms' }} />
    </span>
  );
  return (
    <Block title={t('المشاهدة المعتمدة وحدها تُحسب', 'Only approved views count')} text={t('يراجع شخص كل مقطع قبل أن تُحتسب مشاهداته. ما لا يطابق شروطك يُرفض بسبب مكتوب، ولا تدفع عنه شيئاً.', 'A person checks every clip before its views are counted. Anything that misses your terms is rejected with a written reason, and you pay nothing for it.')}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-small"><strong className="font-semibold">{week ? t(`أسبوع ${formatDay(week.from, lang)}`, `Week of ${formatDay(week.from, lang)}`) : t('الحملة كلها', 'In total')}</strong><span className="text-muted">{t('، وصل ', ': ')}<span className="fig">{week?.sent ?? DUHA.submitted}</span>{t(' وقُبل ', ' submitted, ')}<span className="fig">{week?.ok ?? DUHA.accepted}</span>{t('', ' accepted')}</span></p>
        <Legend className="[&]:text-small" items={[{ label: t('مقاطع وصلت', 'Submitted'), color: SERIES[1] }, { label: t('مقاطع قُبلت', 'Accepted'), color: SERIES[0] }]} />
      </div>
      <div ref={ref} role="group" aria-label={t('المقاطع التي وصلت وقُبلت في كل أسبوع', 'Clips submitted and accepted in each week')} className="mt-5 grid grid-cols-5" onPointerLeave={() => setOn(null)}>
        {WEEKS.map((x, i) => (
          <button key={x.from} type="button" onPointerEnter={() => setOn(i)} onClick={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)}
            className={cx('rounded-control transition-opacity duration-150 focus-visible:-outline-offset-2', on !== null && on !== i && 'opacity-45')}>
            <span className="flex h-[188px] items-end justify-center gap-0.5 border-b border-line lg:h-[200px]">{bar(t('وصل', 'Submitted'), x.sent, 'bg-blue-300', i * 60)}{bar(t('قُبل', 'accepted'), x.ok, 'bg-blue-600', i * 60 + 60)}</span>
            <span className="block py-2 text-micro whitespace-nowrap text-muted sm:text-small"><span className="sr-only">{t('، أسبوع ', ', week of ')}</span>{formatDay(x.from, lang).split(' ').map((part, k) => <span key={k} className="max-sm:block">{k > 0 && ' '}{part}</span>)}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-micro text-muted"><span>{t('البقية رُفضت، أو تنتظر المراجعة، أو طُلب تعديلها.', 'The rest were rejected, are waiting for review, or need an edit.')}</span><DemoTag /></p>
    </Block>
  );
}

/* ── c. The report while it runs ─────────────────────────────────────────── */
function Donut({ on, setOn }: { on: number | null; setOn: (i: number | null) => void }) {
  const { t } = useApp();
  const R = 86, C = 2 * Math.PI * R;
  let from = 0;
  return (
    <div className="relative mx-auto aspect-square w-[196px] shrink-0 lg:w-[168px] xl:w-[228px]">
      <svg viewBox="0 0 200 200" aria-hidden="true" className="block size-full -rotate-90">
        {BY_PLATFORM.map((v, i) => {
          const len = (v / TOTAL) * C, start = from;
          from += len;
          return <circle key={i} cx="100" cy="100" r={R} fill="none" strokeWidth="25" stroke={SERIES[i]} strokeDasharray={`${len - 2.5} ${C}`} strokeDashoffset={-start - 1.25} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)} className="transition-opacity duration-150" opacity={on === null || on === i ? 1 : 0.35} />;
        })}
      </svg>
      <p className="pointer-events-none absolute inset-0 grid content-center justify-items-center gap-1 text-center"><span className="fig text-[24px] lg:text-[20px] xl:text-[26px]">{formatCount(on === null ? TOTAL : BY_PLATFORM[on]!)}</span><span className="text-micro text-muted">{t('مشاهدة معتمدة', 'approved views')}</span></p>
    </div>
  );
}
function Report() {
  const { t, p, lang, href } = useApp();
  const [on, setOn] = useState<number | null>(null);
  const facts = [
    [t('مقاطع مقبولة', 'Accepted clips'), <span key="a" className="flex items-baseline gap-1.5"><span className="fig text-[20px]">{DUHA.accepted}</span><span className="text-micro text-muted">{t('من', 'of')} <span className="fig">{DUHA.submitted}</span></span></span>],
    [t('كليبرز مشاركون', 'Clippers taking part'), <span key="b" className="fig text-[20px]">{DUHA.clippers}</span>],
    [t('تكلفة الألف الفعلية', 'Actual cost per 1,000'), <Money key="c" v={actualCpm(DUHA.spent, DUHA.views)} className="text-[20px]" />],
  ] as const;
  return (
    <Block title={t('تقارير تتابعها وقت الحملة', 'Reports you can follow as it runs')} text={t('المشاهدات المعتمدة يوماً بيوم، وحصة كل منصة منها. لا تنتظر نهاية الحملة لتعرف أين وصلت.', 'Approved views day by day, and what each platform brought in. You do not have to wait for the end to know where you stand.')}>
      <div className="my-auto grid items-center gap-x-7 gap-y-7 xl:gap-x-10 sm:grid-cols-[auto_minmax(0,1fr)] max-lg:sm:grid-cols-1">
        <Donut on={on} setOn={setOn} />
        <div className="min-w-0">
          <p className="mb-2 flex items-center justify-between gap-3 text-small font-semibold whitespace-nowrap text-muted">{t('توزيع المنصات', 'Platform split')}<DemoTag /></p>
          <ul>
            {PLATFORMS.map((k, i) => (
              <li key={k} onPointerEnter={() => setOn(i)} onPointerLeave={() => setOn(null)} className="flex min-h-10 items-center gap-2.5 text-[15px]">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[3px]" style={{ background: SERIES[i] }} />
                <span className="min-w-0 flex-1 truncate">{p(PLATFORM[k])}</span>
                <span className="fig text-[15px] text-muted">{formatCount(BY_PLATFORM[i]!)}</span>
                <span className="fig w-11 text-end text-[17px]">{Math.round((BY_PLATFORM[i]! / TOTAL) * 100)}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 border-t border-line pt-3 text-micro text-muted">{t(`آخر قراءة ${formatStamp(LAST_READ, 'ar')}. `, `Last read ${formatStamp(LAST_READ, 'en')}. `)}<TextLink href={href('campaign')}>{t('افتح تقرير الحملة', 'Open the campaign report')}</TextLink></p>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-x-4 border-y border-line py-4 max-lg:hidden">
        {facts.map(([label, v]) => <div key={label}><dt className="text-micro text-muted">{label}</dt><dd className="mt-1 flex min-h-7 items-baseline">{v}</dd></div>)}
      </dl>
      <div className="pt-6 max-lg:hidden [&_svg]:overflow-visible [&_text]:text-[12px]">
        <p className="mb-3 text-small font-semibold text-muted">{t('المشاهدات المعتمدة في كل يوم', 'Approved views on each day')}</p>
        <TimeColumns height={236} days={duhaDaily.map((d) => formatDay(d.day, lang))} unit={t('مشاهدات معتمدة', 'Approved views')} caption={t('المشاهدات المعتمدة في كل يوم بحسب المنصة', 'Approved views on each day, by platform')} series={PLATFORMS.map((k, i) => ({ key: k, label: p(PLATFORM[k]), color: SERIES[i]!, values: duhaDaily.map((d) => d[k]) }))} />
      </div>
    </Block>
  );
}

/* ── d. The money behind the ring ────────────────────────────────────────── */
function Budget() {
  const { t, href } = useApp();
  const rows = [[t('صُرف', 'Spent'), DUHA.spent, 'bg-blue-600'], [t('محجوز للمراجعة', 'Held for review'), DUHA.reserved, 'bg-blue-300'], [t('متبقٍ', 'Left'), DUHA.budget - DUHA.spent - DUHA.reserved, 'bg-line']] as const;
  return (
    <div className={cx(card, 'mt-4 p-4 md:p-5')}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><span className="flex items-center gap-2 text-small text-muted">{t('ميزانية المكافآت', 'Rewards budget')}<DemoTag /></span><Money v={DUHA.budget} className="text-[17px]" /></p>
      <BudgetBar spent={DUHA.spent} reserved={DUHA.reserved} budget={DUHA.budget} className="mt-3" />
      <dl className="mt-3.5 grid grid-cols-3 gap-x-3">
        {rows.map(([label, v, dot]) => <div key={label} className="min-w-0"><dt className="flex items-center gap-1.5 text-micro text-muted"><span aria-hidden="true" className={cx('size-2 shrink-0 rounded-[2px]', dot)} />{label}</dt><dd className="mt-0.5"><Money v={v} className="text-[16px]" /></dd></div>)}
      </dl>
      <p className="mt-3.5 border-t border-line pt-3 text-micro text-muted">{t(`تغطي ${formatCount(COVERED)} مشاهدة معتمدة بسعر ${formatAmount(DUHA.rate)} ر.س للألف، وما لم يُصرف يُسوّى لك عند الإغلاق. `, `It covers ${formatCount(COVERED)} approved views at ${formatAmount(DUHA.rate)} SAR per thousand. What is not spent is settled back to you at closing. `)}<TextLink href={href('campaign')}>{t('افتح الحملة', 'Open the campaign')}</TextLink></p>
    </div>
  );
}
