import { useState, type CSSProperties } from 'react';
import { useApp } from '@/app/state';
import { clipReward, clips, formatDay, type Pair, type Platform } from '@/data/demo';
import { formatAmount, formatCount, rewardFor } from '@/data/rules';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Badge, ClipStatusBadge, Count, cx, Money, Panel, Percent, PlatformTag, Tag, toast, type Tone } from '@/ui/kit';
import { ClipPlayer } from '@/video/player';
import { daysAr, daysLeft, DUHA, Expand, Fact, leftPct, ME, Rules } from './parts';

export function ClipperView() {
  return (
    <>
      <Terms />
      <div className="shell grid gap-12 py-8 md:gap-14 md:py-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <div className="contents min-w-0 content-start gap-10 lg:grid"><Ask /><Accounts /></div>
          <Calculator />
        </div>
        <Mine />
        <Answers />
      </div>
    </>
  );
}

/* ── Terms. No amount of the client's budget here: only what share of it is left. ─ */
function Terms() {
  const { t, p, lang } = useApp();
  const big = 'text-[22px] md:text-[26px]';
  return (
    <section aria-labelledby="terms-h" className="border-b border-line bg-surface">
      <h2 id="terms-h" className="sr-only">{t('الشروط', 'Terms')}</h2>
      <dl className="shell grid grid-cols-2 gap-x-6 gap-y-5 py-6 md:grid-cols-4 md:py-7 desk:grid-cols-[repeat(4,auto)_minmax(260px,1fr)] desk:gap-x-0 desk:[&>div]:border-s desk:[&>div]:border-line desk:[&>div]:px-7 desk:[&>div:nth-child(2)]:border-0 desk:[&>div:nth-child(2)]:ps-0 desk:[&>div:nth-child(6)]:pe-0">
        <Fact className="col-span-2 md:order-[-2] desk:hidden" label={t('المكافأة', 'Reward')} note={t('لكل 1,000 مشاهدة معتمدة', 'per 1,000 approved views')}><Money v={DUHA.rate} className="text-[42px]" /></Fact>
        <Fact label={t('الحد الأدنى للمشاهدات', 'Minimum views')} note={t('إذا بلغها المقطع تُحسب مشاهداته كلها', 'Once reached, all its views count')}><Count v={DUHA.minViews} className={big} /></Fact>
        <Fact label={t('سقف المقطع', 'Cap per clip')} note={t('أعلى ما يُصرف على مقطع واحد', 'The most one clip can earn')}><Money v={DUHA.clipCap} className={big} /></Fact>
        <Fact label={t('مدة الحجز', 'Hold period')} note={t('قبل إتاحة المبلغ للسحب', 'before an amount can be withdrawn')}><span className="font-display text-[22px] leading-[1.1] font-extrabold md:text-[26px]">{t('3 أيام', '3 days')}</span></Fact>
        <Fact label={t('طول المقطع', 'Clip length')} note={t('سلّم المقطع كاملاً بهذا الطول', 'Submit the clip at this length')}><span className="font-display text-[22px] leading-[1.1] font-extrabold whitespace-nowrap md:text-[26px]">{lang === 'ar' ? '15 إلى 45 ثانية' : '15 to 45 seconds'}</span></Fact>
        <Fact className="col-span-2 md:order-[-1] md:self-end desk:order-none desk:col-span-1 desk:self-auto" label={t('المتبقي من الميزانية', 'Budget remaining')} note={<span aria-hidden="true" className="mt-2 block h-2.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${leftPct}%` }} /></span>}>
          <span className="flex items-baseline justify-between gap-4"><Percent v={leftPct} className="text-[30px] desk:text-[26px]" /><span className="text-small text-muted">{t(`تنتهي ${formatDay(DUHA.endsAt, lang)}، بقي ${daysAr(daysLeft)}`, `Ends ${formatDay(DUHA.endsAt, lang)}, ${daysLeft} days left`)}</span></span>
        </Fact>
        <Fact className="col-span-2 md:col-span-4 desk:hidden" label={t('المنصات', 'Platforms')}><span className="flex flex-wrap gap-x-4 text-small font-medium">{DUHA.platforms.map((n) => <PlatformTag key={n} name={n} />)}</span><span className="sr-only">{p(DUHA.clipLength)}</span></Fact>
      </dl>
    </section>
  );
}

/* ── What the clip has to be ─────────────────────────────────────────────── */
const TAG = '#بودكاست_الضحى';
function Ask() {
  const { t, p, lang } = useApp();
  const copy = async () => {
    try { await navigator.clipboard.writeText(TAG); toast(t('نُسخ الوسم.', 'Tag copied.')); }
    catch { toast(t(`لم يُنسخ. الوسم: ${TAG}`, `Not copied. The tag is ${TAG}`)); }
  };
  return (
    <section aria-labelledby="ask-h" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1"><h2 id="ask-h" className="d-2">{t('المطلوب في المقطع', 'What a clip needs')}</h2><Badge tone="info">{t('النسخة 2', 'Version 2')}</Badge><span className="text-micro text-muted">{t(`نُشرت في ${formatDay('2026-12-06', lang)}`, `Published ${formatDay('2026-12-06', lang)}`)}</span></div>
      <p className="max-w-[58ch] text-[18px] leading-[1.75]">{p(DUHA.brief)}</p>
      <div className="mt-7 grid gap-x-8 gap-y-7 md:grid-cols-2">
        <Rules kind="must" items={DUHA.must} end={(i) => (i === 1 ? <button type="button" onClick={copy} className="-my-1 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2.5 text-small font-semibold text-blue-700 hover:bg-blue-100"><Icon name="copy" size={16} />{t('انسخ', 'Copy')}</button> : null)} />
        <Rules kind="never" items={DUHA.never} />
      </div>
    </section>
  );
}

/* ── Reward calculator ───────────────────────────────────────────────────── */
/** The slider is square-root scaled, so the minimum and the cap both have room to be seen. */
const MAX = 400000, STEPS = 400;
const toViews = (s: number) => Math.round((MAX * (s / STEPS) ** 2) / 500) * 500;
const toStep = (v: number) => Math.round(Math.sqrt(Math.min(v, MAX) / MAX) * STEPS);
const capViews = Math.ceil((DUHA.clipCap * 1000) / DUHA.rate);

function Calculator() {
  const { t, dir } = useApp();
  const [views, setViews] = useState(120000);
  const [text, setText] = useState('120,000');
  const r = rewardFor(views, DUHA);
  const set = (v: number) => { const n = Math.max(0, Math.min(5000000, Math.round(v))); setViews(n); setText(formatCount(n)); };
  const at = toStep(views) / STEPS;
  const state: { tone: Tone; label: string; body: string } = r.belowMin
    ? { tone: 'wait', label: t('أقل من الحد الأدنى', 'Below the minimum'), body: t(`لا مكافأة قبل ${formatCount(DUHA.minViews)} مشاهدة معتمدة. إذا بلغها المقطع تُحسب مشاهداته كلها.`, `No reward before ${formatCount(DUHA.minViews)} approved views. Once reached, all the clip’s views count.`) }
    : r.capped
      ? { tone: 'info', label: t('بلغ سقف المقطع', 'At the clip cap'), body: t(`ما زاد على ${formatCount(capViews)} مشاهدة لا يضيف إلى المكافأة.`, `Views above ${formatCount(capViews)} add nothing to the reward.`) }
      : { tone: 'ok', label: t('ضمن الحدود', 'Within the limits'), body: t(`يُتاح المبلغ للسحب بعد مدة الحجز، وهي 3 أيام.`, 'The amount can be withdrawn after the 3-day hold period.') };
  const mark = (v: number, label: string) => <span className="absolute top-0 grid justify-items-center gap-0.5 ltr:-translate-x-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: `calc(13px + (100% - 26px) * ${toStep(v) / STEPS})` }}><span className="h-2 w-px bg-muted/60" /><span className="fig text-micro text-ink">{formatCount(v)}</span><span className="whitespace-nowrap">{label}</span></span>;
  return (
    <Panel className="order-1 self-start lg:order-none lg:sticky lg:top-[calc(var(--bar)+76px)]" title={t('حاسبة المكافأة', 'Reward calculator')} action={<Tag className="text-muted">{t('تقدير، وليس وعداً', 'An estimate, not a promise')}</Tag>}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <div>
          <label htmlFor="calc-v" className="text-small text-muted">{t('لو اعتُمد للمقطع', 'If a clip gets')}</label>
          <div className="flex items-baseline gap-2 border-b-2 border-ink pb-1 focus-within:border-blue-600">
            <input id="calc-v" dir="ltr" inputMode="numeric" autoComplete="off" value={text} aria-describedby="calc-state"
              onChange={(e) => { const n = Number(e.target.value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(0, 7)); setText(e.target.value); setViews(Math.min(5000000, n)); }} onBlur={() => set(views)}
              className={cx('fig w-0 min-w-0 flex-1 rounded-chip bg-transparent text-[38px]', dir === 'rtl' ? 'text-end' : 'text-start')} />
            <span className="shrink-0 text-small font-medium">{t('مشاهدة معتمدة', 'approved views')}</span>
          </div>
        </div>
        <div>
          <div className="relative" style={{ '--track': 'transparent' } as CSSProperties}>
            <span aria-hidden="true" className="absolute inset-x-[13px] top-[19px] h-1.5 overflow-hidden rounded-full bg-line"><span className={cx('block h-full rounded-full', r.belowMin ? 'bg-muted/50' : 'bg-blue-600')} style={{ transform: `scaleX(${at})`, transformOrigin: 'var(--bar-origin)' }} /></span>
            <input type="range" min={0} max={STEPS} value={toStep(views)} onChange={(e) => set(toViews(+e.target.value))} aria-label={t('المشاهدات المعتمدة', 'Approved views')} aria-valuetext={t(`${formatCount(views)} مشاهدة`, `${formatCount(views)} views`)} className="relative" />
          </div>
          <div aria-hidden="true" className="relative h-14 text-micro text-muted">{mark(DUHA.minViews, t('الحد الأدنى', 'Minimum'))}{mark(capViews, t('السقف', 'Cap'))}</div>
        </div>
        <div className="border-t border-line-soft pt-4">
          <p className="text-small text-muted">{t('المكافأة المقدّرة', 'Estimated reward')}</p>
          <p className={cx('transition-colors duration-200', r.belowMin && 'text-muted')}><Money v={r.total} className="text-[52px]" sim /></p>
          <p className="mt-1 text-small text-muted">
            {r.belowMin
              ? t(`بقي ${formatCount(DUHA.minViews - views)} مشاهدة على الحد الأدنى`, `${formatCount(DUHA.minViews - views)} views short of the minimum`)
              : <><span dir="ltr" className="fig text-[15px]">{formatCount(views)} ÷ 1,000 × {formatAmount(DUHA.rate)} = {formatAmount(Math.floor((views * DUHA.rate) / 1000))}</span>{r.capped && <span> {t('ويُصرف منها السقف فقط', 'of which only the cap is paid')}</span>}</>}
          </p>
        </div>
        <div id="calc-state" role="status" className="flex min-h-[74px] flex-col items-start gap-1.5 text-small"><Badge tone={state.tone}>{state.label}</Badge><p>{state.body}</p></div>
      </div>
    </Panel>
  );
}

/* ── The clipper's own clips here, with what each one earned. Nobody else's are shown. ─ */
const MINE = clips.filter((x) => x.campaign === 'duha' && x.handle === ME);
function Mine() {
  const { t, p, href } = useApp();
  return (
    <section aria-labelledby="mine-h" className="min-w-0">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6"><h2 id="mine-h" className="d-2">{t('مقاطعك في هذه الحملة', 'Your clips in this campaign')}</h2><a href={href('clipper', 'clips')} className="inline-flex min-h-11 items-center gap-1 text-small font-semibold text-blue-700 hover:underline">{t('كل مقاطعي', 'All my clips')}<Icon name="chevron" size={16} /></a></div>
      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 [scroll-padding-inline:16px] md:mx-0 md:grid md:grid-cols-5 md:gap-4 md:overflow-visible md:px-0">
        {MINE.map((x) => (
          <li key={x.id} className="w-[58vw] max-w-[240px] shrink-0 snap-start md:w-auto md:max-w-none">
            <ClipPlayer media={x.media} label={p(x.title)} controls={false} className="aspect-[9/16] w-full" />
            <p className="mt-2.5 mb-1.5 leading-snug font-semibold text-balance">{p(x.title)}</p>
            {x.status === 'approved'
              ? <><Money v={clipReward(x).total} className="text-[21px]" /><p className="mt-0.5 text-small text-muted"><Count v={x.views} className="text-[15px] text-ink" /> {t('مشاهدة معتمدة', 'approved views')}</p></>
              : <ClipStatusBadge s={x.status} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Which of the clipper's accounts can post for this campaign ──────────── */
const ACCOUNTS: { platform: Platform; handle: string; state: 'ok' | 'waiting' }[] = [
  { platform: 'tiktok', handle: '@rayan.demo', state: 'ok' }, { platform: 'instagram', handle: '@rayan.demo', state: 'ok' }, { platform: 'youtube', handle: '@rayan.demo', state: 'ok' },
  { platform: 'tiktok', handle: '@rayan.cuts.demo', state: 'waiting' },
];
function Accounts() {
  const { t } = useApp();
  return (
    <section aria-labelledby="acc-h" className="order-2 min-w-0 lg:order-none">
      <h2 id="acc-h" className="d-2">{t('حساباتك في هذه الحملة', 'Your accounts in this campaign')}</h2>
      <p className="text-small text-muted">{t('يُقبل المقطع من حساب موثَّق فقط.', 'A clip is taken only from a verified account.')}</p>
      <ul className="mt-3 grid border-t border-line md:grid-cols-2 md:gap-x-8 lg:grid-cols-1 desk:grid-cols-2">
        {ACCOUNTS.map((x) => (
          <li key={x.platform + x.handle} className="flex min-h-15 items-center gap-3 border-b border-line py-2">
            <PlatformIcon name={x.platform} size={20} /><span dir="ltr" className="min-w-0 truncate font-medium">{x.handle}</span>
            <span className="ms-auto">{x.state === 'ok' ? <Badge tone="ok">{t('موثَّق، سلّم منه', 'Verified, ready')}</Badge> : <Badge tone="wait">{t('بانتظار التحقق', 'Awaiting the check')}</Badge>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const QA: { q: Pair; a: Pair }[] = [
  { q: { ar: 'متى تُحتسب المكافأة؟', en: 'When is the reward counted?' }, a: { ar: 'بعد قبول المقطع واعتماد قراءة مشاهداته. المشاهدات التي لم تُعتمد لا تدخل في الحساب.', en: 'Once the clip is accepted and a reading of its views is approved. Views that are not approved do not count.' } },
  { q: { ar: 'متى أستطيع سحب المبلغ؟', en: 'When can I withdraw it?' }, a: { ar: 'بعد مدة الحجز، وهي 3 أيام في هذه الحملة. والحد الأدنى للسحب 50.00 ر.س.', en: 'After the hold period, which is 3 days in this campaign. The minimum withdrawal is 50.00 SAR.' } },
  { q: { ar: 'ماذا لو طُلب تعديل؟', en: 'What if an edit is requested?' }, a: { ar: 'يصلك المطلوب مكتوباً، ولك 72 ساعة لتعدّل المقطع وتعيد تسليمه.', en: 'You get the request in writing, and 72 hours to edit the clip and resubmit it.' } },
  { q: { ar: 'ماذا لو رُفض المقطع؟', en: 'What if a clip is rejected?' }, a: { ar: 'يصلك السبب مكتوباً، ولا يُسلَّم الرابط نفسه مرة أخرى. إن رأيت القرار خطأ فاعترض عليه من صفحة المقطع.', en: 'You get the reason in writing, and the same link cannot be submitted again. If you think it is wrong, appeal from the clip’s page.' } },
  { q: { ar: 'ماذا لو انتهت الميزانية؟', en: 'What if the budget runs out?' }, a: { ar: 'يتوقف استقبال المقاطع الجديدة. ما قُبل قبل ذلك يبقى بشروطه المكتوبة هنا.', en: 'New clips are no longer taken. What was accepted before stays under the terms written here.' } },
];
function Answers() {
  const { t, p } = useApp();
  return (
    <section aria-labelledby="qa-h" className="grid min-w-0 gap-x-14 gap-y-3 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
      <h2 id="qa-h" className="d-2">{t('قبل أن تسلّم', 'Before you submit')}</h2>
      <div>{QA.map((x, i) => <Expand key={x.q.en} title={p(x.q)} className={i === QA.length - 1 ? 'border-b' : ''}><p className="max-w-[62ch]">{p(x.a)}</p></Expand>)}</div>
    </section>
  );
}
