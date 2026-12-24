import { useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, clips, formatDay, title } from '@/data/demo';
import { formatAmount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Badge, Button, Count, cx, Empty, Money, Percent, PlatformTag, Tag, useDemoAction, type Tone } from '@/ui/kit';
import { ClipThumb } from '@/video/viewer';
import { applicants, clippers, openWithdrawals, TARGET, type AdminClipper, type ClipperStatus } from './nav';
import { Age, CLIPS, counted, DataTable, Drawer, DrawerTitle, Facts, FilterBar, Handle, ReasonForm, Stack, Sums, TableBox, takeAim, Thumb, useAdmin, type Column } from './shared';

type Filter = 'all' | 'approved' | 'applied' | 'flagged' | 'suspended';
const rate = (x: AdminClipper) => (x.accepted + x.rejected ? (x.accepted / (x.accepted + x.rejected)) * 100 : 0);
/** What this person's work looks like: their own clips, or a still of each campaign they work on. */
const stills = (x: AdminClipper) => x.samples ?? [...clips.filter((c) => c.handle === x.handle).map((c) => c.media), ...x.work.map((w) => campaign(w.campaign).media)];

export function Clippers() {
  const { t, p, lang } = useApp();
  const act = useDemoAction();
  const { isDone, finish, record, open: queue } = useAdmin();
  const [over, setOver] = useState<Record<string, ClipperStatus | 'refused'>>({});
  const [q, setQ] = useState('');
  const [aimed] = useState(takeAim);
  const [sel, setSel] = useState<string | null>(() => (aimed?.startsWith('j@') ? aimed.slice(1) : aimed?.startsWith('@') ? aimed : null));
  const [filter, setFilter] = useState<Filter>(aimed?.startsWith('j@') ? 'applied' : 'all');

  const everyone = [...applicants, ...clippers].filter((x) => over[x.handle] !== 'refused').map((x) => ({ ...x, status: (over[x.handle] as ClipperStatus | undefined) ?? (x.status === 'applied' && isDone(`j${x.handle}`) ? 'approved' : x.status) }));
  const flagsOf = (x: AdminClipper) => queue.filter((i) => i.type === 'flags' && i.who === x.handle).length;
  const match: Record<Filter, (x: AdminClipper) => boolean> = { all: () => true, approved: (x) => x.status === 'approved', applied: (x) => x.status === 'applied', flagged: (x) => flagsOf(x) > 0, suspended: (x) => x.status === 'suspended' };
  const count = (k: Filter) => everyone.filter(match[k]).length;
  const needle = q.trim().toLowerCase();
  const rows = everyone.filter((x) => match[filter](x) && (!needle || [x.handle, x.city.ar, x.city.en].some((s) => s.toLowerCase().includes(needle))));
  const current = everyone.find((x) => x.handle === sel) ?? null;

  const status = (x: AdminClipper, cls = '') => {
    const m: Record<ClipperStatus, [Tone, string]> = { approved: ['ok', t('معتمد', 'Approved')], applied: ['wait', t('ينتظر القرار', 'Awaiting a decision')], suspended: ['no', t('موقوف مؤقتاً', 'Suspended')] };
    return <Badge tone={m[x.status][0]} className={cx('!h-5', cls)}>{m[x.status][1]}</Badge>;
  };
  const flag = (n: number) => (n ? <span className="inline-flex items-center gap-1 font-semibold text-no-fg"><Icon name="flag" size={14} /><Count v={n} className="text-[15px]" /></span> : <None />);
  const name: Column<AdminClipper> = { key: 'who', head: t('الكليبر', 'Clipper'), primary: true, width: '20%', sort: (x) => x.handle, cell: (x) => <span className="block leading-snug"><Handle className="font-semibold">{x.handle}</Handle><span className="block text-micro text-muted">{p(x.city)}</span></span> };
  const columns: Column<AdminClipper>[] = [
    name,
    { key: 'work', head: t('مقاطعه', 'Clips'), cell: (x) => <Stack media={stills(x)} /> },
    { key: 'status', head: t('الحالة', 'Status'), cell: (x) => status(x) },
    { key: 'rate', head: t('نسبة القبول', 'Accepted'), align: 'num', sort: rate, cell: (x) => (x.accepted ? <span className="whitespace-nowrap"><Percent v={rate(x)} className="text-[15px]" /> <span className="text-micro text-muted">{t(`${x.accepted} من ${x.accepted + x.rejected}`, `${x.accepted} of ${x.accepted + x.rejected}`)}</span></span> : <None />) },
    { key: 'views', head: t('مشاهدات معتمدة', 'Approved views'), align: 'num', sort: (x) => x.views, cell: (x) => (x.views ? <Count v={x.views} className="text-[15px]" /> : <None />), total: (r) => <Count v={r.reduce((s, x) => s + x.views, 0)} className="text-[15px]" /> },
    { key: 'due', head: t('مستحق، ر.س', 'Owed, SAR'), align: 'num', sort: (x) => x.due, cell: (x) => (x.accepted ? <span className="fig text-[15px]">{formatAmount(x.due)}</span> : <None />), total: (r) => <span className="fig text-[15px]">{formatAmount(r.reduce((s, x) => s + x.due, 0))}</span> },
    { key: 'flags', head: t('بلاغات', 'Open flags'), align: 'num', sort: flagsOf, cell: (x) => flag(flagsOf(x)) },
    { key: 'joined', head: t('سجّل في', 'Signed up'), wide: true, sort: (x) => x.joined, cell: (x) => <span className="whitespace-nowrap">{formatDay(x.joined, lang)}</span> },
  ];
  const applied: Column<AdminClipper>[] = [
    name,
    { key: 'samples', head: t('نماذج من عمله', 'Samples'), cell: (x) => <span className="flex gap-1 py-1">{stills(x).map((m) => <Thumb key={m} media={m} className="h-16 w-9" />)}</span> },
    { key: 'where', head: t('ينشر على', 'Posts on'), cell: (x) => <span className="flex flex-wrap gap-x-3">{x.platforms.map((k) => <PlatformTag key={k} name={k} className="text-muted" />)}</span> },
    { key: 'note', head: t('نبذته', 'About'), wide: true, cell: (x) => <span className="line-clamp-1 text-muted">{x.note && p(x.note)}</span> },
    { key: 'wait', head: t('ينتظر منذ', 'Waiting'), sort: (x) => x.hours ?? 0, cell: (x) => <Age hours={x.hours ?? 0} target={TARGET.applicants} /> },
  ];
  const close = () => setSel(null);
  const accept = (x: AdminClipper) => { setOver((o) => ({ ...o, [x.handle]: 'approved' })); finish(`j${x.handle}`); record({ ar: `قبلتَ انضمام \u2066${x.handle}\u2069`, en: `You accepted ${x.handle}` }); act(`صار \u2066${x.handle}\u2069 كليبراً معتمداً.`, `${x.handle} is now an approved clipper.`); };
  const refuse = (x: AdminClipper) => { setOver((o) => ({ ...o, [x.handle]: 'refused' })); finish(`j${x.handle}`); close(); act(`رُفض طلب \u2066${x.handle}\u2069، ويستطيع التقديم من جديد.`, `${x.handle}’s application was rejected; they can apply again.`); };
  const suspend = (x: AdminClipper, on: boolean) => { setOver((o) => ({ ...o, [x.handle]: on ? 'suspended' : 'approved' })); record(on ? { ar: `أوقفتَ \u2066${x.handle}\u2069 مؤقتاً`, en: `You suspended ${x.handle}` } : { ar: `أعدتَ تفعيل \u2066${x.handle}\u2069`, en: `You reinstated ${x.handle}` }); act(on ? 'أُوقف الكليبر مؤقتاً.' : 'أُعيد تفعيل الكليبر.', on ? 'The clipper is suspended.' : 'The clipper is reinstated.'); };

  return (
    <>
      <ScreenHead title={t('الكليبرز', 'Clippers')} actions={<Tag className="mb-1.5 text-muted">{t('المبالغ محاكاة', 'Amounts are simulated')}</Tag>} />
      <FilterBar label={t('الحالة', 'Status')} className="mb-3" value={filter} onChange={(v) => { setFilter(v); close(); }}
        options={([{ v: 'all', label: t('الكل', 'All') }, { v: 'applied', label: t('ينتظر القرار', 'Awaiting a decision') }, { v: 'approved', label: t('معتمد', 'Approved') }, { v: 'flagged', label: t('عليه بلاغ', 'Flagged') }, { v: 'suspended', label: t('موقوف', 'Suspended') }] as const).map((o) => ({ ...o, count: count(o.v) })).filter((o) => o.count || o.v === filter)}
        search={{ value: q, onChange: setQ, placeholder: t('ابحث بالحساب أو المدينة', 'Search handle or city') }} />
      <TableBox className="max-md:-mx-4 max-md:rounded-none">
        <DataTable key={filter === 'applied' ? 'applied' : 'all'} rows={rows} columns={filter === 'applied' ? applied : columns} rowKey={(x) => x.handle} caption={t('الكليبرز: من ينتظر القرار أولاً', 'Clippers: those awaiting a decision first')} onRow={(x) => setSel(x.handle)} activeKey={sel} stickyHead="page"
          empty={<Empty icon="users" title={filter === 'applied' ? t('لا طلبات بانتظار القرار', 'No applications await a decision') : t('لا كليبرز هنا', 'No clippers here')} body={t('غيّر الحالة أو كلمة البحث.', 'Change the status or the search.')} action={<Button v="secondary" onClick={() => { setFilter('all'); setQ(''); }}>{t('اعرض كل الكليبرز', 'Show all clippers')}</Button>} />}
          renderCard={(x, openRow) => (
            <button type="button" onClick={openRow} className="flex w-full items-center gap-3 px-4 py-2.5 text-start active:bg-line-soft">
              <Thumb media={stills(x)[0]!} className="h-14 w-10" />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex items-center justify-between gap-2"><Handle className="truncate text-small font-semibold">{x.handle}</Handle>{x.status !== 'approved' ? status(x) : flagsOf(x) ? <span className="text-small">{flag(flagsOf(x))}<span className="sr-only">{t('بلاغ مفتوح', 'open flag')}</span></span> : null}</span>
                {x.status === 'applied' || !x.accepted
                  ? <span className="flex items-baseline justify-between gap-2 text-micro text-muted"><span>{p(x.city)}</span>{x.hours !== undefined && x.status === 'applied' && <Age hours={x.hours} target={TARGET.applicants} bar={false} />}</span>
                  : <><span className="flex justify-between gap-2 text-micro text-muted"><span><span className="text-ink"><Count v={x.views} /></span> {t('مشاهدة معتمدة', 'approved views')}</span><Percent v={rate(x)} className="text-ink" /></span><span className="flex justify-between gap-2 text-micro text-muted"><span>{t('مستحق', 'Owed')} <span className="text-ink"><Money v={x.due} /></span></span><span>{t('قبول', 'accepted')}</span></span></>}
              </span>
              <Icon name="chevron" size={16} className="text-muted" />
            </button>
          )} />
      </TableBox>
      {current && <Profile key={current.handle} x={current} flags={flagsOf(current)} badge={status(current)} onClose={close} onAccept={() => accept(current)} onRefuse={() => refuse(current)} onSuspend={(on) => suspend(current, on)} />}
    </>
  );
}
const None = () => <span className="text-muted" aria-hidden="true">–</span>;

function Profile({ x, flags, badge, onClose, onAccept, onRefuse, onSuspend }: { x: AdminClipper; flags: number; badge: React.ReactNode; onClose: () => void; onAccept: () => void; onRefuse: () => void; onSuspend: (on: boolean) => void }) {
  const { t, p, lang, href } = useApp();
  const [form, setForm] = useState<'accept' | 'refuse' | 'suspend' | null>(null);
  const own = clips.filter((c) => c.handle === x.handle && c.status === 'approved').slice(0, 5);
  const byCampaign = [...new Set(x.work.map((w) => w.campaign))].map((id) => { const w = x.work.filter((y) => y.campaign === id); return { c: campaign(id), n: w.length, views: w.reduce((s, y) => s + y.views, 0) }; }).sort((a, b) => b.views - a.views);
  const requests = openWithdrawals.filter((w) => w.handle === x.handle);
  const footer = form === 'refuse' ? <ReasonForm danger title={t('رفض طلب الانضمام', 'Reject the application')} label={t('سبب الرفض', 'Reason')} hint={t('يقرؤه المتقدّم. اكتب ما ينقص ليُقبل.', 'The applicant reads it. Say what is missing.')} yes={t('ارفض الطلب', 'Reject')} onYes={onRefuse} onNo={() => setForm(null)} />
    : form === 'suspend' ? <ReasonForm danger title={t('إيقاف الكليبر مؤقتاً', 'Suspend the clipper')} label={t('سبب الإيقاف', 'Reason')} hint={t('يقرؤه الكليبر في لوحته.', 'The clipper reads it in their dashboard.')} yes={t('أوقفه مؤقتاً', 'Suspend')} onYes={() => { setForm(null); onSuspend(true); }} onNo={() => setForm(null)} />
      : form === 'accept' ? <div className="grid w-full animate-fade gap-2.5"><p className="text-small font-semibold">{t('يرى الحملات المفتوحة ويستطيع الانضمام إليها. هل تقبله؟', 'They will see open campaigns and can join them. Accept?')}</p><div className="flex gap-2"><Button v="ok" icon="check" className="flex-1" onClick={() => { setForm(null); onAccept(); }}>{t('نعم، اقبله', 'Yes, accept')}</Button><Button v="secondary" onClick={() => setForm(null)}>{t('تراجع', 'Back')}</Button></div></div>
        : x.status === 'applied' ? <><Button v="ok" icon="check" className="flex-1" onClick={() => setForm('accept')}>{t('اقبل الطلب', 'Accept')}</Button><Button v="danger" onClick={() => setForm('refuse')}>{t('ارفض', 'Reject')}</Button></>
          : x.status === 'suspended' ? <Button className="flex-1" onClick={() => onSuspend(false)}>{t('أعد تفعيله', 'Reinstate')}</Button>
            : <Button v="danger" className="flex-1" onClick={() => setForm('suspend')}>{t('أوقفه مؤقتاً', 'Suspend')}</Button>;
  return (
    <Drawer id={x.handle} open onClose={onClose} title={x.handle} footer={footer} head={<div className="flex items-center gap-3"><Thumb media={stills(x)[0]!} className="h-[78px] w-11" /><div className="min-w-0"><p className="d-4 truncate"><Handle>{x.handle}</Handle></p><p className="mb-1 text-small text-muted">{p(x.city)}{t('، سجّل ', ', signed up ')}{formatDay(x.joined, lang)}</p>{badge}</div></div>}>
      {x.note && x.status === 'applied' && <p className="mb-5 border-s-2 border-line ps-3 text-[15px] leading-relaxed">{p(x.note)}</p>}
      {x.samples && <><DrawerTitle note={t('سلّمها مع طلبه', 'Sent with the application')}>{t('نماذج من عمله', 'Samples of work')}</DrawerTitle><ul className="flex gap-2">{x.samples.map((m) => <li key={m} className="w-[31%]"><Thumb media={m} className="aspect-[9/16] w-full !rounded-[10px]" /><p className="mt-1 line-clamp-1 text-micro text-muted">{p(title(m))}</p></li>)}</ul></>}
      {flags > 0 && <p className="mb-4 flex min-h-11 items-center gap-2 rounded-control bg-no-bg px-3.5 text-small font-semibold text-no-fg"><Icon name="flag" size={16} />{t(flags === 1 ? 'عليه بلاغ مفتوح، فيتوقف سحبه حتى يُحسم' : `عليه ${flags} بلاغات مفتوحة`, `${flags} open flag${flags > 1 ? 's' : ''}; withdrawals wait until it is settled`)}</p>}
      {x.accepted > 0 && (
        <Sums items={[[t('مستحق', 'Owed'), x.due], [t('قيد السحب', 'In withdrawal'), x.withdrawing], [t('مدفوع', 'Paid'), x.paid]]} />
      )}
      {requests.length > 0 && <a href={href('admin', 'withdrawals')} className="mt-3 flex min-h-11 items-center justify-between gap-2 rounded-control bg-blue-100 px-3.5 text-small font-semibold text-blue-700 hover:underline"><span>{t('طلب سحب', 'Withdrawal')} <span className="fig">{requests[0]!.id}</span></span><Icon name="chevron" size={15} /></a>}
      {own.length > 0 && <><DrawerTitle note={counted(x.accepted, CLIPS, lang)}>{t('مقاطع مقبولة', 'Accepted clips')}</DrawerTitle><ul className="flex gap-1.5">{own.map((c) => <li key={c.id} className="w-1/5"><ClipThumb x={c} list={own.map((y) => y.id)} audience="agency" glyph="sm" className="w-full" /></li>)}</ul></>}
      {byCampaign.length > 0 && <><DrawerTitle>{t('حملاته', 'Campaigns')}</DrawerTitle><ul className="divide-y divide-line-soft">{byCampaign.map((w) => <li key={w.c.id} className="flex items-center gap-3 py-2 text-small"><Thumb media={w.c.media} className="h-9 w-7" /><span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-medium">{p(w.c.name)}</span><span className="text-micro text-muted">{counted(w.n, CLIPS, lang)}</span></span><Count v={w.views} className="text-[15px]" /></li>)}</ul></>}
      <DrawerTitle>{t('حساباته', 'Accounts')}</DrawerTitle>
      <Facts rows={x.platforms.map((k) => [p({ ar: { tiktok: 'تيك توك', instagram: 'إنستغرام', youtube: 'يوتيوب' }[k], en: { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube' }[k] }), x.status === 'applied' ? <span key={k} className="font-normal text-muted">{t('يُوثَّق بعد القبول', 'Verified once accepted')}</span> : <span key={k} className="inline-flex items-center gap-1.5 text-ok-fg"><Icon name="shield" size={15} />{t('موثَّق', 'Verified')}</span>] as const)} />
    </Drawer>
  );
}
