import { useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, clip, clipReward, clips, duhaMore, episode, formatDay, PLATFORM, readAt, timecode } from '@/data/demo';
import { actualCpm, formatAmount, formatCount } from '@/data/rules';
import { Icon, PlatformIcon, type IconName } from '@/ui/icons';
import { Badge, BudgetBar, CampaignStatusBadge, cx, DemoTag, Money, Segmented, SourceTag } from '@/ui/kit';
import { PlaceholderTag, poster } from '@/video/player';
import { Sum } from './base';

const DUHA = campaign('duha');
const KHOBAR = duhaMore.find((x) => x.status === 'settled')!;

/** The window every step's picture is drawn in: what it is, its state, and the mark that the figures are demo ones. */
function Sheet({ icon, title, sub, state, children }: { icon: IconName; title: string; sub: ReactNode; state: ReactNode; children: ReactNode }) {
  return (
    <div className="@container h-full rounded-stage bg-blue-100/70 p-2 md:p-3">
      <div className="flex h-full flex-col overflow-hidden rounded-card bg-surface shadow-card ring-1 ring-line">
        <div className="flex min-h-14 items-center gap-2.5 border-b border-line px-3.5 py-2 md:px-5">
          <span className="grid size-9 shrink-0 place-items-center rounded-control bg-blue-100 text-blue-700"><Icon name={icon} size={18} /></span>
          <p className="min-w-0 flex-1"><span className="-mb-0.5 block truncate text-[15px] leading-[26px] font-semibold">{title}</span><span className="block truncate text-micro text-muted">{sub}</span></p>
          {state}
        </div>
        <div className="flex min-h-0 flex-1 flex-col p-3.5 md:p-5">{children}</div>
      </div>
    </div>
  );
}
const small = 'text-micro text-muted';

/* 01. The brief, as the client signs it off */
export function Brief() {
  const { t, p } = useApp();
  const terms = [
    [t('سعر الألف', 'Rate per 1,000'), <Money key="r" v={DUHA.rate} className="text-[17px]" />],
    [t('الحد الأدنى', 'Minimum'), <span key="m" className="inline-flex items-baseline gap-1.5"><span className="fig text-[17px]">{formatCount(DUHA.minViews)}</span><span className="text-micro">{t('مشاهدة', 'views')}</span></span>],
    [t('سقف المقطع', 'Cap per clip'), <Money key="c" v={DUHA.clipCap} className="text-[17px]" />],
    [t('طول المقطع', 'Clip length'), <span key="l" className="inline-flex items-baseline gap-1.5"><span className="fig text-[17px]">15-45</span><span className="text-micro">{t('ثانية', 'seconds')}</span></span>],
  ] as const;
  const rule = (ok: boolean, text: string) => <li key={text} className="flex items-start gap-1.5 text-micro leading-5 md:text-[13px]"><Icon name={ok ? 'check' : 'x'} size={15} strokeWidth={2.4} className={cx('mt-0.5', ok ? 'text-blue-600' : 'text-no-fg')} />{text}</li>;
  return (
    <Sheet icon="book" title={t('موجز الحملة', 'Campaign brief')} sub={p(DUHA.name)} state={<Badge tone="ok">{t('اعتمده العميل', 'Client approved')}</Badge>}>
      <div className="flex items-center gap-3">
        <img src={poster('wide')} alt="" width={854} height={480} loading="lazy" className="h-[52px] w-[92px] shrink-0 rounded-chip object-cover" />
        <p className="min-w-0 flex-1 text-small"><span className={cx('block', small)}>{t('المحتوى الخام', 'Raw content')}<span className="@md:hidden">{t('، ', ', ')}<span className="fig">{timecode(episode.length)}</span></span></span><span className="block truncate leading-[26px] font-semibold">{p(episode.title)}</span></p>
        <span className="fig text-small text-muted @max-md:hidden">{timecode(episode.length)}</span>
      </div>
      <dl className="mt-3.5 grid shrink-0 grid-cols-2 gap-px overflow-hidden rounded-control bg-line ring-1 ring-line @md:grid-cols-4">
        {terms.map(([label, v]) => <div key={label} className="bg-surface px-3 py-2"><dt className={small}>{label}</dt><dd className="mt-0.5 whitespace-nowrap">{v}</dd></div>)}
      </dl>
      <div className="my-auto grid gap-x-5 gap-y-3 pt-3.5 @md:grid-cols-2">
        <div><p className="mb-1.5 text-small font-semibold">{t('يلزم', 'Required')}</p><ul className="grid gap-1">{DUHA.must.map((x) => rule(true, p(x)))}</ul></div>
        <div className="@max-md:hidden"><p className="mb-1.5 text-small font-semibold">{t('يُمنع', 'Not allowed')}</p><ul className="grid gap-1">{DUHA.never.map((x) => rule(false, p(x)))}</ul></div>
      </div>
      <p className="flex justify-end pt-2 text-muted"><DemoTag /></p>
    </Sheet>
  );
}

/* 02. The campaign open, with clippers joining */
const PEOPLE = ['@rayan.demo', '@layan.demo', '@majed.demo', '@noura.demo'].map((handle) => {
  const own = clips.filter((x) => x.campaign === 'duha' && x.handle === handle);
  return { handle, sent: own.length, on: [...new Set(own.map((x) => x.platform))] };
});
export function Open() {
  const { t, p, lang } = useApp();
  return (
    <Sheet icon="megaphone" title={p(DUHA.name)} sub={t(`من ${formatDay(DUHA.startsAt, 'ar')} إلى ${formatDay(DUHA.endsAt, 'ar', true)}`, `${formatDay(DUHA.startsAt, 'en')} to ${formatDay(DUHA.endsAt, 'en', true)}`)} state={<CampaignStatusBadge s={DUHA.status} />}>
      <div className="flex items-stretch gap-2.5">
        {([[DUHA.clippers, t('كليبراً انضموا', 'clippers joined'), 'users'], [DUHA.submitted, t('مقطعاً سُلّمت', 'clips submitted'), 'clip']] as const).map(([v, label, icon]) => <p key={label} className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-control bg-line-soft px-3 py-2.5"><span className="flex flex-wrap items-baseline gap-x-1.5"><span className="fig text-[24px]">{v}</span><span className="text-micro text-muted">{label}</span></span><Icon name={icon} size={18} className="text-blue-600 @max-md:hidden" /></p>)}
      </div>
      <p className="mt-3.5 flex items-center justify-between text-small font-semibold">{t('حسابات موثّقة قبلت الشروط', 'Verified accounts that accepted the terms')}<Icon name="shield" size={18} className="text-blue-600" /></p>
      <ul className="mt-1 flex flex-1 flex-col">
        {PEOPLE.map((x, i) => (
          <li key={x.handle} className="flex min-h-12 flex-1 items-center gap-2.5 border-t border-line text-small first:border-0">
            <span aria-hidden="true" className={cx('grid size-8 shrink-0 place-items-center rounded-full font-display text-[15px] font-bold uppercase', i % 2 ? 'bg-blue-100 text-blue-700' : 'bg-ink text-surface')}>{x.handle[1]}</span>
            <span dir="ltr" className="min-w-0 truncate leading-[26px] font-medium">{x.handle}</span>
            <span className="flex gap-1.5 text-muted">{x.on.map((k) => <span key={k}><PlatformIcon name={k} size={13} /><span className="sr-only">{PLATFORM[k][lang]}</span></span>)}</span>
            <span className="ms-auto inline-flex items-center gap-1 text-micro whitespace-nowrap text-muted"><Icon name="check" size={14} strokeWidth={2.4} className="text-blue-600" />{t('قبل الشروط', 'Accepted')}</span>
          </li>
        ))}
      </ul>
      <p className="flex items-center justify-between gap-3 pt-2 text-micro text-muted">{t(`ومعهم ${DUHA.clippers - PEOPLE.length} كليبراً`, `And ${DUHA.clippers - PEOPLE.length} more`)}<DemoTag /></p>
    </Sheet>
  );
}

/* 03. One clip under review. The reader can try all three decisions and see what each one does. */
type Decision = 'accept' | 'edit' | 'reject';
export function Review() {
  const { t, p, lang } = useApp();
  const [d, setD] = useState<Decision>('accept');
  const x = clip('c01'), edit = clip('c15').reason!, no = clip('c16').reason!;
  const met = [t('اسم البودكاست مذكور في الوصف', 'The podcast is named'), t('وسم البودكاست مضاف', 'The tag is there'), t('كلمة «إعلان» ظاهرة بوضوح', 'Clearly marked as an ad')];
  return (
    <Sheet icon="eye" title={t('مراجعة مقطع', 'Reviewing a clip')} sub={<>{p(x.title)}<span className="@max-md:hidden">{t('، ', ', ')}<span dir="ltr">{x.handle}</span></span></>} state={<Badge tone={d === 'accept' ? 'ok' : d === 'edit' ? 'info' : 'no'}>{d === 'accept' ? t('مقبول', 'Accepted') : d === 'edit' ? t('بحاجة لتعديل', 'Needs an edit') : t('مرفوض', 'Rejected')}</Badge>}>
      <div className="flex min-h-0 flex-1 gap-3.5 md:gap-5">
        <div className="flex w-[104px] shrink-0 flex-col gap-3 @md:w-[158px]">
          <div className="relative aspect-[9/16] overflow-hidden rounded-control @md:aspect-auto @md:flex-1"><img src={poster(x.media)} alt="" width={432} height={768} loading="lazy" className="absolute inset-0 size-full object-cover" /><span className="absolute inset-x-0 top-2 flex justify-center whitespace-nowrap"><PlaceholderTag /></span></div>
          <div className="flex flex-1 flex-col gap-0.5 text-micro text-muted @md:hidden"><span className="inline-flex items-center gap-1.5 font-medium text-ink"><PlatformIcon name={x.platform} size={12} />{p(PLATFORM[x.platform])}</span><span dir="ltr" className="self-start">{x.handle}</span><span>{formatDay(x.postedAt, lang)}</span><DemoTag className="mt-auto self-start" /></div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="mb-1.5 flex items-center justify-between gap-2 text-small font-semibold">{t('قرار المراجِع', 'The reviewer’s decision')}<DemoTag className="text-muted @max-md:hidden" /></p>
          <Segmented<Decision> label={t('جرّب القرار', 'Try a decision')} value={d} onChange={setD} className="flex! w-full [&>button]:flex-1 [&>button]:px-1.5 [&>button]:whitespace-nowrap @max-md:[&>button]:text-micro" options={[{ v: 'accept', label: t('قبول', 'Accept') }, { v: 'edit', label: t('تعديل', 'Edit') }, { v: 'reject', label: t('رفض', 'Reject') }]} />
          <div aria-live="polite" className="mt-3 flex flex-1 flex-col justify-between gap-2.5">
            {d === 'accept' ? (
              <>
                <ul className="grid gap-1">{met.map((m) => <li key={m} className="flex items-start gap-1.5 text-micro leading-5 md:text-[13px]"><Icon name="check" size={15} strokeWidth={2.4} className="mt-0.5 text-blue-600" />{m}</li>)}</ul>
                <div className="border-t border-line pt-2.5"><p className={small}>{t('مشاهدات معتمدة', 'Approved views')}</p><p className="mt-0.5"><span className="fig text-[26px] md:text-[30px]">{formatCount(x.views)}</span></p><SourceTag source={x.source} at={readAt(x)} /></div>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-control bg-line-soft px-3 py-2"><Sum className="text-[13px] text-muted md:text-small">{`${formatCount(x.views)} ÷ 1,000 × ${formatAmount(DUHA.rate)}`}</Sum><Money v={clipReward(x).total} className="text-[18px]" /></p>
              </>
            ) : (
              <>
                <div className={cx('rounded-control p-2.5 @md:p-3', d === 'edit' ? 'bg-info-bg text-info-fg' : 'bg-no-bg text-no-fg')}><p className="text-small font-semibold">{p((d === 'edit' ? edit : no).text)}</p><p className="mt-0.5 text-micro leading-5 text-ink">{p((d === 'edit' ? edit : no).note)}</p></div>
                <p className="text-micro leading-5 text-muted md:text-[13px]">{d === 'edit' ? t('للكليبر مهلة ليصلح المطلوب ويعيد التسليم، ولا يُحتسب شيء قبل القبول.', 'The clipper has a set time to fix it. Nothing is counted before it is accepted.') : t('للكليبر حق الاعتراض، ويبتّ فيه شخص غير من رفض.', 'If the clipper appeals, a different person decides.')}</p>
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 rounded-control bg-line-soft px-3 py-2 text-small text-muted">{t('يُحسب عليك', 'Charged to you')}<Money v={0} className="text-[18px] text-ink" /></p>
              </>
            )}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

/* 04. A closed campaign: spent, left, and what a thousand views really cost */
export function Settled() {
  const { t, p, lang } = useApp();
  const x = KHOBAR, left = x.budget - x.spent;
  const stat = (label: string, v: ReactNode, extra = '') => <p className={cx('flex flex-col justify-between', extra)}><span className={small}>{label}</span><span className="flex h-10 items-end">{v}</span></p>;
  const row = (label: string, v: number, dot: string, strong = false) => <div className={cx('flex min-h-11 items-center justify-between gap-3 border-t border-line text-small', strong && 'font-semibold')}><dt className="flex items-center gap-2"><span aria-hidden="true" className={cx('size-2.5 rounded-[3px]', dot)} />{label}</dt><dd><Money v={v} className={strong ? 'text-[20px] text-blue-700' : 'text-[17px]'} /></dd></div>;
  return (
    <Sheet icon="receipt" title={t('التقرير الختامي', 'Final report')} sub={<>{p(x.name)}<span className="@max-md:hidden">{`${t('، من ', ', ')}${formatDay(x.startsAt, lang)} ${t('إلى', 'to')} ${formatDay(x.endsAt, lang)}`}</span></>} state={<CampaignStatusBadge s={x.status} />}>
      <div className="grid grid-cols-[1.3fr_1fr] gap-x-4 gap-y-3 @md:grid-cols-[1.3fr_1fr_1.1fr]">
        {stat(t('مشاهدات معتمدة', 'Approved views'), <span className="fig text-[32px] md:text-[34px]">{formatCount(x.views)}</span>)}
        {stat(t('مقاطع مقبولة', 'Accepted clips'), <span className="flex items-baseline gap-1.5"><span className="fig text-[24px]">{x.accepted}</span><span className={small}>{t('من', 'of')} <span className="fig">{x.submitted}</span></span></span>)}
        {stat(t('تكلفة الألف الفعلية', 'Actual cost per 1,000'), <Money v={actualCpm(x.spent, x.views)} className="text-[24px] @max-md:text-[19px]" />, '@max-md:col-span-2 @max-md:flex-row @max-md:items-center @max-md:[&>span:last-child]:h-auto')}
      </div>
      <div className="mt-auto pt-4">
        <p className="mb-2 flex items-baseline justify-between gap-3 text-small"><span className="text-muted">{t('ميزانية المكافآت', 'Rewards budget')}</span><Money v={x.budget} className="text-[17px]" /></p>
        <BudgetBar spent={x.spent} reserved={0} budget={x.budget} />
        <dl className="mt-3">{row(t('صُرف للكليبرز', 'Paid to clippers'), x.spent, 'bg-blue-600')}{row(t('بقي لك', 'Left, and yours'), left, 'bg-line', true)}</dl>
      </div>
      <p className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-micro text-muted"><span className="inline-flex items-center gap-1.5"><Icon name="check" size={15} strokeWidth={2.4} className="text-blue-600" />{t('لا مراجعة معلّقة ولا اعتراض مفتوح', 'No review pending, no appeal open')}</span><DemoTag className="shrink-0 whitespace-nowrap" /></p>
    </Sheet>
  );
}
