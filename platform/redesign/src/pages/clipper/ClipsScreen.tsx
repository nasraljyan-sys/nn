import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useApp } from '@/app/state';
import { clipReward, readings, type ClipStatus } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Spark } from '@/ui/charts';
import { Icon } from '@/ui/icons';
import { Button, ClipStatusBadge, Count, cx, Empty, FilterChip, Money, PlatformTag, SourceTag } from '@/ui/kit';
import { campaignOf, Formula, SubmitFloat, SubmitLink, Thumb, TimeLeft, Timeline, Txt, useDay, useSteps } from './parts';
import { addDays, APPEAL_DAYS, partsOf, useClipper, type MyClip } from './store';

type Show = 'all' | ClipStatus;
type SortKey = 'date' | 'views' | 'reward';
const reach = (x: MyClip) => x.views || x.reading || 0;
const earned = (x: MyClip) => (x.status === 'approved' ? clipReward(x).total : 0);

/** The trend column needs room; its cells and the full-width row must agree on whether it is there. */
function useWide() {
  const mq = useMemo(() => matchMedia('(min-width: 64rem)'), []);
  return useSyncExternalStore((f) => { mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, () => mq.matches, () => true);
}

export function ClipsScreen() {
  const { t } = useApp();
  const { mine, opened, openClip } = useClipper();
  const [show, setShow] = useState<Show>('all');
  const [sort, setSort] = useState<{ key: SortKey; up: boolean }>({ key: 'date', up: false });
  const wide = useWide();
  const count = (s: Show) => (s === 'all' ? mine.length : mine.filter((x) => x.status === s).length);
  const rows = useMemo(() => {
    const val = (x: MyClip) => (sort.key === 'date' ? Date.parse(x.postedAt) : sort.key === 'views' ? reach(x) : earned(x));
    return mine.filter((x) => show === 'all' || x.status === show).sort((a, b) => (val(b) - val(a)) * (sort.up ? -1 : 1));
  }, [mine, show, sort]);
  const ids = rows.filter((x) => !x.local).map((x) => x.id);
  const labels: Record<Show, string> = { all: t('الكل', 'All'), changes: t('بحاجة لتعديل', 'Needs an edit'), review: t('قيد المراجعة', 'Under review'), approved: t('مقبولة', 'Accepted'), rejected: t('مرفوضة', 'Rejected') };
  const flip = (id: string) => openClip(opened === id ? null : id);
  const head = (key: SortKey, label: string, className = '') => (
    <th scope="col" aria-sort={sort.key === key ? (sort.up ? 'ascending' : 'descending') : 'none'} className={cx('px-3 font-normal', className)}>
      <button type="button" onClick={() => setSort((s) => ({ key, up: s.key === key ? !s.up : false }))} className={cx('inline-flex min-h-10 items-center gap-1 rounded-chip', sort.key === key ? 'font-semibold text-ink' : 'hover:text-ink')}>{label}<Icon name={sort.key === key ? 'down' : 'sort'} size={14} className={cx('transition-transform duration-150', sort.key === key && sort.up && 'rotate-180')} /></button>
    </th>
  );
  return (
    <>
      <ScreenHead title={t('مقاطعي', 'My clips')} actions={<SubmitLink className="max-md:hidden" />} />
      <div role="group" aria-label={t('الحالة', 'State')} className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:px-0.5">
        {(['all', 'changes', 'review', 'approved', 'rejected'] as Show[]).map((s) => <FilterChip key={s} on={show === s} onClick={() => setShow(s)}>{labels[s]}<span className="fig">{count(s)}</span></FilterChip>)}
      </div>
      {!rows.length ? <div className="rounded-card bg-surface ring-1 ring-line"><Empty icon="clip" title={t('لا مقاطع هنا', 'No clips here')} body={t('اختر حالة أخرى، أو اعرض مقاطعك كلها.', 'Choose another state, or show all your clips.')} action={<Button v="secondary" onClick={() => setShow('all')}>{t('اعرض كل المقاطع', 'Show all clips')}</Button>} /></div> : (
        <>
          <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line max-md:hidden">
            <table className="w-full table-fixed border-collapse text-start">
              <caption className="sr-only">{t('مقاطعي: الحالة والمشاهدات والمكافأة', 'My clips: state, views and reward')}</caption>
              <colgroup><col /><col className="w-[142px] lg:w-[150px]" />{wide && <col className="w-[110px]" />}<col className="w-[160px] lg:w-[190px]" /><col className="w-[134px] lg:w-[140px]" /><col className="w-[60px]" /></colgroup>
              <thead className="border-b border-line text-start text-micro text-muted"><tr>
                {head('date', t('المقطع', 'Clip'), 'ps-5 text-start')}
                <th scope="col" className="px-3 text-start font-normal">{t('الحالة', 'State')}</th>
                {wide && <th scope="col" className="px-3 text-start font-normal">{t('الاتجاه', 'Trend')}</th>}
                {head('views', t('المشاهدات', 'Views'), 'text-start')}
                {head('reward', t('المكافأة', 'Reward'), 'text-start')}
                <th scope="col"><span className="sr-only">{t('المسار', 'Progress')}</span></th>
              </tr></thead>
              {rows.map((x) => <TableRow key={x.id} x={x} ids={ids} wide={wide} open={opened === x.id} onToggle={() => flip(x.id)} />)}
            </table>
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line md:hidden">
            {rows.map((x) => <PhoneRow key={x.id} x={x} ids={ids} open={opened === x.id} onToggle={() => flip(x.id)} />)}
          </ul>
        </>
      )}
      <SubmitFloat />
    </>
  );
}

function Views({ x }: { x: MyClip }) {
  const { t } = useApp();
  if (!reach(x)) return <span className="text-small text-muted">{t('لا قراءة بعد', 'No reading yet')}</span>;
  return <><p className="leading-none"><Count v={reach(x)} className="text-[19px]" /></p>{x.views ? <SourceTag source={x.source} className="mt-1.5" /> : <p className="mt-1.5 text-micro text-muted">{t('آخر قراءة، لم تُعتمد', 'Latest reading, not approved')}</p>}</>;
}
function RewardCell({ x }: { x: MyClip }) {
  const { t } = useApp();
  if (x.status === 'approved') return <Money v={earned(x)} className="text-[17px] lg:text-[19px]" />;
  return <span className="text-small text-muted">{x.status === 'rejected' ? t('لا مكافأة', 'No reward') : t('بعد القبول', 'Once accepted')}</span>;
}
function TableRow({ x, ids, wide, open, onToggle }: { x: MyClip; ids: string[]; wide: boolean; open: boolean; onToggle: () => void }) {
  const { t, p, motion } = useApp();
  const day = useDay();
  const row = useRef<HTMLTableSectionElement>(null);
  // Arriving from a notification or the home screen: bring the opened clip into view once.
  useEffect(() => { if (open) row.current?.scrollIntoView({ block: 'nearest' }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return (
    <tbody ref={row} className={cx('border-b border-line-soft last:border-0', open && 'bg-paper')}>
      <tr className="transition-colors hover:bg-paper">
        <th scope="row" className="py-2.5 ps-5 pe-3 text-start font-normal"><div className="flex items-center gap-4"><Thumb x={x} list={ids} className="w-10 shrink-0" /><span className="min-w-0"><span className="block truncate font-semibold">{p(x.title)}</span><span className="mt-0.5 flex items-center gap-2 text-micro text-muted"><PlatformTag name={x.platform} withName={false} /><span className="truncate">{p(campaignOf(x).name)}</span><span className="shrink-0"><Txt>{day(x.postedAt)}</Txt></span></span></span></div></th>
        <td className="px-3"><ClipStatusBadge s={x.status} />{x.status === 'changes' && !!x.fixHours && <TimeLeft hours={x.fixHours} className="mt-1.5" />}</td>
        {wide && <td className="px-3">{reach(x) > 0 && <Spark values={readings(x)} className={x.status === 'approved' ? 'text-blue-600' : 'text-muted/60'} />}</td>}
        <td className="px-3"><Views x={x} /></td>
        <td className="px-3"><RewardCell x={x} /></td>
        <td className="pe-3 text-end"><button type="button" aria-expanded={open} aria-label={t(`مسار: ${x.title.ar}`, `Progress: ${p(x.title)}`)} onClick={onToggle} className="inline-grid size-11 place-items-center rounded-control hover:bg-line-soft"><Icon name="down" size={18} className={cx('transition-transform duration-200', open && 'rotate-180')} /></button></td>
      </tr>
      {open && <tr><td colSpan={wide ? 6 : 5} className="px-5 pt-3 pb-6"><div className={motion === 'full' ? 'animate-fade' : ''}><Progress x={x} /></div></td></tr>}
    </tbody>
  );
}
function PhoneRow({ x, ids, open, onToggle }: { x: MyClip; ids: string[]; open: boolean; onToggle: () => void }) {
  const { t, p, motion } = useApp();
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => { if (open && row.current?.offsetParent) row.current.scrollIntoView({ block: 'center' }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return (
    <li ref={row} className={cx('p-3.5', open && 'bg-paper')}>
      <div className="flex gap-3.5">
        <Thumb x={x} list={ids} className="w-[60px] shrink-0 self-start" />
        <button type="button" aria-expanded={open} onClick={onToggle} className="min-w-0 flex-1 text-start">
          <span className="flex items-start justify-between gap-2"><span className="font-semibold leading-snug">{p(x.title)}</span><Icon name="down" size={18} className={cx('mt-0.5 text-muted transition-transform duration-200', open && 'rotate-180')} /></span>
          <span className="mt-1 flex items-center gap-2 text-micro text-muted"><PlatformTag name={x.platform} withName={false} /><span className="truncate">{p(campaignOf(x).name)}</span></span>
          <span className="mt-2 flex flex-wrap items-center gap-2"><ClipStatusBadge s={x.status} />{x.status === 'changes' && !!x.fixHours && <TimeLeft hours={x.fixHours} />}</span>
          {reach(x) > 0 && x.status !== 'changes' && <span className="mt-2 flex items-baseline justify-between gap-2"><span className="text-micro text-muted"><Count v={reach(x)} className="text-[17px] text-ink" /> {x.views ? t('مشاهدة معتمدة', 'approved views') : t('لم تُعتمد بعد', 'not approved yet')}</span>{x.status === 'approved' && <Money v={earned(x)} className="text-[17px]" />}</span>}
        </button>
      </div>
      {open && <div className={cx('mt-4 border-t border-line pt-4', motion === 'full' && 'animate-fade')}><Progress x={x} /></div>}
    </li>
  );
}

/** Where this clip stands, and what each approved reading came to. */
function Progress({ x }: { x: MyClip }) {
  const { t, p } = useApp();
  const day = useDay();
  const steps = useSteps(x);
  const { setSheet, appealed } = useClipper();
  const rows = partsOf(x.id);
  const terms = campaignOf(x);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
      <div className="min-w-0">
        <Timeline steps={steps} />
        {x.url && <p className="mt-4 text-small text-muted">{t('الرابط', 'Link')}: <span dir="ltr" className="break-all">{x.url}</span></p>}
      </div>
      <div className="min-w-0 lg:border-s lg:border-line lg:ps-8">
        {rows.length > 0 && (
          <ul className="grid gap-3.5">
            {rows.map((r) => (
              <li key={r.id}>
                <Formula views={r.to - r.from} terms={terms} total={r.amount} className="block text-small rtl:text-end" />
                <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 text-micro text-muted">
                  <span><Txt>{r.from ? t(`قراءة ${day(r.approvedAt)}: من ${formatCount(r.from)} إلى ${formatCount(r.to)}`, `Reading of ${day(r.approvedAt)}: ${formatCount(r.from)} to ${formatCount(r.to)}`) : t(`قراءة ${day(r.approvedAt)}: ${formatCount(r.to)} مشاهدة`, `Reading of ${day(r.approvedAt)}: ${formatCount(r.to)} views`)}</Txt></span>
                  <span className={cx('whitespace-nowrap font-semibold', r.released ? 'text-ok-fg' : 'text-wait-fg')}><Txt>{r.released ? t(`أُتيحت ${day(r.releaseAt)}`, `Available since ${day(r.releaseAt)}`) : t(`تتاح ${day(r.releaseAt)}`, `Available ${day(r.releaseAt)}`)}</Txt></span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {x.status === 'review' && <p className="text-small text-muted">{t('يراجعه شخص من فريق الوكالة. لا تُحتسب مكافأة قبل القبول واعتماد القراءة.', 'A person on the agency team reviews it. No reward counts before acceptance and an approved reading.')}</p>}
        {(x.status === 'changes' || x.status === 'rejected') && x.reason && (
          <div>
            <p className="font-semibold">{p(x.reason.text)}</p>
            <p className="mt-0.5 mb-3 text-small text-muted"><Txt>{p(x.reason.note)}</Txt></p>
            {x.status === 'changes' ? <Button onClick={() => setSheet({ kind: 'fix', id: x.id })}>{t('عدّله وأعد التسليم', 'Fix and resubmit')}</Button>
              : appealed.has(x.id) ? <p role="status" className="inline-flex items-center gap-2 text-small font-semibold text-wait-fg"><Icon name="scale" size={17} />{t('اعتراضك بانتظار القرار', 'Your appeal awaits a decision')}</p>
                : <div className="flex flex-wrap items-center gap-3"><Button v="secondary" icon="scale" onClick={() => setSheet({ kind: 'appeal', id: x.id })}>{t('اعترض', 'Appeal')}</Button><span className="text-micro text-muted"><Txt>{t(`حتى ${day(addDays(x.reviewedAt ?? x.postedAt, APPEAL_DAYS))}`, `Until ${day(addDays(x.reviewedAt ?? x.postedAt, APPEAL_DAYS))}`)}</Txt></span></div>}
          </div>
        )}
      </div>
    </div>
  );
}
