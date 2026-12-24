/**
 * Compact parts of the admin dashboard: the table, its filters, inline figures, waiting time,
 * the side drawer and the keyboard. Dense by default; every one has a phone form.
 */
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useApp, type Lang } from '@/app/state';
import type { MediaKey, Pair } from '@/data/demo';
import { formatAmount, formatCount } from '@/data/rules';
import { Icon, type IconName } from '@/ui/icons';
import { Button, cx, Field, IconButton, Tag, Textarea } from '@/ui/kit';
import { Poster } from '@/video/viewer';
import { queue, QUEUE_TYPES, type QueueItem, type QueueType } from './nav';

/* ── What is still open in this visit ────────────────────────────────────── */
export interface Activity { text: Pair; media?: MediaKey; n: number }
interface AdminState {
  open: QueueItem[];
  counts: Record<QueueType, number>;
  isDone: (id: string) => boolean;
  /** Takes one item off every list and count: finish('w1'). Local to this visit, nothing is saved. */
  finish: (...ids: string[]) => void;
  assigned: Record<string, string>;
  assign: (ids: string[], person: string) => void;
  /** What was done in this visit, newest first. */
  activity: Activity[];
  record: (text: Pair, media?: MediaKey) => void;
  hotkeys: boolean;
  setHotkeys: (on: boolean) => void;
}
const Ctx = createContext<AdminState | null>(null);
export function useAdmin(): AdminState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdmin outside AdminProvider');
  return v;
}
export function AdminProvider({ children }: { children: ReactNode }) {
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const [assigned, setAssigned] = useState<Record<string, string>>({});
  const [activity, setActivity] = useState<Activity[]>([]);
  const [hotkeys, setHotkeys] = useState(true);
  const record = useCallback((text: Pair, media?: MediaKey) => setActivity((s) => [{ text, media, n: s.length }, ...s]), []);
  const finish = useCallback((...ids: string[]) => setDone((s) => new Set([...s, ...ids])), []);
  const assign = useCallback((ids: string[], person: string) => setAssigned((s) => ({ ...s, ...Object.fromEntries(ids.map((id) => [id, person])) })), []);
  const value = useMemo<AdminState>(() => {
    const open = queue.filter((x) => !done.has(x.id));
    const counts = Object.fromEntries(QUEUE_TYPES.map((k) => [k, open.filter((x) => x.type === k).length])) as Record<QueueType, number>;
    return { open, counts, isDone: (id) => done.has(id), finish, assigned, assign, activity, record, hotkeys, setHotkeys };
  }, [done, assigned, activity, hotkeys, finish, assign, record]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** «العمل الآن» opens a screen on one record: aim('c13') before leaving, takeAim() where it lands. */
let aimed: string | null = null;
export function aim(id: string) { aimed = id; }
export function takeAim(): string | null { const v = aimed; queueMicrotask(() => { aimed = null; }); return v; }

/* ── Words ───────────────────────────────────────────────────────────────── */
export interface Forms { one: string; two: string; few: string; many: string; other?: string; en: [one: string, other: string] }
/** «مقطع واحد»، «مقطعان»، «3 مقاطع»، «11 مقطعاً»، «100 مقطع». */
export function counted(n: number, f: Forms, lang: Lang): string {
  if (lang === 'en') return `${formatCount(n)} ${n === 1 ? f.en[0] : f.en[1]}`;
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  const r = n % 100;
  return `${formatCount(n)} ${r >= 3 && r <= 10 ? f.few : r >= 11 ? f.many : (f.other ?? f.many)}`;
}
export const CLIPS: Forms = { one: 'مقطع واحد', two: 'مقطعان', few: 'مقاطع', many: 'مقطعاً', other: 'مقطع', en: ['clip', 'clips'] };
export const CAMPAIGNS: Forms = { one: 'حملة واحدة', two: 'حملتان', few: 'حملات', many: 'حملة', en: ['campaign', 'campaigns'] };
export const HOURS: Forms = { one: 'ساعة', two: 'ساعتان', few: 'ساعات', many: 'ساعة', en: ['hour', 'hours'] };

/* ── Small pieces ────────────────────────────────────────────────────────── */
export function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const f = () => setOn(mq.matches);
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, [query]);
  return on;
}
export const usePhone = () => useMedia('(max-width: 47.99rem)');

/** A still beside a name. The name next to it carries the meaning. */
export function Thumb({ media, className = 'h-10 w-8' }: { media: MediaKey; className?: string }) {
  return <span aria-hidden="true" className={cx('relative block shrink-0 overflow-hidden rounded-[6px] bg-ink', className)}><Poster media={media} /></span>;
}
/** Stands in the poster's place for rows that have no clip. */
export function ThumbIcon({ icon, className = 'h-10 w-8' }: { icon: IconName; className?: string }) {
  return <span aria-hidden="true" className={cx('grid shrink-0 place-items-center text-muted', className)}><Icon name={icon} size={20} /></span>;
}
/** A few stills, overlapped: what this person or client is working on. */
export function Stack({ media, max = 3, className = 'h-9 w-7' }: { media: MediaKey[]; max?: number; className?: string }) {
  const list = [...new Set(media)].slice(0, max);
  return <span aria-hidden="true" className="flex">{list.map((m, i) => <Thumb key={m} media={m} className={cx(className, 'ring-2 ring-surface', i > 0 && '-ms-2')} />)}</span>;
}
export const Handle = ({ children, className = '' }: { children: string; className?: string }) => <bdi dir="ltr" className={className}>{children}</bdi>;

/** Waiting time against its target. Past the target it says «متأخر», in words as well as colour. */
export function Age({ hours, target, className = '', bar = true }: { hours: number; target: number; className?: string; bar?: boolean }) {
  const { t, lang } = useApp();
  const late = hours > target;
  const text = counted(hours, HOURS, lang).split(/(\d+)/);
  return (
    <span className={cx('inline-grid gap-1 align-middle', className)}>
      <span className={cx('flex items-baseline gap-1.5 whitespace-nowrap text-small leading-none', late ? 'font-semibold text-no-fg' : 'text-ink')}>
        <span>{text.map((x, i) => (/^\d+$/.test(x) ? <span key={i} className="fig text-[15px]">{x}</span> : x))}</span>
        {late && <span className="text-micro leading-none">{t('متأخر', 'Late')}</span>}
      </span>
      {bar && <span aria-hidden="true" className="block h-[3px] w-20 overflow-hidden rounded-full bg-line"><span className={cx('block h-full rounded-full', late ? 'bg-no-fg' : hours / target > 0.75 ? 'bg-wait-fg' : 'bg-blue-300')} style={{ width: `${Math.min(100, (hours / target) * 100)}%` }} /></span>}
      <span className="sr-only">{t(`، الهدف ${counted(target, HOURS, 'ar')}`, `, target ${target} hours`)}</span>
    </span>
  );
}

/* ── Figures in one line, separated by hairlines ─────────────────────────── */
export interface KpiItem { key: string; label: string; value: ReactNode; note?: ReactNode; alert?: boolean; /** Left out on phones, where three figures fit. */ wideOnly?: boolean }
export function Kpi({ items, label, className = '' }: { items: KpiItem[]; label: string; className?: string }) {
  const { t } = useApp();
  return (
    <dl aria-label={label} className={cx('flex border-y border-line', className)}>
      {items.map((x) => (
        <div key={x.key} className={cx('min-w-0 flex-1 flex-col-reverse justify-end border-s border-line px-3 py-2.5 first:border-s-0 first:ps-0 last:pe-0 md:px-3 xl:px-5', x.wideOnly ? 'hidden md:flex' : 'flex')}>
          <dt className="mt-1 truncate text-micro text-muted">{x.label}{x.note && <span className="max-xl:hidden">{t('، ', ', ')}{x.note}</span>}</dt>
          <dd className={cx('text-[22px] leading-none md:text-[25px]', x.alert && 'text-no-fg')}>{x.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ── Filters: one row, scrolls sideways on phones ────────────────────────── */
export interface FilterOption<V extends string> { v: V; label: string; count?: number }
export function FilterBar<V extends string>({ label, options, value, onChange, search, end, className = '' }: {
  label: string; options?: FilterOption<V>[]; value?: V; onChange?: (v: V) => void;
  search?: { value: string; onChange: (v: string) => void; placeholder: string }; end?: ReactNode; className?: string;
}) {
  const id = useId();
  return (
    <div className={cx('flex flex-wrap items-center gap-x-4 gap-y-2.5', className)}>
      {options && (
        <div role="group" aria-label={label} className="no-scrollbar -mx-4 flex min-w-0 max-w-[100vw] gap-1 overflow-x-auto px-4 py-0.5 md:mx-0 md:flex-wrap md:px-0">
          {options.map((o) => (
            <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange?.(o.v)}
              className={cx('inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] px-3 text-small font-medium transition-colors duration-150 md:min-h-8 md:px-2 md:max-xl:px-1.5', o.v === value ? 'bg-ink text-surface' : 'text-muted hover:bg-line-soft hover:text-ink')}>
              {o.label}{o.count !== undefined && <span className={cx('fig text-[13px]', o.v === value ? 'text-blue-on' : 'text-ink')}>{o.count}</span>}
            </button>
          ))}
        </div>
      )}
      {(search || end) && (
        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 max-md:basis-full">
          {end}
          {search && (
            <span className="relative block w-full md:w-60">
              <label htmlFor={id} className="sr-only">{search.placeholder}</label>
              <Icon name="search" size={16} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted" />
              <input id={id} type="search" value={search.value} onChange={(e) => search.onChange(e.target.value)} placeholder={search.placeholder} className="h-11 w-full rounded-[8px] bg-surface ps-9 pe-3 text-small ring-1 ring-inset ring-line placeholder:text-muted hover:ring-muted/40 md:h-9" />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* ── The table ───────────────────────────────────────────────────────────── */
export interface Column<T> {
  key: string;
  head: string;
  cell: (row: T) => ReactNode;
  /** Makes the column sortable by this value. */
  sort?: (row: T) => number | string;
  /** 'num' lines figures up on their last digit in both directions; 'end' is the far edge of the row. */
  align?: 'start' | 'num' | 'end' | 'center';
  /** The row's name: a row header, and the button that opens the row when onRow is given. */
  primary?: boolean;
  /** Hidden below 1280px, where the column would crowd the rest. */
  wide?: boolean;
  srHead?: boolean;
  width?: string;
  /** Cell of the totals row, over the rows now shown. */
  total?: (rows: T[]) => ReactNode;
}
export interface Selection<T> { selected: ReadonlySet<string>; onChange: (next: Set<string>) => void; label: (row: T) => string; can?: (row: T) => boolean }
export interface SortState { key: string; dir: 1 | -1 }

export function DataTable<T>({ rows, columns, rowKey, caption, onRow, activeKey, selection, renderCard, initialSort, empty, rowClass, stickyHead = false }: {
  rows: T[]; columns: Column<T>[]; rowKey: (row: T) => string; caption: string;
  onRow?: (row: T) => void; activeKey?: string | null; selection?: Selection<T>;
  /** The whole row on phones. `open` runs onRow. */
  renderCard: (row: T, open: () => void) => ReactNode;
  initialSort?: SortState; empty?: ReactNode; rowClass?: string;
  /** true: inside a scrolling box. 'page': stays under the top bar while the page scrolls (from 1280px). */
  stickyHead?: boolean | 'page';
}) {
  const { t, lang } = useApp();
  const phone = usePhone();
  const [sort, setSort] = useState<SortState | null>(initialSort ?? null);
  const by = columns.find((c) => c.key === sort?.key)?.sort;
  const list = useMemo(() => {
    if (!by || !sort) return rows;
    return [...rows].sort((a, b) => { const x = by(a), y = by(b); return (typeof x === 'string' ? x.localeCompare(String(y), lang) : x - Number(y)) * sort.dir; });
  }, [rows, by, sort, lang]);
  const toggle = (key: string, text: boolean) => setSort((s) => (s?.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: text ? 1 : -1 }));
  if (!rows.length && empty) return <>{empty}</>;

  if (phone) {
    const sortable = columns.filter((c) => c.sort);
    return (
      <>
        {sortable.length > 1 && (
          <label className="flex min-h-11 items-center justify-between gap-2 border-b border-line-soft px-4 text-micro text-muted">{t('الترتيب', 'Sort by')}
            <select value={sort ? `${sort.key}:${sort.dir}` : ''} onChange={(e) => { const [key, d] = e.target.value.split(':'); setSort(key ? { key, dir: d === '1' ? 1 : -1 } : null); }} className="h-11 max-w-[70%] bg-transparent text-end text-small font-semibold text-ink">
              {!initialSort && <option value="">{t('الأولوية', 'Priority')}</option>}
              {sortable.flatMap((c) => ([-1, 1] as const).map((d) => <option key={`${c.key}${d}`} value={`${c.key}:${d}`}>{`${c.head} ${d === 1 ? '↑' : '↓'}`}</option>))}
            </select>
          </label>
        )}
        <ul aria-label={caption} className="divide-y divide-line-soft">{list.map((r) => <li key={rowKey(r)} className="relative">{renderCard(r, () => onRow?.(r))}</li>)}</ul>
      </>
    );
  }
  const can = selection ? list.filter((r) => selection.can?.(r) ?? true) : [];
  const all = can.length > 0 && can.every((r) => selection!.selected.has(rowKey(r)));
  const some = can.some((r) => selection!.selected.has(rowKey(r)));
  const headCell = cx('h-9 border-b border-line bg-surface px-2.5 text-micro font-semibold whitespace-nowrap text-muted first:ps-4 last:pe-4', stickyHead === true && 'sticky top-0 z-10', stickyHead === 'page' && 'first:rounded-ss-card last:rounded-se-card xl:sticky xl:top-(--bar) xl:z-10');
  const al = (c: Column<T>) => (c.align === 'num' ? 'text-end rtl:text-start' : c.align === 'end' ? 'text-end' : c.align === 'center' ? 'text-center' : 'text-start');
  return (
    <table className="w-full border-separate border-spacing-0 text-small">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {selection && <th scope="col" className={cx(headCell, 'w-10')}><Check checked={all} mixed={!all && some} label={t('حدّد كل ما يقبل الإجراء الجماعي', 'Select every row that allows a batch action')} onChange={() => selection.onChange(all ? new Set() : new Set(can.map(rowKey)))} /></th>}
          {columns.map((c) => {
            const on = sort?.key === c.key;
            return (
              <th key={c.key} scope="col" style={c.width ? { width: c.width } : undefined} aria-sort={c.sort ? (on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none') : undefined} className={cx(headCell, al(c), c.wide && 'hidden xl:table-cell')}>
                {c.sort ? (
                  <button type="button" onClick={() => toggle(c.key, typeof c.sort!(rows[0]!) === 'string')} className={cx('group/s -mx-1.5 inline-flex h-7 items-center gap-1 rounded-chip px-1.5 font-semibold hover:bg-line-soft hover:text-ink', on && 'text-ink', c.align === 'num' && 'ltr:flex-row-reverse')}>
                    {c.head}<Icon name="down" size={12} className={cx('transition-[rotate,opacity] duration-150', on ? (sort.dir === 1 ? 'rotate-180' : '') : 'opacity-0 group-hover/s:opacity-60 group-focus-visible/s:opacity-60')} />
                  </button>
                ) : c.srHead ? <span className="sr-only">{c.head}</span> : c.head}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {list.map((r) => {
          const k = rowKey(r); const picked = selection?.selected.has(k); const active = activeKey === k;
          const line = 'border-b border-line-soft group-last/row:border-b-0';
          return (
            <tr key={k} data-row={k} aria-selected={undefined} onClick={onRow ? (e) => { if (!(e.target as HTMLElement).closest('button,a,input,label,select')) onRow(r); } : undefined}
              className={cx('group/row transition-colors duration-100', onRow && 'cursor-pointer', active ? 'bg-blue-100' : picked ? 'bg-line-soft' : 'hover:bg-line-soft/70 focus-within:bg-line-soft/70', rowClass)}>
              {selection && <td className={cx(line, 'ps-4 pe-2.5')}>{(selection.can?.(r) ?? true) ? <Check checked={!!picked} label={selection.label(r)} onChange={() => { const n = new Set(selection.selected); if (picked) n.delete(k); else n.add(k); selection.onChange(n); }} /> : null}</td>}
              {columns.map((c) => {
                const cls = cx(line, 'h-11 px-2.5 py-1 first:ps-4 last:pe-4', al(c), c.wide && 'hidden xl:table-cell');
                if (!c.primary) return <td key={c.key} className={cls}>{c.cell(r)}</td>;
                return <th key={c.key} scope="row" className={cx(cls, 'font-normal')}>{onRow ? <button type="button" data-row-open onClick={() => onRow(r)} aria-expanded={activeKey === undefined ? undefined : active} className="block w-full rounded-[6px] text-start">{c.cell(r)}</button> : c.cell(r)}</th>;
              })}
            </tr>
          );
        })}
      </tbody>
      {columns.some((c) => c.total) && list.length > 1 && (
        <tfoot>
          <tr className="font-semibold">
            {selection && <td />}
            {columns.map((c, i) => { const cls = cx('h-11 border-t border-line px-2.5 first:ps-4 last:pe-4', al(c), c.wide && 'hidden xl:table-cell'); return i === 0 ? <th key={c.key} scope="row" className={cls}>{c.total?.(list) ?? t('الإجمالي', 'Total')}</th> : <td key={c.key} className={cls}>{c.total?.(list)}</td>; })}
          </tr>
        </tfoot>
      )}
    </table>
  );
}
/** White surface around one table. */
export function TableBox({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cx('min-w-0 rounded-card max-xl:overflow-x-auto bg-surface ring-1 ring-line', className)}>{children}</div>;
}
export function Check({ checked, mixed = false, label, onChange }: { checked: boolean; mixed?: boolean; label: string; onChange: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <label className="-m-1 grid size-7 cursor-pointer place-items-center"><span className="sr-only">{label}</span><input ref={ref} type="checkbox" checked={checked} onChange={onChange} className="size-4 cursor-pointer accent-blue-600" /></label>;
}

/* ── Side drawer. Beside the table on wide screens, a sheet over it on small ones ── */
export function Drawer({ id, open, onClose, title, head, children, footer }: { /** Changes when another row is opened. */ id: string; open: boolean; onClose: () => void; title: string; head?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const { t, motion } = useApp();
  const wide = useMedia('(min-width: 64rem)');
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const back = useRef<HTMLElement | null>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    if (!open) return;
    const now = document.activeElement as HTMLElement | null;
    if (!ref.current?.contains(now)) back.current = now;
    ref.current?.focus({ preventScroll: true });
  }, [open, id]);
  useEffect(() => {
    if (!open) return;
    const box = ref.current;
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"][aria-modal="true"]:not([data-drawer])')) return;
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
      if (e.key !== 'Tab' || wide || !box) return;
      const all = [...box.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea')].filter((x) => !x.hasAttribute('disabled') && x.offsetParent !== null);
      const first = all[0], last = all[all.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.documentElement.style.overflow;
    if (!wide) document.documentElement.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.documentElement.style.overflow = overflow; if (back.current?.isConnected) back.current.focus({ preventScroll: true }); };
  }, [open, wide]);
  if (!open) return null;
  return (
    <>
      {!wide && <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-[75] animate-fade bg-scrim" />}
      <div ref={ref} data-drawer role="dialog" aria-modal={wide ? undefined : true} aria-labelledby={titleId} tabIndex={-1} data-lenis-prevent
        className={cx('fixed z-[80] flex flex-col overflow-hidden bg-surface shadow-float outline-none max-lg:inset-x-0 max-lg:bottom-0 max-lg:max-h-[90svh] max-lg:rounded-t-stage lg:end-0 lg:top-(--bar) lg:bottom-0 lg:w-[420px] lg:border-s lg:border-line',
          motion === 'full' && 'transition-[translate] duration-300 ease-out-soft max-lg:starting:translate-y-full lg:starting:translate-x-full lg:rtl:starting:-translate-x-full')}>
        <header className="flex items-start gap-3 border-b border-line-soft py-3 ps-5 pe-2">
          <div className="min-w-0 flex-1 self-center">{head}<h2 id={titleId} className={head ? 'sr-only' : 'd-3 truncate'}>{title}</h2></div>
          <IconButton icon="x" label={t('إغلاق', 'Close')} onClick={onClose} />
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap gap-2 border-t border-line-soft px-5 py-3 max-lg:pb-[calc(12px+env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </>
  );
}
/** Two to four figures side by side in a drawer, in riyals, marked as simulated once. */
export function Sums({ items }: { items: (readonly [label: string, halalas: number, dot?: string])[] }) {
  const { t } = useApp();
  return (
    <div>
      <dl className="flex">
        {items.map(([l, v, dot], i) => (
          <div key={l} className={cx('min-w-0 flex-1', i > 0 && 'border-s border-line-soft ps-3')}>
            <dt className="flex items-center gap-1.5 text-micro whitespace-nowrap text-muted">{dot && <span aria-hidden="true" className={cx('size-2 shrink-0 rounded-[2px]', dot)} />}{l}</dt><dd className="mt-1"><span className="fig text-[18px]">{formatAmount(v)}</span></dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 flex items-center gap-2 text-micro text-muted">{t('بالريال السعودي', 'In Saudi riyals')}<Tag>{t('محاكاة', 'Simulated')}</Tag></p>
    </div>
  );
}
/** Label and value lines inside a drawer. */
export function Facts({ rows, className = '' }: { rows: (readonly [label: string, value: ReactNode] | null | false)[]; className?: string }) {
  return <dl className={cx('divide-y divide-line-soft text-small', className)}>{rows.filter((r): r is readonly [string, ReactNode] => !!r).map(([l, v]) => <div key={l} className="flex min-h-10 items-center justify-between gap-4 py-1.5"><dt className="shrink-0 text-muted">{l}</dt><dd className="min-w-0 text-end font-medium">{v}</dd></div>)}</dl>;
}
export function DrawerTitle({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return <h3 className="mt-6 mb-1.5 flex items-baseline justify-between gap-3 text-small font-semibold first:mt-0"><span>{children}</span>{note && <span className="text-micro font-normal text-muted">{note}</span>}</h3>;
}

/** A change that needs a written reason, asked for in place. */
export function ReasonForm({ title, label, hint, yes, danger = false, onYes, onNo }: { title: string; label: string; hint: string; yes: string; danger?: boolean; onYes: (reason: string) => void; onNo: () => void }) {
  const { t } = useApp();
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => { box.current?.querySelector('textarea')?.focus(); }, []);
  return (
    <form ref={box} noValidate onSubmit={(e) => { e.preventDefault(); setTried(true); if (text.trim().length >= 3) onYes(text.trim()); }} className="grid w-full animate-fade gap-3">
      <p className="text-small font-semibold">{title}</p>
      <Field label={label} hint={hint} error={tried && text.trim().length < 3 ? t('اكتب السبب.', 'Write the reason.') : undefined}>{(ids) => <Textarea {...ids} rows={2} className="!min-h-18" value={text} onChange={(e) => setText(e.target.value)} />}</Field>
      <div className="flex gap-2"><Button type="submit" v={danger ? 'danger' : 'primary'} className="flex-1">{yes}</Button><Button v="secondary" onClick={onNo}>{t('تراجع', 'Back')}</Button></div>
    </form>
  );
}

/* ── Keyboard ────────────────────────────────────────────────────────────── */
export const Kbd = ({ children, className = '' }: { children: ReactNode; className?: string }) => <kbd dir="ltr" className={cx('inline-grid h-5 min-w-5 place-items-center rounded-[5px] px-1 font-sans text-[11px] font-semibold leading-none ring-1 ring-inset ring-current/25', className)}>{children}</kbd>;
/**
 * Single-key shortcuts by physical key, so they work under an Arabic layout too. Never fire while
 * typing, with a modifier held, or behind an open window, and can be turned off (WCAG 2.1.4).
 */
export function useHotkeys(map: Record<string, (e: KeyboardEvent) => void>, enabled = true) {
  const { hotkeys } = useAdmin();
  const latest = useRef(map);
  useEffect(() => { latest.current = map; });
  const on = enabled && hotkeys;
  useEffect(() => {
    if (!on) return;
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const el = e.target as HTMLElement;
      if (el.closest('textarea,select,[contenteditable],input:not([type="checkbox"]):not([type="radio"])')) return;
      if ((e.code === 'Space' || e.code === 'Enter') && el.closest('button,a,input,summary')) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      latest.current[e.code]?.(e);
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [on]);
}
export function KeyHelp({ keys, className = '' }: { keys: { k: string[]; label: string }[]; className?: string }) {
  const { t } = useApp();
  const { hotkeys, setHotkeys } = useAdmin();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); } };
    addEventListener('pointerdown', away);
    addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div ref={box} className={cx('relative hidden lg:block', className)}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} className="inline-flex h-9 items-center gap-2 rounded-[8px] px-2.5 text-small font-medium text-muted hover:bg-line-soft hover:text-ink">{t('اختصارات لوحة المفاتيح', 'Keyboard shortcuts')}<Kbd>?</Kbd></button>
      {open && (
        <div id={id} className="absolute end-0 top-full z-40 mt-1.5 w-64 animate-fade rounded-card bg-surface p-3 shadow-float ring-1 ring-line">
          <ul className="grid gap-0.5">{keys.map((x) => <li key={x.label} className="flex min-h-8 items-center justify-between gap-3 px-1 text-small"><span>{x.label}</span><span dir="ltr" className="flex gap-1 text-muted">{x.k.map((y) => <Kbd key={y}>{y}</Kbd>)}</span></li>)}</ul>
          <label className="mt-2 flex min-h-10 cursor-pointer items-center justify-between gap-3 border-t border-line-soft px-1 pt-2 text-small font-medium">{t('الاختصارات مفعّلة', 'Shortcuts on')}<input type="checkbox" checked={hotkeys} onChange={(e) => setHotkeys(e.target.checked)} className="size-4 accent-blue-600" /></label>
        </div>
      )}
    </div>
  );
}
