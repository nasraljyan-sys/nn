import { useState } from 'react';
import { useApp } from '@/app/state';
import { DUHA_SINCE, formatDay, type Pair } from '@/data/demo';
import { actualCpm, formatAmount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Badge, BudgetBar, Button, Count, Money, Percent, Tag, useDemoAction } from '@/ui/kit';
import { StatusBadge } from './Campaigns';
import { leftOf, unfunded, usedShare } from './nav';
import { aim, CAMPAIGNS, CLIENTS, counted, DataTable, Drawer, DrawerTitle, Facts, FilterBar, ReasonForm, Stack, Sums, TableBox, Thumb, type Column } from './shared';
import { moveClient, useAdmin, type LiveCampaign } from './store';

interface Client { id: string; name: Pair; since: string; last: { at: string; what: Pair }; list: LiveCampaign[]; members: number }
/** The latest thing each client did, or that was done for them. */
const LAST: Record<string, { at: string; what: Pair; since: string; members: number }> = {
  'Duha Coffee': { at: '2026-12-24', what: { ar: 'كتب رأيه في مقطع', en: 'Gave an opinion on a clip' }, since: DUHA_SINCE, members: 3 },
  'Hayy Pitches': { at: '2026-12-24', what: { ar: 'طلب إيقاف حملة مؤقتاً', en: 'Asked to pause a campaign' }, since: '2026-11-30', members: 2 },
  'Masar Trips': { at: '2026-12-23', what: { ar: 'أرسل حملة للمراجعة', en: 'Sent a campaign for review' }, since: '2026-12-06', members: 1 },
  'Corner Burger': { at: '2026-12-24', what: { ar: 'سأل عن تقرير الأسبوع', en: 'Asked about the weekly report' }, since: '2026-11-20', members: 2 },
  'Tech Corner': { at: '2026-12-21', what: { ar: 'بدأ مسودة حملة', en: 'Started a campaign draft' }, since: '2026-12-10', members: 1 },
};
const clientsOf = (all: LiveCampaign[]): Client[] => Object.entries(LAST).map(([en, l]) => { const list = all.filter((c) => c.client.en === en); return { id: en, name: list[0]!.client, since: l.since, members: l.members, last: l, list }; });
/** Money of campaigns that were funded; a request that is not funded yet is not counted. */
const funded = (x: Client) => x.list.filter((c) => !unfunded(c)).reduce((s, c) => s + c.budget, 0);
const spent = (x: Client) => x.list.reduce((s, c) => s + c.spent, 0);
const held = (x: Client) => x.list.reduce((s, c) => s + c.reserved, 0);
const left = (x: Client) => x.list.reduce((s, c) => s + leftOf(c), 0);
const active = (x: Client) => x.list.filter((c) => c.status === 'active').length;
const amount = (v: number) => <span className="fig text-[15px]">{formatAmount(v)}</span>;
const total = (f: (x: Client) => number) => (r: Client[]) => amount(r.reduce((s, x) => s + f(x), 0));

export function Clients() {
  const { t, p, lang } = useApp();
  const act = useDemoAction();
  const { liveCampaigns, suspendedClients: off } = useAdmin();
  const clients = clientsOf(liveCampaigns);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const needle = q.trim().toLowerCase();
  const rows = clients.filter((x) => !needle || [x.name.ar, x.name.en].some((s) => s.toLowerCase().includes(needle)));
  const current = clients.find((x) => x.id === sel) ?? null;
  const state = (x: Client) => (off.includes(x.id) ? <Badge tone="no" className="!h-5">{t('موقوف مؤقتاً', 'Suspended')}</Badge> : null);
  const columns: Column<Client>[] = [
    { key: 'name', head: t('العميل', 'Client'), primary: true, width: '20%', sort: (x) => p(x.name), cell: (x) => <span className="block leading-snug"><span className="flex items-center gap-2 font-semibold">{p(x.name)}{state(x)}</span><span className="block text-micro text-muted">{t('عميل منذ', 'Client since')} {formatDay(x.since, lang)}</span></span> },
    { key: 'camps', head: t('حملاته', 'Campaigns'), sort: active, cell: (x) => <span className="flex items-center gap-3"><Stack media={x.list.map((c) => c.media)} className="h-16 w-9" /><span className="whitespace-nowrap">{active(x) ? <><Count v={active(x)} className="text-[15px]" /> <span className="text-muted">{t('نشطة', 'active')}</span></> : <span className="text-muted">{t('لا نشطة', 'None active')}</span>}</span></span> },
    { key: 'funded', head: t('التمويل، ر.س', 'Funded, SAR'), align: 'num', sort: funded, cell: (x) => amount(funded(x)), total: total(funded) },
    { key: 'spent', head: t('المصروف', 'Spent'), align: 'num', sort: spent, cell: (x) => amount(spent(x)), total: total(spent) },
    { key: 'held', head: t('محجوز للمراجعة', 'Held for review'), align: 'num', wide: true, sort: held, cell: (x) => amount(held(x)), total: total(held) },
    { key: 'left', head: t('المتبقي', 'Left'), align: 'num', sort: left, cell: (x) => amount(left(x)), total: total(left) },
    { key: 'last', head: t('آخر نشاط', 'Last activity'), width: '19%', sort: (x) => x.last.at, cell: (x) => <span className="block leading-snug"><span className="line-clamp-1">{p(x.last.what)}</span><span className="block text-micro text-muted">{formatDay(x.last.at, lang)}</span></span> },
  ];
  return (
    <>
      <ScreenHead title={t('العملاء', 'Clients')} actions={<Button s="sm" v="secondary" icon="plus" className="max-md:h-11" disabled>{t('عميل جديد، في المرحلة التالية', 'New client, in the next phase')}</Button>} />
      <FilterBar label={t('العملاء', 'Clients')} className="mb-3" end={<span className="me-auto flex items-center gap-2 text-small text-muted max-md:hidden"><span role="status">{counted(rows.length, CLIENTS, lang)}</span><Tag>{t('المبالغ محاكاة', 'Amounts are simulated')}</Tag></span>} search={{ value: q, onChange: setQ, placeholder: t('ابحث باسم العميل', 'Search clients') }} />
      <TableBox className="max-md:-mx-4 max-md:rounded-none">
        <DataTable rows={rows} columns={columns} rowKey={(x) => x.id} caption={t('العملاء', 'Clients')} initialSort={{ key: 'last', dir: -1 }} onRow={(x) => setSel(x.id)} activeKey={sel} stickyHead="page"
          empty={<p className="px-4 py-10 text-center text-small text-muted">{t('لا عميل بهذا الاسم.', 'No client by that name.')}</p>}
          renderCard={(x, openRow) => (
            <button type="button" onClick={openRow} className="grid w-full gap-2 px-4 py-3 text-start active:bg-line-soft">
              <span className="flex items-center gap-3"><Stack media={x.list.map((c) => c.media)} /><span className="min-w-0 flex-1 leading-snug"><span className="flex items-center gap-2 text-small font-semibold">{p(x.name)}{state(x)}</span><span className="block truncate text-micro text-muted">{p(x.last.what)}{t('، ', ', ')}{formatDay(x.last.at, lang)}</span></span><Icon name="chevron" size={16} className="text-muted" /></span>
              <span className="flex justify-between gap-3 text-micro text-muted"><span>{t('مصروف', 'Spent')} <span className="text-ink"><Money v={spent(x)} /></span></span><span>{t('بقي', 'Left')} <span className="text-ink"><Money v={left(x)} /></span></span></span>
            </button>
          )} />
      </TableBox>
      {current && <Detail key={current.id} x={current} off={off.includes(current.id)} onClose={() => setSel(null)} onState={(why) => {
        moveClient(current.id, current.name, !!why, why);
        act(why ? 'أُوقف العميل مؤقتاً، وتستمر حملاته القائمة.' : 'أُعيد تفعيل العميل.', why ? 'The client is suspended; running campaigns go on.' : 'The client is reinstated.');
      }} />}
    </>
  );
}

function Detail({ x, off, onClose, onState }: { x: Client; off: boolean; onClose: () => void; /** With a reason it suspends, without one it reinstates. */ onState: (why?: string) => void }) {
  const { t, p, lang, href } = useApp();
  const { balances } = useAdmin();
  const [form, setForm] = useState(false);
  const views = x.list.reduce((s, c) => s + c.views, 0);
  const footer = form
    ? <ReasonForm danger title={t('لا يدخل فريقه اللوحة حتى تعيد تفعيله. حملاته القائمة تستمر.', 'Their team cannot open the dashboard until reinstated. Running campaigns go on.')} label={t('سبب الإيقاف', 'Reason')} hint={t('يُحفظ في سجل التدقيق، ولا يُرسل إلى العميل.', 'Kept in the audit log, not sent to the client.')} yes={t('أوقف العميل مؤقتاً', 'Suspend')} onYes={(why) => { setForm(false); onState(why); }} onNo={() => setForm(false)} />
    : off ? <Button className="flex-1" onClick={() => onState()}>{t('أعد تفعيل العميل', 'Reinstate')}</Button>
      : <><Button v="danger" className="flex-1" onClick={() => setForm(true)}>{t('أوقفه مؤقتاً', 'Suspend')}</Button><Button v="secondary" icon="plus" disabled>{t('حملة له، في المرحلة التالية', 'New campaign, in the next phase')}</Button></>;
  return (
    <Drawer id={x.id} open onClose={onClose} title={p(x.name)} footer={footer} head={<div className="flex items-center gap-3"><Stack media={x.list.map((c) => c.media)} max={2} /><div className="min-w-0"><p className="d-4 truncate">{p(x.name)}</p><p className="text-small text-muted">{t('عميل منذ', 'Client since')} {formatDay(x.since, lang, true)}</p></div></div>}>
      {funded(x) > 0 && <><BudgetBar spent={spent(x)} reserved={held(x)} budget={funded(x)} className="mt-1 mb-3" /><Sums items={[[t('المصروف', 'Spent'), spent(x), 'bg-blue-600'], [t('محجوز', 'Held'), held(x), 'bg-blue-300'], [t('المتبقي', 'Left'), left(x), 'bg-line']]} /></>}
      <DrawerTitle note={counted(x.list.length, CAMPAIGNS, lang)}>{t('الحملات', 'Campaigns')}</DrawerTitle>
      <ul className="divide-y divide-line-soft">
        {x.list.map((c) => (
          <li key={c.id}><a href={href('admin', 'campaigns')} onClick={() => aim(c.id)} className="group flex gap-3 rounded-[8px] py-3">
            <Thumb media={c.media} className="h-16 w-9" />
            <span className="grid min-w-0 flex-1 content-start gap-1.5"><span className="flex items-center justify-between gap-2"><span className="truncate text-small font-semibold group-hover:underline">{p(c.name)}</span><StatusBadge x={c} className="!h-5 shrink-0" /></span>
              {c.spent > 0 ? <><span className="flex items-center gap-2.5"><BudgetBar spent={c.spent} reserved={c.reserved} budget={c.budget} className="!h-1.5 flex-1" /><Percent v={usedShare(c)} className="text-[13px]" /></span><span className="text-micro text-muted">{c.status === 'settled' ? t('يُعاد إليه', 'Goes back to them') : t('بقي', 'Left')} <span className="text-ink"><Money v={c.status === 'settled' ? c.budget - c.spent : leftOf(c)} /></span></span></> : <span className="text-micro text-muted">{c.status === 'draft' ? t('لم تُرسل للمراجعة بعد', 'Not sent for review yet') : c.approved ? t('معتمدة، وتنتظر تمويله', 'Approved, awaits their funding') : t('تنتظر الشروط والتمويل', 'Awaits terms and funding')}</span>}
            </span>
          </a></li>
        ))}
      </ul>
      <DrawerTitle>{t('بيانات', 'Details')}</DrawerTitle>
      <Facts rows={[
        views > 0 && [t('مشاهدات معتمدة', 'Approved views'), <Count key="v" v={views} />],
        views > 0 && [t('التكلفة الفعلية لكل 1,000', 'Actual cost per 1,000'), <Money key="c" v={actualCpm(spent(x), views)} />],
        x.id === 'Duha Coffee' && balances.client_refundable > 0 && [t('يُعاد إليه من حملة مسوّاة', 'Goes back to them after settlement'), <Money key="r" v={balances.client_refundable} sim />],
        x.id === 'Masar Trips' && balances.client_funding > 0 && [t('دفعة لم تُخصَّص لحملة', 'Paid, not assigned to a campaign'), <Money key="u" v={balances.client_funding} sim />],
        [t('أعضاء فريقه', 'Team members'), <Count key="m" v={x.members} />],
        [t('آخر نشاط', 'Last activity'), `${p(x.last.what)}${t('، ', ', ')}${formatDay(x.last.at, lang)}`],
      ]} />
    </Drawer>
  );
}
