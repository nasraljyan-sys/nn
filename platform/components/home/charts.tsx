'use client';

import { css, refs } from './css';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { useApp } from './app';
import { formatCount } from './rules';
import { cx } from './kit';

/** Fixed order, brand colours only. Identity is also given by legend, order and direct labels. */
export const SERIES = ['var(--color-blue-600)', 'var(--color-blue-300)', 'var(--color-ink)'] as const;

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}
/** True once the element has been on screen. Drives the one-time drawing of a chart. */
export function useSeen<T extends Element>(margin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}
function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
/** 212000 → "212K". Used on axes and in tight cells; exact values stay in tables and tooltips. */
export function useCompact() {
  const { t } = useApp();
  return (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(2)}${t('parts.m')}` : v >= 1000 ? `${+(v / 1000).toFixed(v < 100000 ? 1 : 0)}${t('parts.k')}` : String(v));
}

export function Legend({ items, className = '' }: { items: { label: ReactNode; color: string }[]; className?: string }) {
  return <ul className={cx('flex flex-wrap gap-x-4 gap-y-1 text-micro text-muted', className)}>{items.map((x, i) => <li key={i} className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-[3px]" ref={css({ background: x.color })} />{x.label}</li>)}</ul>;
}

export interface Series { key: string; label: string; color: string; values: number[] }
/**
 * Columns over time, stacked by series. Time runs in the reading direction, like every other
 * chart in the product. Pointer and arrow keys show the exact day; a table view is one tap away.
 */
export function TimeColumns({ days, series, height = 220, unit, caption, onDark = false }: { days: string[]; series: Series[]; height?: number; unit: string; caption: string; onDark?: boolean }) {
  const { dir, motion, t } = useApp();
  const compact = useCompact();
  const [box, w] = useWidth<HTMLDivElement>();
  const [seenRef, seen] = useSeen<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const id = useId();
  const totals = useMemo(() => days.map((_, i) => series.reduce((s, x) => s + (x.values[i] ?? 0), 0)), [days, series]);
  const max = niceMax(Math.max(...totals, 1));
  const rtl = dir === 'rtl';
  const padY = 8, axis = rtl ? 54 : 46, bottom = 24, H = height - bottom, inner = Math.max(w - axis, 10);
  const step = inner / days.length, bw = Math.max(3, Math.min(26, step - 3));
  const X = (i: number) => (rtl ? w - axis - (i + 1) * step + (step - bw) / 2 : axis + i * step + (step - bw) / 2);
  const Y = (v: number) => padY + (H - padY) * (1 - v / max);
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = rtl ? r.right - axis - e.clientX : e.clientX - r.left - axis;
    setAt(Math.max(0, Math.min(days.length - 1, Math.floor(x / step))));
  };
  const key = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : e.key === 'ArrowRight' ? (rtl ? -1 : 1) : 0;
    if (!d) return;
    e.preventDefault();
    setAt((v) => Math.max(0, Math.min(days.length - 1, (v ?? (d > 0 ? -1 : days.length)) + d)));
  };
  const every = Math.max(1, Math.ceil(days.length / Math.max(2, Math.floor(inner / 74))));
  const tipX = at === null ? 0 : X(at) + bw / 2;
  const soft = onDark ? 'text-blue-on' : 'text-muted';
  return (
    <div ref={seenRef} className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        {series.length > 1 ? <Legend items={series} className={onDark ? 'text-blue-on' : ''} /> : <span className={cx('text-micro', soft)}>{unit}</span>}
        <button type="button" aria-pressed={table} onClick={() => setTable((v) => !v)} className={cx('min-h-8 rounded-chip px-2 text-micro font-semibold', onDark ? 'text-surface hover:bg-surface/12' : 'text-blue-700 hover:bg-blue-100')}>{table ? t('parts.showChart') : t('parts.showTable')}</button>
      </div>
      <div ref={refs(box, css({ height }))} className="relative">
        {table ? (
          <div className="h-full overflow-auto" tabIndex={0} role="region" aria-label={caption}>
            <table className="w-full text-small"><caption className="sr-only">{caption}</caption>
              <thead className={cx('text-micro', soft)}><tr><th scope="col" className="py-1 text-start font-semibold">{t('parts.day')}</th>{series.map((s) => <th key={s.key} scope="col" className="py-1 text-end font-semibold">{s.label}</th>)}</tr></thead>
              <tbody>{days.map((d, i) => <tr key={d} className={cx('border-t', onDark ? 'border-surface/15' : 'border-line-soft')}><th scope="row" className="py-1 text-start font-normal">{d}</th>{series.map((s) => <td key={s.key} className="py-1 text-end"><span className="fig">{formatCount(s.values[i] ?? 0)}</span></td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : w > 0 && (
          <svg width={w} height={height} role="img" aria-labelledby={id} tabIndex={0} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)} className="block max-w-full touch-pan-y rounded-chip">
            <title id={id}>{caption}</title>
            {[0, 0.5, 1].map((f) => (
              <g key={f} className={soft}>
                <line x1={rtl ? 0 : axis} x2={rtl ? w - axis : w} y1={Y(max * f)} y2={Y(max * f)} stroke="currentColor" strokeOpacity={f ? 0.16 : 0.4} />
                <text x={rtl ? w - axis + 8 : axis - 8} y={Y(max * f) + 4} textAnchor="end" direction={rtl ? 'rtl' : 'ltr'} fontSize="11" fill="currentColor">{compact(max * f)}</text>
              </g>
            ))}
            {days.map((d, i) => {
              let acc = 0;
              return (
                <g key={d} opacity={at === null || at === i ? 1 : 0.42} ref={css({ transition: 'opacity 120ms' })}>
                  <g ref={css({ transformOrigin: `0 ${Y(0)}px`, transform: seen || motion === 'calm' ? 'none' : 'scaleY(0)', transition: motion === 'full' ? `transform 620ms var(--ease-out-soft) ${i * 14}ms` : 'none' })}>
                    {series.map((s) => {
                      const v = s.values[i] ?? 0; const y0 = Y(acc); acc += v; const y1 = Y(acc);
                      return <rect key={s.key} x={X(i)} y={y1} width={bw} height={Math.max(0, y0 - y1 - (acc > v ? 1.5 : 0))} rx={Math.min(2.5, bw / 3)} fill={s.color} />;
                    })}
                  </g>
                  {i % every === 0 && <text x={X(i) + bw / 2} y={height - 6} textAnchor="middle" fontSize="11" fill="currentColor" className={soft}>{d}</text>}
                </g>
              );
            })}
          </svg>
        )}
        {at !== null && !table && (
          <div className="pointer-events-none absolute top-0 z-10 w-44 rounded-control bg-ink p-2.5 text-micro text-surface shadow-float" ref={css({ insetInlineStart: undefined, left: Math.max(0, Math.min(w - 176, tipX - 88)) })}>
            <p className="mb-1 flex justify-between font-semibold"><span>{days[at]}</span><span className="fig">{formatCount(totals[at] ?? 0)}</span></p>
            {series.length > 1 && series.map((s) => <p key={s.key} className="flex items-center justify-between text-blue-on"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-[2px] ring-1 ring-surface/40" ref={css({ background: s.color })} />{s.label}</span><span className="fig">{formatCount(s.values[at] ?? 0)}</span></p>)}
          </div>
        )}
      </div>
    </div>
  );
}

/** Horizontal comparison with the value written beside each bar. */
export function BarList({ rows, format = formatCount, onPick, active }: { rows: { key: string; label: ReactNode; value: number; color?: string; note?: ReactNode }[]; format?: (v: number) => string; onPick?: (key: string) => void; active?: string | null }) {
  const [ref, seen] = useSeen<HTMLUListElement>();
  const { motion } = useApp();
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul ref={ref} className="grid gap-1">
      {rows.map((r, i) => {
        const body = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-small"><span className="min-w-0 truncate font-medium">{r.label}</span><span className="fig text-[15px]">{format(r.value)}</span></span>
            <span className="mt-1 block h-2 overflow-hidden rounded-full bg-line-soft"><span className="block h-full rounded-full" ref={css({ width: `${(r.value / max) * 100}%`, background: r.color ?? SERIES[0], transformOrigin: 'var(--bar-origin)', transform: seen || motion === 'calm' ? 'none' : 'scaleX(0)', transition: motion === 'full' ? `transform 560ms var(--ease-out-soft) ${i * 60}ms` : 'none' })} /></span>
            {r.note && <span className="mt-1 block text-micro text-muted">{r.note}</span>}
          </>
        );
        return <li key={r.key}>{onPick ? <button type="button" aria-pressed={active === r.key} onClick={() => onPick(r.key)} className={cx('block w-full rounded-control px-2.5 py-2 text-start transition-colors', active === r.key ? 'bg-blue-100' : 'hover:bg-line-soft')}>{body}</button> : <div className="px-0.5 py-1.5">{body}</div>}</li>;
      })}
    </ul>
  );
}

/** A small trend beside a number. Decorative: the number next to it carries the value. */
export function Spark({ values, width = 84, height = 28, className = 'text-blue-600' }: { values: number[]; width?: number; height?: number; className?: string }) {
  const { dir } = useApp();
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => { const x = 2 + (i / Math.max(1, values.length - 1)) * (width - 4); return [dir === 'rtl' ? width - x : x, height - 3 - (v / max) * (height - 6)] as const; });
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const last = pts[pts.length - 1]!, first = pts[0]!;
  return <svg width={width} height={height} aria-hidden="true" className={cx('block shrink-0', className)}><path d={`${line}L${last[0]} ${height}L${first[0]} ${height}Z`} fill="currentColor" opacity=".12" /><path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><circle cx={last[0]} cy={last[1]} r="2.8" fill="currentColor" /></svg>;
}
