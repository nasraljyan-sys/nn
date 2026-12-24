import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { clips, formatDay, PLATFORM, type CampaignStatus } from '@/data/demo';
import { actualCpm, formatAmount, formatCount, parseAmountToHalalas, rewardFor, viewsCovered } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Badge, BudgetBar, Button, buttonClass, CampaignStatusBadge, Count, cx, Empty, Field, Input, Money, Percent, Tag, useDemoAction } from '@/ui/kit';
import { ClipThumb } from '@/video/viewer';
import { allCampaigns, leftOf, reviewClips, SETTLED_AT, unfunded, usedShare, waiting as asks } from './nav';
import { aim, CLIPS, counted, DataTable, Drawer, DrawerTitle, Facts, FilterBar, ReasonForm, Sums, TableBox, takeAim, Thumb, type Column } from './shared';
import { keepRunning, moveCampaign, setTerms, useAdmin, type LiveCampaign, type Terms } from './store';

type Status = CampaignStatus | 'approved';
type Filter = 'all' | Status;
const RANK: Record<Status, number> = { review: 0, approved: 1, active: 2, paused: 3, draft: 4, settled: 5 };
const statusOf = (x: LiveCampaign): Status => (x.approved ? 'approved' : x.status);
/** The shared badge, plus the one step only the agency sees: approved, and waiting for its funding. */
export function StatusBadge({ x, className }: { x: LiveCampaign; className?: string }) {
  const { t } = useApp();
  return x.approved ? <Badge tone="ok" className={className}>{t('معتمدة', 'Approved')}</Badge> : <CampaignStatusBadge s={x.status} className={className} />;
}
const sum = (rows: LiveCampaign[], f: (x: LiveCampaign) => number) => rows.reduce((s, x) => s + f(x), 0);
const amount = (v: number) => <span className="fig text-[15px]">{formatAmount(v)}</span>;

export function Campaigns() {
  const { t, p, lang } = useApp();
  const { isDone, open: queue, liveCampaigns: all } = useAdmin();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(() => { const id = takeAim(); return asks.find((x) => x.id === id)?.camp ?? (allCampaigns.some((x) => x.id === id) ? id : null); });
  const waiting = (x: LiveCampaign) => reviewClips.filter((r) => r.campaign === x.id && !isDone(r.id));
  /** What a person has to answer on this campaign, in a few words. */
  const ask = (x: LiveCampaign) => (x.approved ? t('تنتظر تمويل العميل', 'Awaits the client’s funding') : !queue.some((i) => i.type === 'campaigns' && i.camp === x.id) ? null : x.status === 'active' ? t('طلب العميل إيقافها', 'Client asked to pause') : t('تنتظر الشروط والاعتماد', 'Awaits terms and approval'));
  const needle = q.trim().toLowerCase();
  const rows = all
    .filter((x) => (filter === 'all' || statusOf(x) === filter) && (!needle || [x.name.ar, x.name.en, x.client.ar, x.client.en].some((s) => s.toLowerCase().includes(needle))))
    .sort((a, b) => Number(!!ask(b)) - Number(!!ask(a)) || RANK[statusOf(a)] - RANK[statusOf(b)] || usedShare(b) - usedShare(a));
  const count = (s: Status) => all.filter((x) => statusOf(x) === s).length;
  const current = all.find((x) => x.id === sel) ?? null;
  const share = (x: LiveCampaign) => (unfunded(x) ? <span className="text-small text-muted">{t('لم تُموَّل', 'Not funded')}</span> : (
    <span className="flex items-center gap-2.5"><BudgetBar spent={x.spent} reserved={x.reserved} budget={x.budget} className="!h-2 min-w-20 flex-1" /><Percent v={usedShare(x)} className={cx('w-9 text-end text-[14px]', usedShare(x) >= 85 && x.status === 'active' && 'text-no-fg')} /></span>
  ));
  const columns: Column<LiveCampaign>[] = [
    { key: 'name', head: t('الحملة', 'Campaign'), primary: true, width: '25%', sort: (x) => p(x.name), cell: (x) => <span className="flex items-center gap-3"><Thumb media={x.media} className="h-16 w-9" /><span className="min-w-0 leading-snug"><span className="line-clamp-2 font-semibold">{p(x.name)}</span><span className="block text-micro text-muted">{p(x.client)}</span></span></span> },
    { key: 'status', head: t('الحالة', 'Status'), cell: (x) => <span className="grid justify-items-start gap-0.5"><StatusBadge x={x} className="!h-5" />{ask(x) && <span className="whitespace-nowrap text-micro font-semibold text-wait-fg">{ask(x)}</span>}</span> },
    { key: 'used', head: t('مصروف ومحجوز', 'Spent and held'), width: '17%', sort: usedShare, cell: share },
    { key: 'left', head: t('المتبقي، ر.س', 'Left, SAR'), align: 'num', sort: leftOf, cell: (x) => (unfunded(x) || x.status === 'settled' ? <None /> : amount(leftOf(x))), total: (r) => amount(sum(r, leftOf)) },
    { key: 'views', head: t('المشاهدات', 'Views'), align: 'num', sort: (x) => x.views, cell: (x) => (unfunded(x) ? <None /> : <Count v={x.views} className="text-[15px]" />), total: (r) => <Count v={sum(r, (x) => x.views)} className="text-[15px]" /> },
    { key: 'cpm', head: t('تكلفة الألف', 'Cost per 1,000'), align: 'num', wide: true, sort: (x) => actualCpm(x.spent, x.views), cell: (x) => (x.views ? amount(actualCpm(x.spent, x.views)) : <None />), total: (r) => amount(actualCpm(sum(r, (x) => x.spent), sum(r, (x) => x.views))) },
    { key: 'wait', head: t('للمراجعة', 'To review'), align: 'num', sort: (x) => waiting(x).length, cell: (x) => (waiting(x).length ? <Count v={waiting(x).length} className="text-[15px]" /> : <None />), total: (r) => <Count v={sum(r, (x) => waiting(x).length)} className="text-[15px]" /> },
    { key: 'ends', head: t('تنتهي', 'Ends'), sort: (x) => x.endsAt, cell: (x) => <span className="whitespace-nowrap">{formatDay(x.endsAt, lang)}</span> },
  ];
  return (
    <>
      <ScreenHead title={t('الحملات', 'Campaigns')} actions={<Tag className="mb-1.5 text-muted">{t('المبالغ محاكاة', 'Amounts are simulated')}</Tag>} />
      <FilterBar label={t('الحالة', 'Status')} className="mb-3" value={filter} onChange={setFilter}
        options={[{ v: 'all', label: t('الكل', 'All'), count: all.length }, { v: 'active', label: t('نشطة', 'Active'), count: count('active') }, { v: 'review', label: t('قيد المراجعة', 'Under review'), count: count('review') }, ...(count('paused') ? [{ v: 'paused' as const, label: t('متوقفة', 'Paused'), count: count('paused') }] : []), ...(count('approved') ? [{ v: 'approved' as const, label: t('معتمدة', 'Approved'), count: count('approved') }] : []), { v: 'draft', label: t('مسودة', 'Draft'), count: count('draft') }, { v: 'settled', label: t('مسوّاة', 'Settled'), count: count('settled') }]}
        search={{ value: q, onChange: setQ, placeholder: t('ابحث باسم الحملة أو العميل', 'Search campaign or client') }} />
      <TableBox className="max-md:-mx-4 max-md:rounded-none">
        <DataTable rows={rows} columns={columns} rowKey={(x) => x.id} caption={t('الحملات: ما يحتاج رداً أولاً', 'Campaigns: what needs an answer first')} onRow={(x) => setSel(x.id)} activeKey={sel} stickyHead="page"
          empty={<Empty icon="megaphone" title={t('لا حملات هنا', 'No campaigns here')} body={t('غيّر الحالة أو كلمة البحث.', 'Change the status or the search.')} action={<Button v="secondary" onClick={() => { setFilter('all'); setQ(''); }}>{t('اعرض كل الحملات', 'Show all campaigns')}</Button>} />}
          renderCard={(x, openRow) => (
            <button type="button" onClick={openRow} className="flex w-full gap-3 px-4 py-3 text-start active:bg-line-soft">
              <Thumb media={x.media} className="h-16 w-9" />
              <span className="grid min-w-0 flex-1 gap-1.5">
                <span className="flex items-start justify-between gap-2"><span className="min-w-0 leading-snug"><span className="block truncate text-small font-semibold">{p(x.name)}</span><span className="block text-micro text-muted">{p(x.client)}</span></span><StatusBadge x={x} className="shrink-0" /></span>
                {share(x)}
                <span className="flex flex-wrap justify-between gap-x-3 text-micro text-muted">{ask(x) ? <span className="font-semibold text-wait-fg">{ask(x)}</span> : unfunded(x) ? <span /> : <span>{x.status === 'settled' ? t('مصروف', 'Spent') : t('بقي', 'Left')} <span className="text-ink"><Money v={x.status === 'settled' ? x.spent : leftOf(x)} /></span></span>}<span>{x.status === 'settled' ? t('انتهت', 'Ended') : t('تنتهي', 'Ends')} {formatDay(x.endsAt, lang)}</span></span>
              </span>
            </button>
          )} />
      </TableBox>
      {current && <Detail key={current.id} x={current} waiting={waiting(current).map((r) => r.id)} ask={ask(current)} onClose={() => setSel(null)} />}
    </>
  );
}
const None = () => <span className="text-muted" aria-hidden="true">–</span>;

function Detail({ x, waiting, ask, onClose }: { x: LiveCampaign; waiting: string[]; ask: string | null; onClose: () => void }) {
  const { t, p, lang, href } = useApp();
  const act = useDemoAction();
  const [form, setForm] = useState<'pause' | 'return' | 'terms' | null>(null);
  const shown = clips.filter((c) => c.campaign === x.id && c.status === 'approved').slice(0, 5);
  const pauseAsked = x.status === 'active' && !!ask;
  const pause = (why: string) => { moveCampaign(x, 'paused', why); setForm(null); act('أُوقفت الحملة مؤقتاً.', 'The campaign is paused.'); };
  const keep = () => { keepRunning(x); act('لم يُقبل طلب الإيقاف، والحملة مستمرة.', 'The pause request was declined and the campaign goes on.'); };
  const giveBack = (why: string) => { moveCampaign(x, 'draft', why); setForm(null); act('أُعيدت الحملة إلى العميل بملاحظتك.', 'The campaign went back to the client with your note.'); };
  const approve = (terms: Terms) => { setTerms(x, terms); setForm(null); act('اعتُمدت الحملة بشروطها، وتنتظر تمويل العميل.', 'The campaign is approved with its terms, and awaits the client’s funding.'); };
  let footer: ReactNode;
  if (form === 'pause') footer = <ReasonForm title={t('إيقاف الحملة مؤقتاً', 'Pause the campaign')} label={t('سبب الإيقاف', 'Reason')} hint={t('يقرؤه العميل في لوحته.', 'The client reads it in their dashboard.')} yes={t('أوقفها مؤقتاً', 'Pause it')} onYes={pause} onNo={() => setForm(null)} />;
  else if (form === 'return') footer = <ReasonForm title={t('إعادة الطلب إلى العميل', 'Return it to the client')} label={t('ما المطلوب تعديله؟', 'What should change?')} hint={t('يقرؤه العميل في لوحته.', 'The client reads it in their dashboard.')} yes={t('أعدها إلى العميل', 'Return to client')} onYes={giveBack} onNo={() => setForm(null)} />;
  else if (form === 'terms') footer = <TermsForm budget={x.budget} onYes={approve} onNo={() => setForm(null)} />;
  else if (x.approved) footer = <p className="text-small text-muted">{t('شروطها مثبّتة. تُفتح للكليبرز بعد أن يموّلها العميل.', 'Its terms are fixed. It opens to clippers once the client funds it.')}</p>;
  else if (x.status === 'settled') footer = <p className="text-small text-muted">{t(`سُوّيت في ${formatDay(SETTLED_AT[x.id]!, 'ar')}، وأُقفلت عن أي تعديل.`, `Settled on ${formatDay(SETTLED_AT[x.id]!, 'en')}, and closed to any change.`)}</p>;
  else if (x.status === 'review') footer = <><Button className="flex-1" onClick={() => setForm('terms')}>{t('حدّد الشروط', 'Set the terms')}</Button><Button v="secondary" onClick={() => setForm('return')}>{t('أعدها بملاحظة', 'Return with a note')}</Button></>;
  else if (x.status === 'draft') footer = <p className="text-small text-muted">{t('عند العميل. تصل إليك حين يرسلها للمراجعة.', 'With the client. It reaches you once sent for review.')}</p>;
  else footer = <>{x.id === 'duha' && <a href={href('campaign')} className={buttonClass('primary', 'md', 'flex-1')}>{t('صفحة الحملة', 'Campaign page')}</a>}{x.status === 'active' && !pauseAsked && <Button v="secondary" className="flex-1" onClick={() => setForm('pause')}>{t('أوقفها مؤقتاً', 'Pause')}</Button>}{x.status === 'paused' && <Button v="secondary" className="flex-1" onClick={() => { moveCampaign(x, 'active'); act('استؤنفت الحملة.', 'The campaign is running again.'); }}>{t('استأنفها', 'Resume')}</Button>}</>;
  return (
    <Drawer id={x.id} open onClose={onClose} title={p(x.name)} footer={footer} head={<div className="flex items-center gap-3"><Thumb media={x.media} className="h-[78px] w-11" /><div className="min-w-0"><p className="d-4 truncate">{p(x.name)}</p><p className="mb-1 text-small text-muted">{p(x.client)}</p><StatusBadge x={x} /></div></div>}>
      {pauseAsked && !form && (
        <div className="mb-5 rounded-control bg-wait-bg p-3.5 text-small"><p className="font-semibold text-wait-fg">{t('طلب العميل إيقاف الحملة مؤقتاً', 'The client asked to pause this campaign')}</p><p className="mt-0.5">{t('«نغيّر ملعب المباريات هذا الأسبوع، ونكمل بعده.»', '“We are changing pitches this week and will carry on after.”')}</p>
          <div className="mt-3 flex gap-2"><Button s="sm" onClick={() => setForm('pause')}>{t('أوقفها مؤقتاً', 'Pause it')}</Button><Button s="sm" v="secondary" onClick={keep}>{t('أبقِها نشطة', 'Keep it running')}</Button></div></div>
      )}
      {!unfunded(x) && (
        <section>
          <DrawerTitle>{t('ميزانية المكافآت', 'Rewards budget')} <Money v={x.budget} /></DrawerTitle>
          <BudgetBar spent={x.spent} reserved={x.reserved} budget={x.budget} className="mt-2.5 mb-3" />
          <Sums items={[[t('مصروف', 'Spent'), x.spent, 'bg-blue-600'], [t('محجوز للمراجعة', 'Held'), x.reserved, 'bg-blue-300'], x.status === 'settled' ? [t('يُعاد إلى العميل', 'Goes back'), x.budget - x.spent, 'bg-line'] : [t('المتبقي', 'Left'), leftOf(x), 'bg-line']]} />
        </section>
      )}
      {waiting.length > 0 && <a href={href('admin', 'review')} onClick={() => aim(waiting[0]!)} className="mt-4 flex min-h-11 items-center justify-between rounded-control bg-blue-100 px-3.5 text-small font-semibold text-blue-700 hover:underline"><span>{t(`${counted(waiting.length, CLIPS, 'ar')} بانتظار القرار`, `${counted(waiting.length, CLIPS, 'en')} awaiting a decision`)}</span><span className="inline-flex items-center gap-1">{t('إلى المراجعة', 'Review')}<Icon name="chevron" size={14} /></span></a>}
      {shown.length > 0 && <><DrawerTitle note={t(`${counted(x.accepted, CLIPS, 'ar')} من ${x.submitted}`, `${x.accepted} of ${x.submitted}`)}>{t('المقاطع المقبولة', 'Accepted clips')}</DrawerTitle><ul className="flex gap-1.5">{shown.map((c) => <li key={c.id} className="w-1/5 max-w-[72px]"><ClipThumb x={c} list={shown.map((s) => s.id)} audience="agency" glyph="sm" className="w-full" /></li>)}</ul></>}
      <DrawerTitle>{t('الشروط والأرقام', 'Terms and figures')}</DrawerTitle>
      <Facts rows={[
        unfunded(x) && [t('ميزانية يطلبها العميل', 'Budget the client asks for'), <Money key="b" v={x.budget} sim />],
        [t('السعر لكل 1,000 مشاهدة', 'Rate per 1,000 views'), unfunded(x) && !x.approved ? <span key="r" className="font-normal text-muted">{t('لم يُحدَّد بعد', 'Not set yet')}</span> : <Money key="r" v={x.rate} />],
        !unfunded(x) && x.model === 'hybrid' && [t('ثابت لكل مقطع مقبول', 'Fixed, per accepted clip'), <Money key="f" v={x.fixed} />],
        x.views > 0 && [t('التكلفة الفعلية لكل 1,000', 'Actual cost per 1,000'), <Money key="c" v={actualCpm(x.spent, x.views)} />],
        (!unfunded(x) || x.approved) && [t('الحد الأدنى للمشاهدات', 'Minimum views'), <Count key="m" v={x.minViews} />],
        (!unfunded(x) || x.approved) && [t('سقف المقطع', 'Clip cap'), <Money key="k" v={x.clipCap} />],
        x.clippers > 0 && [t('الكليبرز المنضمون', 'Clippers joined'), <Count key="j" v={x.clippers} />],
        [t('المنصات', 'Platforms'), x.platforms.map((k) => p(PLATFORM[k])).join(t('، ', ', '))],
        [t('المدة', 'Dates'), `${formatDay(x.startsAt, lang)} – ${formatDay(x.endsAt, lang)}`],
      ]} />
    </Drawer>
  );
}

/** The commercial terms a person sets before a campaign is approved (BR-2.3). Nothing is filled in: no price is decided yet. */
function TermsForm({ budget, onYes, onNo }: { budget: number; onYes: (t: Terms) => void; onNo: () => void }) {
  const { t, lang } = useApp();
  const [v, setV] = useState({ rate: '', cap: '', min: '' });
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector('input')?.focus(); }, []);
  const rate = parseAmountToHalalas(v.rate.trim()) ?? 0, cap = parseAmountToHalalas(v.cap.trim()) ?? 0, min = /^\d{1,3}(,?\d{3})*$|^\d+$/.test(v.min.trim()) ? Number(v.min.replace(/,/g, '')) : -1;
  const least = rate > 0 && min >= 0 ? rewardFor(min, { model: 'cpm', rate, fixed: 0, minViews: min, clipCap: 0 }).total : 0;
  const errors = {
    rate: rate > 0 ? undefined : t('اكتب مبلغاً أكبر من صفر.', 'Enter an amount above zero.'),
    cap: cap <= 0 ? t('اكتب مبلغاً أكبر من صفر.', 'Enter an amount above zero.') : cap < least ? t(`أقل من مكافأة الحد الأدنى، ${formatAmount(least)}.`, `Below the reward at the minimum, ${formatAmount(least)}.`) : undefined,
    min: min >= 0 ? undefined : t('اكتب عدداً صحيحاً.', 'Enter a whole number.'),
  };
  const input = (k: keyof typeof v, label: string, unit: string, className = '') => (
    <div className={className}><Field label={label} error={tried ? errors[k] : undefined}>{(ids) => <span className="relative block"><Input {...ids} inputMode={k === 'min' ? 'numeric' : 'decimal'} dir="ltr" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={cx('font-display !text-[17px] font-extrabold tabular-nums', lang === 'ar' ? '!pl-16 text-right' : '!pr-16')} /><span className="pointer-events-none absolute inset-y-0 end-3 grid place-items-center text-micro text-muted">{unit}</span></span>}</Field></div>
  );
  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (!errors.rate && !errors.cap && !errors.min) onYes({ rate, clipCap: cap, minViews: min }); }} className="grid w-full animate-fade gap-3">
      <p className="text-small font-semibold">{t('شروط الحملة', 'Campaign terms')}</p>
      <div className="grid grid-cols-2 items-start gap-3">
        {input('rate', t('السعر لكل 1,000 مشاهدة', 'Rate per 1,000 views'), t('ر.س', 'SAR'), 'col-span-2')}
        {input('cap', t('سقف المقطع', 'Clip cap'), t('ر.س', 'SAR'))}
        {input('min', t('الحد الأدنى', 'Minimum'), t('مشاهدة', 'views'))}
      </div>
      <p className="text-micro text-muted">{rate > 0 ? t(`ميزانية العميل تغطي ${formatCount(viewsCovered(budget, rate))} مشاهدة معتمدة بهذا السعر.`, `At this rate the client’s budget covers ${formatCount(viewsCovered(budget, rate))} approved views.`) : t('تُثبَّت الشروط عند الاعتماد، ثم يموّل العميل الحملة.', 'The terms are fixed on approval, then the client funds the campaign.')}</p>
      <div className="flex gap-2"><Button type="submit" className="flex-1">{t('اعتمد بهذه الشروط', 'Approve with these terms')}</Button><Button v="secondary" onClick={onNo}>{t('تراجع', 'Back')}</Button></div>
    </form>
  );
}
