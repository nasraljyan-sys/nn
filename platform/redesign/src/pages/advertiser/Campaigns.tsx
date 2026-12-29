import { useId, useMemo, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { formatDay, LAST_READ, type CampaignStatus } from '@/data/demo';
import { actualCpm } from '@/data/rules';
import { Icon } from '@/ui/icons';
import { BudgetBar, Button, CampaignStatusBadge, Count, cx, Dialog, Empty, Field, FilterChip, Input, Money, PlatformTag, Select, Tag, Textarea, useDemoAction } from '@/ui/kit';
import { ScreenHead } from '@/shell/PanelShell';
import { CampaignStill, Pop, popItem, ReadLine, useDays } from './parts';
import { formOf, lacksSource, mine, openDraft, set, useStore, type Mine } from './store';
import { RequestFacts, startText } from './NewCampaign';
import { NewButton } from './Overview';

type Key = 'date' | 'budget' | 'views';
type Filter = 'all' | CampaignStatus;

export function Campaigns() {
  const { t, p, lang, go } = useApp();
  const s = useStore();
  const all = mine(s);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<{ k: Key; d: 1 | -1 }>({ k: 'date', d: -1 });
  const [asked, setAsked] = useState<Mine | null>(null);
  const [pause, setPause] = useState<Mine | null>(null);
  const find = useId();
  const count = (f: Filter) => all.filter((x) => f === 'all' || x.status === f).length;
  const rows = useMemo(() => {
    const v = (x: Mine) => (sort.k === 'date' ? Date.parse(x.sentAt ?? x.savedAt ?? x.startsAt) : x[sort.k]);
    return all.filter((x) => (filter === 'all' || x.status === filter) && (!q.trim() || `${x.name.ar} ${x.name.en}`.toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => (v(a) - v(b)) * sort.d);
  }, [all, filter, q, sort]);
  const groups = [
    { k: 'now', label: t('تعمل الآن', 'Running now'), rows: rows.filter((x) => x.status === 'active' || x.status === 'paused') },
    { k: 'before', label: t('قبل البدء', 'Before the start'), rows: rows.filter((x) => x.status === 'review' || x.status === 'draft') },
    { k: 'past', label: t('سابقة', 'Past'), rows: rows.filter((x) => x.status === 'settled') },
  ].filter((g) => g.rows.length > 0);
  const flip = (k: Key) => setSort((v) => ({ k, d: v.k === k ? (v.d === 1 ? -1 : 1) : -1 }));
  const open = (x: Mine) => {
    if (x.id === 'duha') go('campaign');
    else if (x.status === 'active') { set({ campaign: x.id as 'summer' }); go('advertiser', ''); }
    else if (x.status === 'draft') { openDraft(x.id, lang === 'en'); go('advertiser', 'new'); }
    else if (x.status === 'settled') { set({ report: x.id }); go('advertiser', 'reports'); }
    else setAsked(x);
  };
  const chips: { f: Filter; label: string }[] = [
    { f: 'all', label: t('الكل', 'All') }, { f: 'active', label: t('نشطة', 'Active') }, { f: 'review', label: t('قيد المراجعة', 'Under review') },
    { f: 'draft', label: t('مسودة', 'Draft') }, { f: 'paused', label: t('متوقفة مؤقتاً', 'Paused') }, { f: 'settled', label: t('مسوّاة مالياً', 'Settled') },
  ];
  const clear = () => { setFilter('all'); setQ(''); };

  return (
    <>
      <ScreenHead title={t('الحملات', 'Campaigns')} lead={<span className="max-sm:hidden">{t('حملاتك من الطلب إلى التسوية المالية.', 'Your campaigns, from request to settlement.')}</span>} actions={<NewButton />} />
      <div className="mb-3 grid gap-3 xl:grid-cols-[1fr_260px] xl:items-center">
        <div role="group" aria-label={t('الحالة', 'Status')} className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
          {chips.map((c) => <FilterChip key={c.f} on={filter === c.f} onClick={() => setFilter(c.f)}>{c.label}<span className={cx('fig text-micro', filter === c.f ? 'text-blue-300' : 'text-muted')}>{count(c.f)}</span></FilterChip>)}
        </div>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <label htmlFor={find} className="sr-only">{t('ابحث باسم الحملة', 'Search by campaign name')}</label>
            <Icon name="search" size={18} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted" />
            <Input id={find} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ابحث باسم الحملة', 'Search by name')} className="ps-10" />
          </div>
          <div className="w-36 shrink-0 xl:hidden">
            <Select aria-label={t('الترتيب', 'Sort by')} value={sort.k} onChange={(e) => setSort({ k: e.target.value as Key, d: -1 })}>
              <option value="date">{t('الأحدث', 'Newest')}</option><option value="budget">{t('الميزانية', 'Budget')}</option><option value="views">{t('المشاهدات', 'Views')}</option>
            </Select>
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">{t(`النتائج: ${rows.length}`, `Results: ${rows.length}`)}</p>

      {rows.length === 0 ? (
        <div className="rounded-card bg-surface ring-1 ring-line">
          <Empty icon={q ? 'search' : 'megaphone'} title={q ? t(`لا حملة باسم «${q.trim()}»`, `No campaign called “${q.trim()}”`) : t(`لا حملات ${chips.find((c) => c.f === filter)?.label ?? ''}`, `No ${(chips.find((c) => c.f === filter)?.label ?? '').toLowerCase()} campaigns`)}
            body={filter === 'paused' ? t('الإيقاف المؤقت بطلب منك وقرار من الوكالة. تظهر هنا أي حملة تتوقف.', 'You ask for a pause and the agency decides. Any paused campaign appears here.') : t('اختر حالة أخرى، أو اعرض حملاتك كلها.', 'Choose another status, or show all your campaigns.')}
            action={<Button v="secondary" onClick={clear}>{t('اعرض كل الحملات', 'Show all campaigns')}</Button>} />
        </div>
      ) : (
        <div className="rounded-card bg-surface ring-1 ring-line">
          <table className="block w-full xl:table">
            <caption className="sr-only">{t('حملاتك', 'Your campaigns')}</caption>
            <thead className="hidden text-micro text-muted xl:table-header-group">
              <tr className="[&>th]:py-2 [&>th]:text-start [&>th]:font-semibold">
                <th scope="col" className="ps-5">{t('الحملة', 'Campaign')}</th>
                <SortHead on={sort.k === 'budget'} d={sort.d} onClick={() => flip('budget')} className="w-[30%]">{t('الميزانية', 'Budget')}</SortHead>
                <SortHead on={sort.k === 'views'} d={sort.d} onClick={() => flip('views')}>{t('المشاهدات المعتمدة', 'Approved views')}</SortHead>
                <th scope="col" className="hidden xl:table-cell">{t('كلفة الألف الفعلية', 'Actual cost per 1,000')}</th>
                <SortHead on={sort.k === 'date'} d={sort.d} onClick={() => flip('date')}>{t('المدة', 'Dates')}</SortHead>
                <th scope="col" className="pe-3"><span className="sr-only">{t('إجراءات', 'Actions')}</span></th>
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.k} className="block max-xl:first-of-type:[&>tr:first-child]:rounded-t-card max-xl:first-of-type:[&>tr:first-child]:border-0 max-xl:last:[&>tr:last-child]:rounded-b-card xl:table-row-group">
                <tr className="block border-t border-line bg-paper xl:table-row"><th scope="rowgroup" colSpan={6} className="block px-4 py-1.5 text-start text-micro font-semibold text-muted xl:table-cell xl:px-5">{g.label}</th></tr>
                {g.rows.map((x) => <Row key={x.id} x={x} past={g.k === 'past'} onOpen={() => open(x)} onPause={() => setPause(x)} pausing={s.pauseAsked.includes(x.id)} />)}
              </tbody>
            ))}
          </table>
        </div>
      )}
      {rows.length > 0 && <div className="mt-3 text-micro text-muted"><ReadLine at={LAST_READ} /><p>{t('كل المبالغ محاكاة: لم ينتقل أي مال حقيقي.', 'Every amount is simulated: no real money has moved.')}</p></div>}

      <Dialog open={!!asked} onClose={() => setAsked(null)} title={asked ? p(asked.name) : ''} footer={<Button v="secondary" onClick={() => setAsked(null)}>{t('إغلاق', 'Close')}</Button>}>{asked && <Request c={asked} />}</Dialog>
      <PauseDialog c={pause} onClose={() => setPause(null)} />
    </>
  );
}

function SortHead({ on, d, onClick, children, className = '' }: { on: boolean; d: 1 | -1; onClick: () => void; children: React.ReactNode; className?: string }) {
  return <th scope="col" aria-sort={on ? (d === 1 ? 'ascending' : 'descending') : 'none'} className={className}><button type="button" onClick={onClick} className={cx('inline-flex min-h-8 items-center gap-1 rounded-chip font-semibold hover:text-ink', on && 'text-ink')}>{children}<Icon name={on ? 'down' : 'sort'} size={14} className={cx('transition-transform', on ? (d === 1 ? 'rotate-180' : '') : 'opacity-55')} /></button></th>;
}

function Row({ x, past = false, pausing, onOpen, onPause }: { x: Mine; past?: boolean; pausing: boolean; onOpen: () => void; onPause: () => void }) {
  const { t, p, lang, go } = useApp();
  const span = useDays();
  const left = x.budget - x.spent - x.reserved;
  const running = x.status === 'active';
  const goClips = () => { set({ clipCampaign: x.id as 'duha' }); go('advertiser', 'clips'); };
  const goReport = () => { set({ report: x.id }); go('advertiser', 'reports'); };
  return (
    <tr className="group relative grid grid-cols-[52px_minmax(0,1fr)] gap-x-3.5 border-t border-line-soft px-4 py-3.5 transition-colors hover:bg-line-soft/60 md:grid-cols-[52px_minmax(0,1fr)_minmax(0,1.1fr)_178px] md:grid-rows-[auto_1fr] md:gap-x-5 md:pe-14 xl:table-row xl:px-0 [&>td]:xl:py-3.5 [&>td]:xl:pe-6 [&>td]:xl:align-middle">
      <th scope="row" className="contents text-start font-normal xl:table-cell xl:py-3.5 xl:ps-5 xl:pe-5 xl:align-middle">
        <div className="contents xl:flex xl:items-center xl:gap-3.5">
          <CampaignStill c={x} className={cx('row-span-3 h-[92px] w-[52px] md:row-span-2', past && 'opacity-70')} />
          <div className="min-w-0 pe-10 md:row-span-2 md:pe-0">
            <button type="button" onClick={onOpen} className={cx('block min-h-6 max-w-full truncate text-start md:max-xl:whitespace-normal text-[15.5px] leading-snug font-semibold after:absolute after:inset-0 after:content-[""] group-hover:text-blue-700', past && 'text-muted')}>{p(x.name)}</button>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1"><CampaignStatusBadge s={x.status} />{pausing && <Tag className="text-wait-fg">{t('طُلب إيقافها مؤقتاً', 'Pause requested')}</Tag>}<span className="flex gap-2 text-muted">{x.platforms.map((k) => <PlatformTag key={k} name={k} withName={false} />)}</span></div>
          </div>
        </div>
      </th>
      <td className="mt-2.5 min-w-0 md:row-span-2 md:mt-1.5 xl:mt-0">
        {running && <><BudgetBar spent={x.spent} reserved={x.reserved} budget={x.budget} className="mb-2" /><p className="flex flex-wrap items-baseline justify-between gap-x-3 text-small"><span className="text-muted">{t('متبقٍ ', 'Left ')}<Money v={left} className="text-[16px] text-ink" /></span><span className="text-micro text-muted">{t('من ', 'of ')}<Money v={x.budget} /></span></p></>}
        {past && <p className="text-small text-muted">{t('صُرف ', 'Spent ')}<Money v={x.spent} className="text-[16px]" />{t('، وبقي لك ', ', left for you ')}<Money v={left} /></p>}
        {!running && !past && <p className="text-small text-muted">{x.budget > 0 ? <>{t('الميزانية المطلوبة ', 'Budget requested ')}<Money v={x.budget} className="text-[16px] text-ink" /></> : t('لم تُكتب الميزانية بعد', 'No budget written yet')}</p>}
      </td>
      <td className="mt-2 text-small md:col-start-4 md:row-start-1 md:mt-0">
        {x.views > 0 ? <span className={cx('inline-flex items-baseline gap-x-1.5 md:max-xl:flex-wrap', past && 'text-muted')}><Count v={x.views} className="text-[17px] xl:text-[19px]" /><span className="text-micro text-muted xl:sr-only">{t('مشاهدة', 'views')}</span><span className="ms-3 text-micro text-muted md:ms-0 md:block md:basis-full xl:hidden">{t('الألف بـ ', 'per 1,000: ')}<Money v={actualCpm(x.spent, x.views)} /></span></span>
          : <span className="text-muted">{x.status !== 'draft' ? t('لم تبدأ بعد', 'Not started') : lacksSource(x) ? t('ينقصها المحتوى', 'No footage yet') : t('لم تُرسل بعد', 'Not sent yet')}</span>}
      </td>
      <td className="hidden xl:table-cell">{x.views > 0 ? <span className={past ? 'text-muted' : ''}><Money v={actualCpm(x.spent, x.views)} className="text-[17px]" /></span> : <span className="text-muted" aria-label={t('لا رقم بعد', 'No figure yet')}>–</span>}</td>
      <td className={cx('col-start-2 mt-0.5 text-small whitespace-nowrap text-muted md:max-xl:col-start-4 md:max-xl:row-start-2 xl:mt-0', x.dates === 'none' && x.status === 'draft' && 'max-xl:hidden')}>
        {x.dates === 'none' ? (x.status !== 'draft' && x.form ? <>{t('البداية: ', 'Start: ')}{startText(x.form.start, t)}</> : t('لم تُحدَّد بعد', 'Not set yet')) : span(x.startsAt, x.endsAt)}
        {x.dates === 'asked' && <span className="block text-micro">{t('مطلوبة، لم تُعتمد', 'Asked for, not agreed')}</span>}
        {x.settledAt && <span className="block text-micro">{t('سُوّيت ', 'Settled ')}{formatDay(x.settledAt, lang)}</span>}
      </td>
      <td className="absolute end-2 top-1.5 xl:static xl:pe-3!">
        <Pop end label={t(`إجراءات «${x.name.ar}»`, `Actions for “${x.name.en}”`)} width="w-60" buttonClass="relative z-10 grid size-11 place-items-center rounded-control text-muted transition-colors hover:bg-line-soft hover:text-ink xl:size-9" button={<Icon name="more" size={20} />}>
          {(close) => {
            const item = (icon: Parameters<typeof Icon>[0]['name'], label: string, run: () => void) => <button type="button" className={popItem} onClick={() => { close(); run(); }}><Icon name={icon} size={18} className="text-muted" />{label}</button>;
            return <>
              {item(x.status === 'draft' ? 'edit' : 'eye', x.status === 'draft' ? t('أكمل المسودة', 'Finish the draft') : x.status === 'review' ? t('ما أرسلته', 'What you sent') : t('افتح الحملة', 'Open campaign'), onOpen)}
              {running && item('clip', t('مقاطع الحملة', 'Campaign clips'), goClips)}
              {(running || past) && item('chart', t('تقرير الحملة', 'Campaign report'), goReport)}
              {running && (pausing ? <p className="px-2.5 py-2 text-micro text-muted">{t('وصل طلب الإيقاف إلى الوكالة. تبقى الحملة نشطة حتى تردّ.', 'The agency has your pause request. The campaign stays active until it answers.')}</p> : item('pause', t('اطلب إيقافها مؤقتاً', 'Ask for a pause'), onPause))}
            </>;
          }}
        </Pop>
      </td>
    </tr>
  );
}

/** What a client sees while the agency has the request: where it stands, then everything they sent. */
function Request({ c }: { c: Mine }) {
  const { t, lang } = useApp();
  const span = useDays();
  const f = formOf(c, lang === 'en');
  const steps: ReactNode[] = [<>{t('أرسلتَ الطلب', 'You sent the request')}{c.sentAt && <span className="text-micro">{t('، ', ', ')}{formatDay(c.sentAt, lang)}</span>}</>, t('تراجعه الوكالة وتحدّد الشروط', 'The agency reviews it and sets the terms'), t('تموّل أنت الحملة', 'You fund the campaign'), t('تبدأ الحملة في تاريخها', 'The campaign starts on its date')];
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-4">
        <CampaignStill c={c} className="h-32 w-[72px]" />
        <ol className="min-w-0 flex-1">
          {steps.map((x, i) => (
            <li key={i} aria-current={i === 1 ? 'step' : undefined} className="relative flex items-center gap-3 pb-3.5 text-small last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:start-[10px] [&:not(:last-child)]:before:top-6 [&:not(:last-child)]:before:h-[calc(100%-26px)] [&:not(:last-child)]:before:w-px [&:not(:last-child)]:before:bg-line">
              <span className={cx('grid size-[21px] shrink-0 place-items-center rounded-full', i === 0 ? 'bg-ok-bg text-ok-fg' : i === 1 ? 'bg-blue-600 text-surface' : 'ring-1 ring-inset ring-line')}>{i === 0 ? <Icon name="check" size={13} /> : <span className="fig text-[11px]">{i + 1}</span>}</span>
              <span className={i === 1 ? 'font-semibold' : 'text-muted'}>{x}</span>
            </li>
          ))}
        </ol>
      </div>
      {/* Focusable, so the keyboard can scroll the dialog: nothing else in it takes focus. */}
      {f && <section tabIndex={0} aria-label={t('ما أرسلته', 'What you sent')} className="border-t border-line pt-4">
        <RequestFacts f={f} budget={c.budget} start={c.dates === 'asked' ? <>{span(c.startsAt, c.endsAt)}<span className="block text-micro text-muted">{t('مطلوبة، لم تُعتمد', 'Asked for, not agreed')}</span></> : undefined} />
      </section>}
    </div>
  );
}

function PauseDialog({ c, onClose }: { c: Mine | null; onClose: () => void }) {
  const { t, p } = useApp();
  const { pauseAsked } = useStore();
  const demo = useDemoAction();
  const [why, setWhy] = useState('');
  const [tried, setTried] = useState(false);
  const send = () => {
    setTried(true);
    if (!c || !why.trim()) return;
    set({ pauseAsked: [...pauseAsked, c.id] });
    setWhy(''); setTried(false); onClose();
    demo('وصل طلبك إلى الوكالة.', 'Your request reached the agency.');
  };
  return (
    <Dialog open={!!c} onClose={onClose} title={t('طلب إيقاف الحملة مؤقتاً', 'Ask for a pause')} footer={<><Button v="secondary" onClick={onClose}>{t('تراجع', 'Go back')}</Button><Button onClick={send}>{t('أرسل الطلب', 'Send request')}</Button></>}>
      {c && <div className="grid gap-4">
        <p className="text-small">{t(`تبقى «${p(c.name)}» نشطة حتى تردّ الوكالة. إن أُوقفت توقّف تسليم مقاطع جديدة، وتستمر مراجعة ما سُلّم واحتسابه.`, `“${p(c.name)}” stays active until the agency answers. If it is paused, no new clips can be submitted, while review and counting continue for clips already submitted.`)}</p>
        <Field label={t('سبب الطلب', 'Reason')} hint={t('تقرؤه الوكالة.', 'The agency reads it.')} error={tried && !why.trim() ? t('اكتب السبب.', 'Write the reason.') : undefined}>{(a) => <Textarea {...a} data-autofocus value={why} onChange={(e) => setWhy(e.target.value)} />}</Field>
      </div>}
    </Dialog>
  );
}
