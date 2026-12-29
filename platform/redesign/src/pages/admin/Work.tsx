import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { clip, formatDay, type Pair } from '@/data/demo';
import type { IconName } from '@/ui/icons';
import { Icon } from '@/ui/icons';
import { BudgetBar, Button, Count, cx, DemoTag, Empty, Field, Money, Percent, SourceTag, Tag, Textarea, useDemoAction } from '@/ui/kit';
import { ClipThumb } from '@/video/viewer';
import { CLIENT_ACCOUNTS } from './books';
import { findCampaign, leftOf, QUEUE_TYPES, reviewClips, TARGET, usedShare, type QueueItem, type QueueType } from './nav';
import { hoursAgo, NOW } from './records';
import { Age, aim, counted, DataTable, Drawer, Facts, FilterBar, Handle, Kpi, KeyHelp, Thumb, ThumbIcon, useHotkeys, useMedia, usePhone, type Column, type Forms } from './shared';
import { approveReading, assign, readingAdds, sendReply, settleFlag, useAdmin, type AuditRow } from './store';

const TYPE: Record<QueueType, { many: Pair; one: Pair; icon: IconName; act: Pair }> = {
  review: { many: { ar: 'مقاطع', en: 'Clips' }, one: { ar: 'مقطع للمراجعة', en: 'Clip to review' }, icon: 'clip', act: { ar: 'راجع', en: 'Review' } },
  views: { many: { ar: 'قراءات', en: 'Readings' }, one: { ar: 'قراءة مشاهدات', en: 'View reading' }, icon: 'eye', act: { ar: 'راجع القراءة', en: 'Check reading' } },
  appeals: { many: { ar: 'اعتراضات', en: 'Appeals' }, one: { ar: 'اعتراض', en: 'Appeal' }, icon: 'scale', act: { ar: 'اقرأ الاعتراض', en: 'Read appeal' } },
  flags: { many: { ar: 'بلاغات', en: 'Flags' }, one: { ar: 'بلاغ', en: 'Flag' }, icon: 'flag', act: { ar: 'افحص', en: 'Look into it' } },
  withdrawals: { many: { ar: 'سحوبات', en: 'Withdrawals' }, one: { ar: 'سحب', en: 'Withdrawal' }, icon: 'wallet', act: { ar: 'افتح الطلب', en: 'Open request' } },
  campaigns: { many: { ar: 'حملات', en: 'Campaigns' }, one: { ar: 'حملة', en: 'Campaign' }, icon: 'megaphone', act: { ar: 'افتح الحملة', en: 'Open campaign' } },
  applicants: { many: { ar: 'انضمام', en: 'Applicants' }, one: { ar: 'كليبر جديد', en: 'New clipper' }, icon: 'users', act: { ar: 'راجع الطلب', en: 'Review' } },
  requests: { many: { ar: 'طلبات', en: 'Requests' }, one: { ar: 'عميل محتمل', en: 'Possible client' }, icon: 'inbox', act: { ar: 'ردّ', en: 'Reply' } },
  support: { many: { ar: 'دعم', en: 'Support' }, one: { ar: 'رسالة دعم', en: 'Support message' }, icon: 'support', act: { ar: 'ردّ', en: 'Reply' } },
};
const ITEMS: Forms = { one: 'عنصر واحد', two: 'عنصران', few: 'عناصر', many: 'عنصراً', other: 'عنصر', en: ['item', 'items'] };
/** The team, as in the audit log. Assigning changes who follows an item, never a decision. */
const TEAM: Pair[] = [{ ar: 'سارة', en: 'Sara' }, { ar: 'فيصل', en: 'Faisal' }, { ar: 'هند', en: 'Hind' }];
const PAGE_OF: Partial<Record<QueueType, string>> = { review: 'review', appeals: 'appeals', withdrawals: 'withdrawals', campaigns: 'campaigns', applicants: 'clippers' };
const urgency = (x: QueueItem) => x.hours / TARGET[x.type];
const isLate = (x: QueueItem) => urgency(x) > 1;

export function Work() {
  const { t, p, lang, go } = useApp();
  const act = useDemoAction();
  const phone = usePhone();
  /* Below 1440px the page scrolls as one, so the queue stops after the most pressing rows. */
  const short = useMedia('(max-width: 89.99rem)');
  const { open, counts, assigned, liveCampaigns } = useAdmin();
  const [filter, setFilter] = useState<QueueType | 'all' | 'late'>('all');
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [peek, setPeek] = useState<QueueItem | null>(null);
  const [all, setAll] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const queue = [...open].sort((a, b) => urgency(b) - urgency(a));
  const late = queue.filter(isLate);
  const shown = filter === 'all' ? queue : filter === 'late' ? late : queue.filter((x) => x.type === filter);
  const rows = short && !all ? shown.slice(0, phone ? 9 : 10) : shown;
  useEffect(() => { if (filter !== 'all' && !shown.length) setFilter('all'); }, [filter, shown.length]);
  const chosen = shown.filter((x) => picked.has(x.id));
  const onlyReadings = chosen.length > 0 && chosen.every((x) => x.type === 'views');

  const run = (x: QueueItem) => {
    const page = PAGE_OF[x.type];
    if (!page) { setPeek(x); return; }
    aim(x.id);
    go('admin', page);
  };
  const done = (said: Pair) => { setPeek(null); act(`${said.ar}.`, `${said.en}.`); };
  const give = (who: Pair) => {
    const n = chosen.length;
    assign(chosen.map((x) => x.id), who.en);
    setPicked(new Set());
    act(`أُسند ${counted(n, ITEMS, 'ar')} إلى ${who.ar}.`, `Assigned ${counted(n, ITEMS, 'en')} to ${who.en}.`);
  };
  const move = (d: number) => (e: KeyboardEvent) => {
    const goes = [...(box.current?.querySelectorAll<HTMLElement>('[data-go]') ?? [])];
    if (!goes.length) return;
    e.preventDefault();
    const row = document.activeElement?.closest('tr');
    const at = goes.findIndex((g) => g.closest('tr') === row);
    const next = goes[at < 0 ? 0 : Math.max(0, Math.min(goes.length - 1, at + d))]!;
    next.focus({ preventScroll: true });
    next.closest('tr')?.scrollIntoView({ block: 'nearest' });
  };
  useHotkeys({ KeyJ: move(1), ArrowDown: move(1), KeyK: move(-1), ArrowUp: move(-1), KeyX: () => { const id = document.activeElement?.closest<HTMLElement>('tr[data-row]')?.dataset.row; if (id) setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }); } }, !phone);

  const who = (x: QueueItem) => (typeof x.who === 'string' ? <Handle>{x.who}</Handle> : p(x.who));
  const why = (x: QueueItem) => <>{x.reading && <><span className="fig text-ink">+<Count v={x.reading.next - x.reading.now} /></span> </>}{p(x.why)}{x.amount !== undefined && <> <span className="text-ink"><Money v={x.amount} /></span></>}</>;
  const owner = (x: QueueItem) => TEAM.find((m) => m.en === assigned[x.id]);
  const columns: Column<QueueItem>[] = [
    { key: 'what', head: t('ما ينتظر', 'What is waiting'), primary: true, width: '30%', cell: (x) => (
      <span className="flex items-center gap-3">{x.media ? <Thumb media={x.media} /> : <ThumbIcon icon={TYPE[x.type].icon} />}<span className="min-w-0 leading-snug"><span className="line-clamp-1 font-semibold">{p(x.title)}</span><span className="block text-micro text-muted">{p(TYPE[x.type].one)}</span></span></span>
    ) },
    { key: 'who', head: t('المعني', 'Who'), cell: (x) => <span className="block leading-snug"><span className="line-clamp-1">{who(x)}</span>{owner(x) && <span className="block text-micro text-blue-700">{t(`مع ${owner(x)!.ar}`, `With ${owner(x)!.en}`)}</span>}</span> },
    { key: 'why', head: t('السبب', 'Why'), cell: (x) => <span className="text-muted">{why(x)}</span> },
    { key: 'wait', head: t('ينتظر منذ', 'Waiting'), width: '104px', sort: (x) => x.hours, cell: (x) => <Age hours={x.hours} target={TARGET[x.type]} /> },
    { key: 'go', head: t('الإجراء', 'Action'), srHead: true, align: 'end', width: '116px', cell: (x) => (
      <button type="button" data-go onClick={() => run(x)} className="inline-flex h-8 w-full items-center justify-center whitespace-nowrap rounded-[8px] px-2 text-small font-semibold text-blue-700 ring-1 ring-inset ring-line transition-colors duration-100 group-hover/row:bg-blue-600 group-hover/row:text-surface group-hover/row:ring-blue-600 focus-visible:bg-blue-600 focus-visible:text-surface">{p(TYPE[x.type].act)}<span className="sr-only">: {p(x.title)}</span></button>
    ) },
  ];
  const today = reviewClips.filter((x) => x.hours <= 14).length;

  return (
    <div className="wide:-mb-13 wide:flex wide:h-[calc(100svh-var(--bar)-44px)] wide:min-h-[600px] wide:flex-col">
      <header className="mb-3 flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="d-2">{t('العمل الآن', 'Work now')}</h1><DemoTag className="text-muted" />
        <KeyHelp className="ms-auto" keys={[{ k: ['J', 'K'], label: t('التالي، السابق', 'Next, previous') }, { k: ['Enter'], label: t('افتح', 'Open') }, { k: ['X'], label: t('حدّد', 'Select') }, { k: ['Esc'], label: t('أغلق التفاصيل', 'Close details') }]} />
      </header>
      <Kpi label={t('أرقام اليوم', 'Today in figures')} className="mb-4 shrink-0" items={[
        { key: 'open', label: t('ينتظر إجراءً', 'Awaiting action'), value: <Count v={open.length} /> },
        { key: 'late', label: t('تجاوز وقته', 'Past its target'), value: <Count v={late.length} />, alert: late.length > 0 },
        { key: 'new', label: t('مقاطع وصلت اليوم', 'Clips in today'), value: <Count v={today} /> },
        { key: 'avg', label: t('متوسط زمن القرار', 'Average time to decide'), note: t('هذا الأسبوع', 'this week'), value: <><span className="fig">11</span> <span className="text-small font-medium">{t('ساعة', 'hours')}</span></>, wideOnly: true },
        { key: 'views', label: t('مشاهدات معتمدة', 'Approved views'), note: t('كل الحملات', 'all campaigns'), value: <Count v={liveCampaigns.reduce((s, x) => s + x.views, 0)} />, wideOnly: true },
      ]} />
      <div className="grid gap-x-6 gap-y-7 wide:min-h-0 wide:flex-1 wide:gap-x-5 wide:grid-cols-[minmax(0,1fr)_264px]">
        <section aria-label={t('قائمة العمل', 'Work queue')} ref={box} className="flex min-w-0 flex-col overflow-hidden bg-surface max-md:-mx-4 max-md:border-y max-md:border-line md:rounded-card md:ring-1 md:ring-line wide:max-h-full wide:min-h-0 wide:self-start">
          <div className="flex min-h-13 shrink-0 items-center border-b border-line-soft px-4 py-2 md:px-3">
            {chosen.length ? (
              <div className="flex w-full animate-fade flex-wrap items-center gap-x-3 gap-y-2 text-small" role="group" aria-label={t('إجراء جماعي', 'Batch action')}>
                <span className="font-semibold">{t(`حُدّد ${counted(chosen.length, ITEMS, 'ar')}`, `${counted(chosen.length, ITEMS, 'en')} selected`)}</span>
                <span className="text-micro text-muted">{onlyReadings ? t('تُراجع القراءات واحدة واحدة، مع إثباتها', 'Readings are checked one by one, with their proof') : t('القرارات والدفعات تُتخذ واحداً واحداً', 'Decisions and payments are made one by one')}</span>
                <span className="ms-auto flex items-center gap-1"><span className="text-muted">{t('أسند إلى', 'Assign to')}</span>{TEAM.map((m) => <button key={m.en} type="button" onClick={() => give(m)} className="h-8 rounded-[8px] px-2.5 font-semibold text-blue-700 hover:bg-blue-100">{p(m)}</button>)}</span>
                <button type="button" onClick={() => setPicked(new Set())} className="h-8 rounded-[8px] px-2.5 text-muted hover:bg-line-soft">{t('ألغِ التحديد', 'Clear')}</button>
              </div>
            ) : (
              <FilterBar label={t('النوع', 'Type')} value={filter} onChange={(v) => { setFilter(v); setAll(false); }} tight={lang === 'en'} className="w-full"
                options={[{ v: 'all' as const, label: t('الكل', 'All'), count: queue.length }, ...(late.length ? [{ v: 'late' as const, label: t('متأخر', 'Late'), count: late.length }] : []), ...QUEUE_TYPES.filter((k) => counts[k]).map((k) => ({ v: k, label: p(TYPE[k].many), count: counts[k] }))]} />
            )}
          </div>
          <div className="relative wide:min-h-0 wide:flex-1 wide:overflow-y-auto">
            <DataTable rows={rows} columns={columns} rowKey={(x) => x.id} caption={t('ما ينتظر إجراءً، الأقرب إلى تجاوز وقته أولاً', 'What awaits action, closest to its target first')} stickyHead onRow={run} activeKey={peek?.id ?? null}
              selection={{ selected: picked, onChange: setPicked, label: (x) => t(`حدّد: ${x.title.ar}`, `Select: ${x.title.en}`) }}
              empty={<Empty icon="check" title={t('لا شيء ينتظرك الآن', 'Nothing waits for you now')} body={t('ما يصل جديداً يظهر هنا.', 'Whatever comes in appears here.')} />}
              renderCard={(x, openRow) => (
                <button type="button" onClick={openRow} className="flex w-full items-center gap-3 px-4 py-2.5 text-start active:bg-line-soft">
                  {x.media ? <Thumb media={x.media} className="h-14 w-10" /> : <ThumbIcon icon={TYPE[x.type].icon} className="h-14 w-10" />}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3"><span className="truncate text-small font-semibold">{p(x.title)}</span><Age hours={x.hours} target={TARGET[x.type]} bar={false} className="shrink-0" /></span>
                    <span className="block truncate text-micro text-muted">{p(TYPE[x.type].one)}، {who(x)}</span>
                    <span className="block truncate text-micro text-muted">{why(x)}</span>
                  </span>
                  <Icon name="chevron" size={16} className="text-muted" />
                </button>
              )} />
            {short && shown.length > rows.length && <button type="button" onClick={() => setAll(true)} className="h-12 w-full border-t border-line-soft text-small font-semibold text-blue-700">{t(`اعرض الباقي (${shown.length - rows.length})`, `Show the rest (${shown.length - rows.length})`)}</button>}
          </div>
        </section>
        <Side />
      </div>
      <Peek x={peek} onClose={() => setPeek(null)} onOpen={setPeek} onDone={done} lang={lang} />
    </div>
  );
}

/* ── The narrow column: money, budgets, what just happened ───────────────── */
function Side() {
  const { t, p, href, lang } = useApp();
  const { audit, balances: b, liveCampaigns } = useAdmin();
  const close = liveCampaigns.filter((c) => c.status === 'active' && usedShare(c) >= 70).sort((x, y) => usedShare(y) - usedShare(x));
  /* The same rows as the audit log, each as one sentence. */
  const log = audit.filter((x) => x.line).slice(0, 6);
  const when = (x: AuditRow) => (x.fresh ? t('الآن', 'Now') : x.at.startsWith(NOW.slice(0, 10)) ? x.at.slice(11) : x.at.startsWith('2026-12-23') ? t('أمس', 'Yest.') : formatDay(x.at.slice(0, 10), lang));
  return (
    <aside aria-label={t('ملخص اليوم', 'Today at a glance')} className="grid content-start gap-6 md:max-wide:grid-cols-3 wide:grid-cols-[minmax(0,1fr)] wide:min-h-0 wide:overflow-y-auto">
      <section>
        <SideHead title={t('المال الآن', 'Money now')} tag={<Tag className="text-muted">{t('محاكاة', 'Simulated')}</Tag>} href={href('admin', 'ledger')} link={t('الدفتر', 'Ledger')} />
        <dl className="divide-y divide-line border-y border-line">
          {([[t('مستحق للكليبرز', 'Owed to clippers'), b.clipper_pending + b.clipper_available], [t('محجوز لطلبات السحب', 'Held for withdrawals'), b.clipper_withdrawing], [t('أموال العملاء المحفوظة', 'Client funds held'), CLIENT_ACCOUNTS.reduce((sum, k) => sum + b[k], 0)]] as const).map(([l, v]) => (
            <div key={l} className="flex items-baseline justify-between gap-2 py-2"><dt className="text-small text-muted">{l}</dt><dd className="shrink-0 whitespace-nowrap text-small"><Money v={v} className="text-[16px] wide:text-[17px]" /></dd></div>
          ))}
        </dl>
      </section>
      <section>
        <SideHead title={t('ميزانيات تقترب من النفاد', 'Budgets running out')} href={href('admin', 'campaigns')} link={t('الحملات', 'Campaigns')} />
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3.5 border-t border-line pt-3">
          {close.map((c) => (
            <li key={c.id}><a href={href('admin', 'campaigns')} onClick={() => aim(c.id)} className="group flex gap-3 rounded-[8px]">
              <Thumb media={c.media} className="h-14 w-[34px]" />
              <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2 text-small"><span className="line-clamp-2 leading-snug font-semibold group-hover:underline">{p(c.name)}</span><Percent v={usedShare(c)} className={cx('text-[15px]', usedShare(c) >= 85 && 'text-no-fg')} /></span>
                <BudgetBar spent={c.spent} reserved={c.reserved} budget={c.budget} className="my-1.5 !h-1.5" />
                <span className="block text-micro text-muted">{t('بقي', 'Left')} <span className="text-ink"><Money v={leftOf(c)} /></span>{t('، تنتهي', ', ends')} {formatDay(c.endsAt, lang)}</span></span>
            </a></li>
          ))}
        </ul>
      </section>
      <section>
        <SideHead title={t('آخر النشاط', 'Latest activity')} href={href('admin', 'audit')} link={t('السجل', 'Audit log')} />
        <ol className="border-t border-line">
          {log.map((x) => <li key={x.id} className="flex gap-2.5 border-b border-line-soft py-1.5 text-small leading-snug last:border-0"><span className="w-10 shrink-0 pt-px text-micro text-muted">{/^\d\d:/.test(when(x)) ? <span className="fig !font-bold">{when(x)}</span> : when(x)}</span><span className="min-w-0">{p(x.line!)}</span></li>)}
        </ol>
      </section>
    </aside>
  );
}
function SideHead({ title, tag, href, link }: { title: string; tag?: ReactNode; href: string; link: string }) {
  return <div className="mb-2 flex min-h-6 items-center gap-2"><h2 className="text-small font-semibold">{title}</h2>{tag}<a href={href} className="-my-1 ms-auto inline-flex min-h-7 items-center text-micro font-semibold text-blue-700 hover:underline">{link}</a></div>;
}

/* ── Short jobs finished in place: a reading, a flag, a reply ────────────── */
function Peek({ x, onClose, onOpen, onDone, lang }: { x: QueueItem | null; onClose: () => void; onOpen: (x: QueueItem) => void; onDone: (said: Pair) => void; lang: 'ar' | 'en' }) {
  const { t, p } = useApp();
  const { open } = useAdmin();
  if (!x) return null;
  const name = typeof x.who === 'string' ? <Handle>{x.who}</Handle> : p(x.who);
  const src = x.clip ? clip(x.clip) : null;
  const head = (
    <div className="flex items-center gap-3">
      {src ? <ClipThumb x={src} audience="agency" glyph="sm" className="w-11" /> : x.media ? <Thumb media={x.media} className="h-[78px] w-11" /> : null}
      <div className="min-w-0"><p className="text-micro text-muted">{p(TYPE[x.type].one)}</p><p className="d-4 truncate">{p(x.title)}</p><p className="text-small text-muted">{name}</p></div>
    </div>
  );
  if (x.reading) {
    const flag = open.find((y) => y.id === x.reading!.heldBy);
    return (
      <Drawer id={x.id} open onClose={onClose} title={p(x.title)} head={head} footer={flag
        ? <Button icon="flag" className="flex-1" onClick={() => onOpen(flag)}>{t('افتح البلاغ', 'Open the flag')}</Button>
        : <Button icon="check" className="flex-1" onClick={() => { approveReading(x); onDone({ ar: `اعتُمدت قراءة مقطع \u2066${x.who as string}\u2069`, en: `Approved the reading for ${x.who as string}` }); }}>{t('اعتمد القراءة', 'Approve reading')}</Button>}>
        <dl className="grid grid-cols-2 border-b border-line-soft pb-4">
          <div><dt className="text-micro text-muted">{t('القراءة الجديدة', 'New reading')}</dt><dd className="mt-1"><Count v={x.reading.next} className="text-[28px]" /></dd></div>
          <div className="border-s border-line-soft ps-4"><dt className="text-micro text-muted">{t('المعتمد الآن', 'Approved now')}</dt><dd className="mt-1 text-muted"><Count v={x.reading.now} className="text-[28px]" /></dd></div>
        </dl>
        <Facts rows={[
          [t('الفرق', 'Difference'), <span key="d" className="fig">+<Count v={x.reading.next - x.reading.now} /></span>],
          [t('مصدرها', 'Source'), <SourceTag key="s" source={x.reading.source} at={hoursAgo(x.hours)} className="!text-small" />],
          x.reading.source === 'manual' && [t('أدخلتها', 'Entered by'), t('سارة، وصورة الإثبات مرفقة', 'Sara, with a screenshot attached')],
          [t('الحملة', 'Campaign'), p(findCampaign(x.camp!).name)],
          [t('تضيف إلى المكافأة', 'Adds to the reward'), <Money key="m" v={readingAdds(x)} sim />],
        ]} />
        <p className="mt-3 text-micro text-muted">{flag ? t('قراءات المنصة تُعتمد تلقائياً، إلا ما أوقفه بلاغ مفتوح. احسم البلاغ أولاً.', 'Platform readings are approved automatically, unless an open flag holds them. Settle the flag first.') : t('تُحتسب المشاهدات بعد اعتماد القراءة فقط.', 'Views count only once a reading is approved.')}</p>
      </Drawer>
    );
  }
  return <Answer key={x.id} x={x} head={head} onClose={onClose} onDone={onDone} lang={lang} />;
}
function Answer({ x, head, onClose, onDone, lang }: { x: QueueItem; head: ReactNode; onClose: () => void; onDone: (said: Pair) => void; lang: 'ar' | 'en' }) {
  const { t, p } = useApp();
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const flag = x.type === 'flags';
  const by: Pair = typeof x.who === 'string' ? { ar: `\u2066${x.who}\u2069`, en: x.who } : x.who;
  const send = (write: (note: string) => void, said: Pair) => { setTried(true); if (text.trim().length >= 3) { write(text.trim()); onDone(said); } };
  const error = tried && text.trim().length < 3 ? (flag ? t('اكتب ما وجدته.', 'Write what you found.') : t('اكتب الرد.', 'Write the reply.')) : undefined;
  return (
    <Drawer id={x.id} open onClose={onClose} title={p(x.title)} head={head} footer={flag
      ? <><Button className="flex-1" v="secondary" onClick={() => send((n) => settleFlag(x, false, n), { ar: `أُغلق بلاغ ${by.ar} بلا مخالفة`, en: `Closed the flag on ${by.en}, no violation` })}>{t('أغلقه بلا مخالفة', 'Close, no violation')}</Button><Button className="flex-1" v="danger" onClick={() => send((n) => settleFlag(x, true, n), { ar: `أُكّدت مخالفة ${by.ar}`, en: `Confirmed the violation by ${by.en}` })}>{t('أكّد المخالفة', 'Confirm violation')}</Button></>
      : <Button className="flex-1" onClick={() => send(() => sendReply(x), { ar: `أُرسل الرد إلى ${by.ar}`, en: `Replied to ${by.en}` })}>{t('أرسل الرد', 'Send reply')}</Button>}>
      <p className="mb-1 flex justify-between text-micro text-muted"><span>{flag ? t('ما رصده النظام', 'What the system saw') : t('الرسالة', 'Message')}</span><Age hours={x.hours} target={TARGET[x.type]} bar={false} /></p>
      <p className="border-s-2 border-line ps-3 text-[15px] leading-relaxed">{x.message && p(x.message)}</p>
      <div className="mt-5"><Field label={flag ? t('ملاحظة القرار', 'Decision note') : t('الرد', 'Reply')} hint={flag ? t('تُحفظ مع القرار ويقرؤها فريق الوكالة.', 'Kept with the decision and read by the agency’s team.') : t('يصل باسم الوكالة.', 'Sent in the agency’s name.')} error={error}>{(ids) => <Textarea {...ids} lang={lang} rows={5} value={text} onChange={(e) => setText(e.target.value)} />}</Field></div>
      {flag && <p className="mt-4 text-micro text-muted">{t('ما دام البلاغ مفتوحاً لا تُتاح مكافأة المقطع. ولا يتحرك أي مبلغ بالتأكيد وحده.', 'The clip’s reward is not released while the flag is open. Confirming alone moves no money.')}</p>}
    </Drawer>
  );
}
