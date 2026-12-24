import { useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { clips, formatDay, PLATFORM, type Campaign, type CampaignStatus } from '@/data/demo';
import { actualCpm, formatAmount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { BudgetBar, Button, buttonClass, CampaignStatusBadge, Count, cx, Empty, Money, Percent, Tag, useDemoAction } from '@/ui/kit';
import { ClipThumb } from '@/video/viewer';
import { allCampaigns, leftOf, reviewClips, usedShare } from './nav';
import { aim, CLIPS, counted, DataTable, Drawer, DrawerTitle, Facts, FilterBar, ReasonForm, Sums, TableBox, takeAim, Thumb, useAdmin, type Column } from './shared';

type Filter = 'all' | CampaignStatus;
const RANK: Record<CampaignStatus, number> = { review: 0, active: 1, paused: 2, draft: 3, settled: 4 };
const sum = (rows: Campaign[], f: (x: Campaign) => number) => rows.reduce((s, x) => s + f(x), 0);
const unfunded = (x: Campaign) => x.status === 'review' || x.status === 'draft';
const amount = (v: number) => <span className="fig text-[15px]">{formatAmount(v)}</span>;

export function Campaigns() {
  const { t, p, lang } = useApp();
  const { isDone, open: queue } = useAdmin();
  const [over, setOver] = useState<Record<string, CampaignStatus>>({});
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const all = allCampaigns.map((x) => (over[x.id] ? { ...x, status: over[x.id]! } : x));
  const [sel, setSel] = useState<string | null>(() => { const id = takeAim(); return id === 'm1' ? 'camp' : id === 'm2' ? 'league' : allCampaigns.some((x) => x.id === id) ? id : null; });
  const waiting = (x: Campaign) => reviewClips.filter((r) => r.campaign === x.id && !isDone(r.id));
  /** What a person has to answer on this campaign, in a few words. */
  const ask = (x: Campaign) => (x.id === 'league' && queue.some((i) => i.id === 'm2') ? t('طلب العميل إيقافها', 'Client asked to pause') : x.id === 'camp' && x.status === 'review' ? t('تنتظر الشروط والاعتماد', 'Awaits terms and approval') : null);
  const needle = q.trim().toLowerCase();
  const rows = all
    .filter((x) => (filter === 'all' || x.status === filter) && (!needle || [x.name.ar, x.name.en, x.client.ar, x.client.en].some((s) => s.toLowerCase().includes(needle))))
    .sort((a, b) => Number(!!ask(b)) - Number(!!ask(a)) || RANK[a.status] - RANK[b.status] || usedShare(b) - usedShare(a));
  const count = (s: CampaignStatus) => all.filter((x) => x.status === s).length;
  const current = all.find((x) => x.id === sel) ?? null;
  const share = (x: Campaign) => (unfunded(x) ? <span className="text-small text-muted">{t('لم تُموَّل', 'Not funded')}</span> : (
    <span className="flex items-center gap-2.5"><BudgetBar spent={x.spent} reserved={x.reserved} budget={x.budget} className="!h-2 min-w-20 flex-1" /><Percent v={usedShare(x)} className={cx('w-9 text-end text-[14px]', usedShare(x) >= 85 && x.status === 'active' && 'text-no-fg')} /></span>
  ));
  const columns: Column<Campaign>[] = [
    { key: 'name', head: t('الحملة', 'Campaign'), primary: true, width: '25%', sort: (x) => p(x.name), cell: (x) => <span className="flex items-center gap-3"><Thumb media={x.media} className="h-16 w-9" /><span className="min-w-0 leading-snug"><span className="line-clamp-2 font-semibold">{p(x.name)}</span><span className="block text-micro text-muted">{p(x.client)}</span></span></span> },
    { key: 'status', head: t('الحالة', 'Status'), cell: (x) => <span className="grid justify-items-start gap-0.5"><CampaignStatusBadge s={x.status} className="!h-5" />{ask(x) && <span className="whitespace-nowrap text-micro font-semibold text-wait-fg">{ask(x)}</span>}</span> },
    { key: 'used', head: t('مصروف ومحجوز', 'Spent and held'), width: '17%', sort: usedShare, cell: share },
    { key: 'left', head: t('المتبقي، ر.س', 'Left, SAR'), align: 'num', sort: leftOf, cell: (x) => (unfunded(x) ? <None /> : amount(leftOf(x))), total: (r) => amount(sum(r, leftOf)) },
    { key: 'views', head: t('المشاهدات', 'Views'), align: 'num', sort: (x) => x.views, cell: (x) => (unfunded(x) ? <None /> : <Count v={x.views} className="text-[15px]" />), total: (r) => <Count v={sum(r, (x) => x.views)} className="text-[15px]" /> },
    { key: 'cpm', head: t('تكلفة الألف', 'Cost per 1,000'), align: 'num', wide: true, sort: (x) => actualCpm(x.spent, x.views), cell: (x) => (x.views ? amount(actualCpm(x.spent, x.views)) : <None />), total: (r) => amount(actualCpm(sum(r, (x) => x.spent), sum(r, (x) => x.views))) },
    { key: 'wait', head: t('للمراجعة', 'To review'), align: 'num', sort: (x) => waiting(x).length, cell: (x) => (waiting(x).length ? <Count v={waiting(x).length} className="text-[15px]" /> : <None />), total: (r) => <Count v={sum(r, (x) => waiting(x).length)} className="text-[15px]" /> },
    { key: 'ends', head: t('تنتهي', 'Ends'), sort: (x) => x.endsAt, cell: (x) => <span className="whitespace-nowrap">{formatDay(x.endsAt, lang)}</span> },
  ];
  return (
    <>
      <ScreenHead title={t('الحملات', 'Campaigns')} actions={<Tag className="mb-1.5 text-muted">{t('المبالغ محاكاة', 'Amounts are simulated')}</Tag>} />
      <FilterBar label={t('الحالة', 'Status')} className="mb-3" value={filter} onChange={setFilter}
        options={[{ v: 'all', label: t('الكل', 'All'), count: all.length }, { v: 'active', label: t('نشطة', 'Active'), count: count('active') }, { v: 'review', label: t('قيد المراجعة', 'Under review'), count: count('review') }, ...(count('paused') ? [{ v: 'paused' as const, label: t('متوقفة', 'Paused'), count: count('paused') }] : []), { v: 'draft', label: t('مسودة', 'Draft'), count: count('draft') }]}
        search={{ value: q, onChange: setQ, placeholder: t('ابحث باسم الحملة أو العميل', 'Search campaign or client') }} />
      <TableBox className="max-md:-mx-4 max-md:rounded-none">
        <DataTable rows={rows} columns={columns} rowKey={(x) => x.id} caption={t('الحملات: ما يحتاج رداً أولاً', 'Campaigns: what needs an answer first')} onRow={(x) => setSel(x.id)} activeKey={sel} stickyHead="page"
          empty={<Empty icon="megaphone" title={t('لا حملات هنا', 'No campaigns here')} body={t('غيّر الحالة أو كلمة البحث.', 'Change the status or the search.')} action={<Button v="secondary" onClick={() => { setFilter('all'); setQ(''); }}>{t('اعرض كل الحملات', 'Show all campaigns')}</Button>} />}
          renderCard={(x, openRow) => (
            <button type="button" onClick={openRow} className="flex w-full gap-3 px-4 py-3 text-start active:bg-line-soft">
              <Thumb media={x.media} className="h-16 w-9" />
              <span className="grid min-w-0 flex-1 gap-1.5">
                <span className="flex items-start justify-between gap-2"><span className="min-w-0 leading-snug"><span className="block truncate text-small font-semibold">{p(x.name)}</span><span className="block text-micro text-muted">{p(x.client)}</span></span><CampaignStatusBadge s={x.status} className="shrink-0" /></span>
                {share(x)}
                <span className="flex flex-wrap justify-between gap-x-3 text-micro text-muted">{ask(x) ? <span className="font-semibold text-wait-fg">{ask(x)}</span> : unfunded(x) ? <span /> : <span>{t('بقي', 'Left')} <span className="text-ink"><Money v={leftOf(x)} /></span></span>}<span>{t('تنتهي', 'Ends')} {formatDay(x.endsAt, lang)}</span></span>
              </span>
            </button>
          )} />
      </TableBox>
      {current && <Detail key={current.id} x={current} waiting={waiting(current).map((r) => r.id)} ask={ask(current)} onClose={() => setSel(null)} onStatus={(s) => setOver((o) => ({ ...o, [current.id]: s }))} />}
    </>
  );
}
const None = () => <span className="text-muted" aria-hidden="true">–</span>;

function Detail({ x, waiting, ask, onClose, onStatus }: { x: Campaign; waiting: string[]; ask: string | null; onClose: () => void; onStatus: (s: CampaignStatus) => void }) {
  const { t, p, lang, href } = useApp();
  const { finish, record } = useAdmin();
  const act = useDemoAction();
  const [form, setForm] = useState<'pause' | 'return' | null>(null);
  const shown = clips.filter((c) => c.campaign === x.id && c.status === 'approved').slice(0, 5);
  const pauseAsked = x.id === 'league' && !!ask;
  const pause = () => { onStatus('paused'); if (pauseAsked) finish('m2'); setForm(null); record({ ar: `أوقفتَ حملة ${x.name.ar} مؤقتاً`, en: `You paused ${x.name.en}` }); act('أُوقفت الحملة مؤقتاً.', 'The campaign is paused.'); };
  const keep = () => { finish('m2'); record({ ar: `أبقيتَ حملة ${x.name.ar} نشطة`, en: `You kept ${x.name.en} running` }); act('لم يُقبل طلب الإيقاف، والحملة مستمرة.', 'The pause request was declined and the campaign goes on.'); };
  const giveBack = () => { onStatus('draft'); finish('m1'); setForm(null); record({ ar: `أعدتَ حملة ${x.name.ar} إلى العميل`, en: `You returned ${x.name.en} to the client` }); act('أُعيدت الحملة إلى العميل بملاحظتك.', 'The campaign went back to the client with your note.'); };
  let footer: ReactNode;
  if (form === 'pause') footer = <ReasonForm title={t('إيقاف الحملة مؤقتاً', 'Pause the campaign')} label={t('سبب الإيقاف', 'Reason')} hint={t('يقرؤه العميل في لوحته.', 'The client reads it in their dashboard.')} yes={t('أوقفها مؤقتاً', 'Pause it')} onYes={pause} onNo={() => setForm(null)} />;
  else if (form === 'return') footer = <ReasonForm title={t('إعادة الطلب إلى العميل', 'Return it to the client')} label={t('ما المطلوب تعديله؟', 'What should change?')} hint={t('يقرؤه العميل في لوحته.', 'The client reads it in their dashboard.')} yes={t('أعدها إلى العميل', 'Return to client')} onYes={giveBack} onNo={() => setForm(null)} />;
  else if (x.status === 'review') footer = <><Button className="flex-1" onClick={() => act('تُحدَّد الشروط في صفحة الحملة.', 'Terms are set on the campaign’s page.')}>{t('حدّد الشروط', 'Set the terms')}</Button><Button v="secondary" onClick={() => setForm('return')}>{t('أعدها بملاحظة', 'Return with a note')}</Button></>;
  else if (x.status === 'draft') footer = <p className="text-small text-muted">{t('عند العميل. تصل إليك حين يرسلها للمراجعة.', 'With the client. It reaches you once sent for review.')}</p>;
  else footer = <><a href={href('campaign')} className={buttonClass('primary', 'md', 'flex-1')}>{t('صفحة الحملة', 'Campaign page')}</a>{x.status === 'active' && !pauseAsked && <Button v="secondary" onClick={() => setForm('pause')}>{t('أوقفها مؤقتاً', 'Pause')}</Button>}{x.status === 'paused' && <Button v="secondary" onClick={() => { onStatus('active'); act('استؤنفت الحملة.', 'The campaign is running again.'); }}>{t('استأنفها', 'Resume')}</Button>}</>;
  return (
    <Drawer id={x.id} open onClose={onClose} title={p(x.name)} footer={footer} head={<div className="flex items-center gap-3"><Thumb media={x.media} className="h-[78px] w-11" /><div className="min-w-0"><p className="d-4 truncate">{p(x.name)}</p><p className="mb-1 text-small text-muted">{p(x.client)}</p><CampaignStatusBadge s={x.status} /></div></div>}>
      {pauseAsked && !form && (
        <div className="mb-5 rounded-control bg-wait-bg p-3.5 text-small"><p className="font-semibold text-wait-fg">{t('طلب العميل إيقاف الحملة مؤقتاً', 'The client asked to pause this campaign')}</p><p className="mt-0.5">{t('«نغيّر ملعب المباريات هذا الأسبوع، ونكمل بعده.»', '“We are changing pitches this week and will carry on after.”')}</p>
          <div className="mt-3 flex gap-2"><Button s="sm" onClick={() => setForm('pause')}>{t('أوقفها مؤقتاً', 'Pause it')}</Button><Button s="sm" v="secondary" onClick={keep}>{t('أبقِها نشطة', 'Keep it running')}</Button></div></div>
      )}
      {!unfunded(x) && (
        <section>
          <DrawerTitle>{t('ميزانية المكافآت', 'Rewards budget')} <Money v={x.budget} /></DrawerTitle>
          <BudgetBar spent={x.spent} reserved={x.reserved} budget={x.budget} className="mt-2.5 mb-3" />
          <Sums items={[[t('مصروف', 'Spent'), x.spent, 'bg-blue-600'], [t('محجوز للمراجعة', 'Held'), x.reserved, 'bg-blue-300'], [t('المتبقي', 'Left'), leftOf(x), 'bg-line']]} />
        </section>
      )}
      {waiting.length > 0 && <a href={href('admin', 'review')} onClick={() => aim(waiting[0]!)} className="mt-4 flex min-h-11 items-center justify-between rounded-control bg-blue-100 px-3.5 text-small font-semibold text-blue-700 hover:underline"><span>{t(`${counted(waiting.length, CLIPS, 'ar')} بانتظار القرار`, `${counted(waiting.length, CLIPS, 'en')} awaiting a decision`)}</span><span className="inline-flex items-center gap-1">{t('إلى المراجعة', 'Review')}<Icon name="chevron" size={14} /></span></a>}
      {shown.length > 0 && <><DrawerTitle note={t(`${counted(x.accepted, CLIPS, 'ar')} من ${x.submitted}`, `${x.accepted} of ${x.submitted}`)}>{t('المقاطع المقبولة', 'Accepted clips')}</DrawerTitle><ul className="flex gap-1.5">{shown.map((c) => <li key={c.id} className="w-1/5 max-w-[72px]"><ClipThumb x={c} list={shown.map((s) => s.id)} audience="agency" glyph="sm" className="w-full" /></li>)}</ul></>}
      <DrawerTitle>{t('الشروط والأرقام', 'Terms and figures')}</DrawerTitle>
      <Facts rows={[
        unfunded(x) && [t('ميزانية يطلبها العميل', 'Budget the client asks for'), <Money key="b" v={x.budget} sim />],
        [t('السعر لكل 1,000 مشاهدة', 'Rate per 1,000 views'), unfunded(x) ? <span key="r" className="font-normal text-muted">{t('لم يُحدَّد بعد', 'Not set yet')}</span> : <Money key="r" v={x.rate} />],
        !unfunded(x) && x.model === 'hybrid' && [t('ثابت لكل مقطع مقبول', 'Fixed, per accepted clip'), <Money key="f" v={x.fixed} />],
        x.views > 0 && [t('التكلفة الفعلية لكل 1,000', 'Actual cost per 1,000'), <Money key="c" v={actualCpm(x.spent, x.views)} />],
        !unfunded(x) && [t('الحد الأدنى للمشاهدات', 'Minimum views'), <Count key="m" v={x.minViews} />],
        !unfunded(x) && [t('سقف المقطع', 'Clip cap'), <Money key="k" v={x.clipCap} />],
        x.clippers > 0 && [t('الكليبرز المنضمون', 'Clippers joined'), <Count key="j" v={x.clippers} />],
        [t('المنصات', 'Platforms'), x.platforms.map((k) => p(PLATFORM[k])).join(t('، ', ', '))],
        [t('المدة', 'Dates'), `${formatDay(x.startsAt, lang)} – ${formatDay(x.endsAt, lang)}`],
      ]} />
    </Drawer>
  );
}
