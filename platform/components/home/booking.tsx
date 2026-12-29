'use client';

import { startTransition, useActionState, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { useFormMessages } from '@/components/auth/use-form-messages';
import type { FormState } from '@/lib/errors';
import { contactAction } from '@/lib/site/actions';
import { useApp } from './app';
import { LogoMark } from '@/components/ui/logo';
import { Icon, type IconName } from './icons';
import { cx, IconButton, Segmented } from './kit';
import { card, Head, TextLink, TileButton, TileLink } from './base';

/* Stands on the advertisers' page.
   A request for a call, not a booking system: the visitor names a day and a part of it, and the campaign manager
   confirms the hour by email. It is sent as a message through the contact form's own action (lib/site/actions.ts),
   with the chosen time written into it, so the team finds it with the other requests from the site. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ]{6,20}$/;
/** How many months after this one can be asked for. */
const AHEAD = 3;

/* Days are plain "2026-12-27" strings, counted in Riyadh, so a visitor's own time zone never shifts them. */
const at = (iso: string) => new Date(`${iso}T00:00:00Z`);
const plus = (iso: string, n: number) => { const d = at(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const plusMonths = (month: string, n: number) => { const d = at(`${month}-01`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const riyadhToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** From tomorrow on, Sunday to Thursday, up to the last month shown. */
const opens = (iso: string, today: string, last: string) => iso > today && ![5, 6].includes(at(iso).getUTCDay()) && iso.slice(0, 7) <= last;

type Part = 'morning' | 'noon' | 'evening';
type Way = 'video' | 'phone';

export function Booking() {
  const h = useId();
  const { t, lang } = useApp();
  const today = useMemo(() => riyadhToday(), []);
  const first = today.slice(0, 7), last = plusMonths(first, AHEAD);
  const isOpen = (iso: string) => opens(iso, today, last);
  const firstOpen = useMemo(() => { let d = plus(today, 1); while (!opens(d, today, last)) d = plus(d, 1); return d; }, [today, last]);

  const [day, setDay] = useState(firstOpen);
  const [month, setMonth] = useState(firstOpen.slice(0, 7));
  const [part, setPart] = useState<Part | null>(null);
  const [way, setWay] = useState<Way>('video');
  const [f, setF] = useState({ name: '', email: '', phone: '', note: '', ok: false });
  const [tried, setTried] = useState(false);
  const [state, send, sending] = useActionState<FormState, FormData>(contactAction, null);
  const { formError, fieldError } = useFormMessages(state);
  const sent = state?.ok === true;
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sent) done.current?.focus(); }, [sent]);

  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB', { ...o, timeZone: 'UTC' }).format(at(iso));
  const full = (iso: string) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });
  const parts: [Part, string][] = [['morning', t('booking.morning')], ['noon', t('booking.afternoon')], ['evening', t('booking.evening')]];

  const e = {
    part: part ? undefined : t('booking.pickTimeSuits'),
    name: f.name.trim() ? undefined : t('booking.writeName'),
    email: EMAIL.test(f.email.trim()) ? undefined : t('booking.writeValidAddressSuchName'),
    phone: (way === 'video' && !f.phone.trim()) || PHONE.test(f.phone.trim()) ? undefined : t('booking.writeValidNumberUsCall'),
    ok: f.ok ? undefined : t('booking.needConsentReply'),
  };
  const submit = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (sending) return;
    setTried(true);
    const form = ev.currentTarget;
    if (!Object.values(e).some(Boolean)) {
      const data = new FormData(form);
      const time = parts.find(([k]) => k === part)![1];
      data.set('subject', t('booking.subject'));
      data.set('message', [
        t('booking.requested', { day: fmt(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), part: time }),
        t(way === 'phone' ? 'booking.wayPhone' : 'booking.wayVideo'),
        ...(f.note.trim() ? [t('booking.noteLine', { note: f.note.trim() })] : []),
      ].join('\n'));
      startTransition(() => send(data));
      return;
    }
    requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  };

  const bring: [IconName, string][] = [
    ['link', t('booking.linkContentChannelEpisodeAccount')],
    ['flag', t('booking.whatCampaignWhoShouldReach')],
    ['wallet', t('booking.roughBudgetIfHaveOne')],
  ];
  return (
    <section id="booking" aria-labelledby={h} className="scroll-mt-28 outline-none">
          <Head id={h} badge={t('booking.bookCall')} title={t('booking.pickTimeWillPlanCampaign')} sub={t('booking.bringLinkContentGoalCome')} />
          <div data-reveal className={cx(card, 'mt-10 rounded-stage md:mt-14')}>
            <form noValidate onSubmit={submit} className="grid md:max-lg:grid-cols-2 lg:min-h-[528px] lg:grid-cols-[minmax(0,0.86fr)_minmax(0,1.08fr)_minmax(0,1.36fr)]">
              {/* Who, and what to bring */}
              <div className="flex flex-col gap-5 p-5 md:col-span-2 md:p-7 lg:col-span-1">
                <div className="grid gap-3">
                  <p className="flex items-center gap-2.5 text-[15px] font-semibold"><LogoMark size={36} />{t('brand')}</p>
                  <h3 className="h-item">{t('booking.introductoryCallCampaignManager')}</h3>
                  <p className="text-[15px] leading-7 text-muted">{t('booking.listenFirstThenTellPlainly')}</p>
                </div>
                <div className="grid gap-3">
                  <p className="text-small font-semibold">{t('booking.whatBring')}</p>
                  <ul className="grid gap-2.5 md:max-lg:grid-cols-3 md:max-lg:gap-5">{bring.map(([icon, x]) => <li key={icon} className="flex gap-2.5 text-[15px] leading-6 text-muted"><Icon name={icon} size={18} className="mt-0.5 text-blue-600" />{x}</li>)}</ul>
                </div>
                {sent ? <p className="mt-auto border-t border-line pt-4 text-[15px] leading-7 text-muted">{t('booking.afterCallSendBriefWritten')}</p> : <div className="mt-auto grid gap-2">
                  <p aria-hidden="true" className="text-small font-semibold">{t('booking.howShallTalk')}</p>
                  <Segmented<Way> value={way} onChange={setWay} label={t('booking.howHoldCall')} className="grid! w-full grid-cols-2 [&>button]:min-h-10" options={[{ v: 'video', label: <><Icon name="desktop" size={17} />{t('booking.video')}</> }, { v: 'phone', label: <><Icon name="phone" size={17} />{t('booking.phone')}</> }]} />
                </div>}
              </div>

              {sent ? (
                <div ref={done} tabIndex={-1} role="status" className="grid content-center justify-items-center gap-5 p-6 text-center border-line outline-none max-lg:border-t md:col-span-2 md:p-10 lg:border-s">
                  <span className="grid size-14 place-items-center rounded-card bg-blue-600 text-surface"><Icon name="check" size={28} strokeWidth={2.4} /></span>
                  <div className="grid gap-2">
                    <p className="t-h2">{t('booking.haveRequest')}</p>
                    <p className="lead max-w-[46ch]">{t('booking.confirmDayHourEmail')} <bdi className="font-semibold text-ink">{f.email.trim()}</bdi></p>
                  </div>
                  <ul className="grid w-full max-w-[460px] divide-y divide-line rounded-card text-start ring-1 ring-line">
                    {([['calendar', full(day)], ['clock', `${parts.find(([k]) => k === part)?.[1]}${t('booking.riyadhTime')}`], [way === 'phone' ? 'phone' : 'desktop', way === 'phone' ? <>{t('booking.phoneCall')} <bdi dir="ltr">{f.phone.trim()}</bdi></> : t('booking.videoCallLinkComesConfirmation')]] as [IconName, React.ReactNode][]).map(([icon, x]) => <li key={icon} className="flex items-center gap-3 px-4 py-3 text-[15px] font-medium"><Icon name={icon} size={19} className="text-blue-600" /><span>{x}</span></li>)}
                  </ul>
                  <TileLink v="outline" s="md" href="/join/advertiser">{t('booking.writeBriefMeanwhile')}</TileLink>
                </div>
              ) : (
                <>
                  <Calendar {...{ day, month, today, first, last, isOpen, fmt, full }} onDay={setDay} onMonth={(next) => startTransition(() => setMonth(next))} />
                  {/* When in the day, and who is asking */}
                  <div className="flex flex-col gap-4 border-line p-5 max-lg:border-t md:border-s md:p-7">
                    <fieldset aria-describedby={tried && e.part ? 'book-part' : undefined}>
                      <legend className="flex w-full flex-wrap items-baseline justify-between gap-x-3"><span aria-live="polite" className="t-h3">{full(day)}</span><span className="text-small text-muted">{t('booking.riyadhTime2')}</span></legend>
                      <div className="mt-3 grid grid-cols-3 gap-2">
                        {parts.map(([k, label], i) => (
                          <label key={k} className={cx('grid min-h-[68px] cursor-pointer content-center justify-items-center gap-1 rounded-control text-[15px] font-semibold ring-inset transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus', part === k ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-600' : 'ring-1 ring-line hover:ring-blue-300')}>
                            <input type="radio" name="part" value={k} checked={part === k} aria-invalid={(tried && !!e.part && i === 0) || undefined} onChange={() => setPart(k)} className="sr-only" />
                            <Sun at={i} />{label}
                          </label>
                        ))}
                      </div>
                      {tried && e.part && <p id="book-part" className="mt-1.5 text-micro font-semibold text-no-fg">{e.part}</p>}
                    </fieldset>
                    <div className="grid items-start gap-x-3 gap-y-3.5 sm:grid-cols-2 md:max-lg:grid-cols-1">
                      <Field name="full_name" id="book-name" label={t('booking.name')} autoComplete="name" maxLength={120} value={f.name} onChange={(x) => setF({ ...f, name: x.target.value })} error={(tried ? e.name : undefined) ?? fieldError('full_name')} />
                      <Field name="email" id="book-email" type="email" label={t('booking.email')} autoComplete="email" placeholder="name@example.com" value={f.email} onChange={(x) => setF({ ...f, email: x.target.value })} error={(tried ? e.email : undefined) ?? fieldError('email')} />
                      <Field name="phone" id="book-phone" type="tel" label={way === 'phone' ? t('booking.mobile') : t('booking.mobileOptional')} autoComplete="tel" placeholder="+966" value={f.phone} onChange={(x) => setF({ ...f, phone: x.target.value })} error={(tried ? e.phone : undefined) ?? fieldError('phone')} />
                      <Field name="note" id="book-note" label={t('booking.linkNoteOptional')} dir="auto" maxLength={500} placeholder={t('booking.episodeLinkNote')} value={f.note} onChange={(x) => setF({ ...f, note: x.target.value })} />
                    </div>
                    <div>
                      <div className="flex items-start gap-3">
                        <span className="grid shrink-0 place-items-center"><input id="book-ok" name="consent" value="on" type="checkbox" checked={f.ok} aria-invalid={(tried && !!e.ok) || undefined} aria-describedby={tried && e.ok ? 'book-ok-n' : undefined} onChange={(x) => setF({ ...f, ok: x.target.checked })} className="peer col-start-1 row-start-1 size-6 appearance-none rounded-chip bg-surface ring-1 ring-muted/60 transition-colors ring-inset checked:bg-blue-600 checked:ring-blue-600 aria-invalid:ring-no-fg" /><Icon name="check" size={16} strokeWidth={2.8} className="pointer-events-none col-start-1 row-start-1 text-surface opacity-0 peer-checked:opacity-100" /></span>
                        <p className="text-small text-muted"><label htmlFor="book-ok" className="cursor-pointer">{t('booking.iAgreeMyDetailsUsed')}</label> <TextLink href="/privacy">{t('booking.privacyPolicy')}</TextLink>{t('booking.text')}</p>
                      </div>
                      {tried && e.ok && <p id="book-ok-n" className="mt-1 text-micro font-semibold text-no-fg">{e.ok}</p>}
                    </div>
                    {/* Not for people: hidden from sight and from assistive tools. Automated senders fill it. */}
                    <label aria-hidden="true" className="absolute -z-10 h-0 w-0 overflow-hidden">{t('booking.trap')}<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
                    <div className="mt-auto grid gap-2.5">
                      {formError && <Alert tone="no">{formError}</Alert>}
                      <TileButton type="submit" wide aria-disabled={sending || undefined} className="aria-disabled:opacity-60">{sending ? t('booking.sending') : t('booking.sendRequest')}</TileButton>
                      <p className="text-center text-small text-muted">{t('booking.requestConfirmHourEmail')}</p>
                    </div>
                  </div>
                </>
              )}
            </form>
          </div>
          <p className="mt-6 text-center text-[15px] text-muted">{t('booking.wouldRatherWriteThanTalk')} <TextLink href={'/join/advertiser'} className="inline-block">{t('booking.writeBriefNow')}</TextLink></p>
    </section>
  );
}

/** Where the sun stands: rising, high, setting. */
function Sun({ at: i }: { at: number }) {
  const [x, y] = [[7, 11], [20, 4.500], [33, 11]][i]!;
  return <svg width="40" height="18" viewBox="0 0 40 18" aria-hidden="true" className="rtl:-scale-x-100"><path d="M3 16C8 1.500 32 1.500 37 16" fill="none" stroke="currentColor" strokeOpacity=".32" strokeWidth="1.600" strokeDasharray="2 3" strokeLinecap="round" /><path d="M1 16.500h38" stroke="currentColor" strokeOpacity=".32" strokeWidth="1.600" strokeLinecap="round" /><circle cx={x} cy={y} r="4" className="fill-blue-600" /></svg>;
}

interface CalendarProps {
  day: string; month: string; today: string; first: string; last: string;
  isOpen: (iso: string) => boolean;
  fmt: (iso: string, o: Intl.DateTimeFormatOptions) => string;
  full: (iso: string) => string;
  onDay: (iso: string) => void; onMonth: (m: string) => void;
}
/** One month, weeks from Sunday. Arrow keys move between open days and turn the month at its edges. */
function Calendar({ day, month, today, first, last, isOpen, fmt, full, onDay, onMonth }: CalendarProps) {
  const { t, dir } = useApp();
  const grid = useRef<HTMLTableElement>(null);
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    grid.current?.querySelector<HTMLElement>(`[data-day="${focusNext.current}"]`)?.focus();
    focusNext.current = null;
  });
  // Always six weeks, so turning the month never moves the page. Days of the months beside it are shown lighter.
  const start = plus(`${month}-01`, -at(`${month}-01`).getUTCDay());
  const cells = Array.from({ length: 42 }, (_, i) => plus(start, i));
  const weeks = Array.from({ length: 6 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  const stop = cells.includes(day) ? day : cells.find((x) => x.startsWith(month) && isOpen(x)); // the one day the Tab key lands on
  const move = (to: string) => { focusNext.current = to; onDay(to); onMonth(to.slice(0, 7)); };
  const key = (ev: KeyboardEvent<HTMLTableElement>) => {
    const from = (ev.target as HTMLElement).dataset.day;
    if (!from) return;
    const ahead = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight', back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const step = { [ahead]: 1, [back]: -1, ArrowDown: 7, ArrowUp: -7 }[ev.key];
    const page = { PageDown: 28, PageUp: -28 }[ev.key];
    if (!step && !page) return;
    ev.preventDefault();
    let to = plus(from, step ?? page!);
    for (let i = 0; i < 3 && !isOpen(to); i++) to = plus(to, Math.abs(step ?? 7) === 1 ? step! : 0); // over the weekend
    if (isOpen(to)) move(to);
  };
  // Sunday 3 January 2027 begins a plain week to read the names from.
  const names = Array.from({ length: 7 }, (_, i) => plus('2027-01-03', i));
  return (
    <div className="flex flex-col border-line p-5 max-lg:border-t md:p-7 lg:border-s">
      <div className="flex items-center justify-between gap-2">
        <h3 aria-live="polite" className="t-h3">{fmt(`${month}-01`, { month: 'long', year: 'numeric' })}</h3>
        <div className="flex gap-1.5">
          <IconButton icon="next" size={18} label={t('booking.previousMonth')} disabled={month <= first} onClick={() => onMonth(plusMonths(month, -1))} className="-scale-x-100 ring-1 ring-line ring-inset disabled:opacity-40" />
          <IconButton icon="next" size={18} label={t('booking.nextMonth')} disabled={month >= last} onClick={() => onMonth(plusMonths(month, 1))} className="ring-1 ring-line ring-inset disabled:opacity-40" />
        </div>
      </div>
      <table ref={grid} onKeyDown={key} className="mt-4 w-full table-fixed border-separate border-spacing-0">
        <caption className="sr-only">{t('booking.pickDayArrowKeysMove')}</caption>
        <thead><tr>{names.map((x) => <th key={x} scope="col" abbr={fmt(x, { weekday: 'long' })} className="pb-2 text-[12px] font-medium text-muted">{fmt(x, { weekday: 'short' }).replace(/^\u0627\u0644/, '')}</th>)}</tr></thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>
              {w.map((x) => { const inside = x.startsWith(month); return (
                <td key={x} className="p-0 text-center">
                  <button type="button" data-day={x} disabled={!isOpen(x)} aria-pressed={x === day} aria-label={`${full(x)}${x === today ? t('booking.today') : ''}`} tabIndex={x === stop ? 0 : -1} onClick={() => (inside ? onDay(x) : move(x))}
                    className={cx('fig relative my-px inline-grid h-11 w-[calc(100%-3px)] max-w-11 place-items-center rounded-control text-[17px] font-bold! transition-colors duration-150',
                      x === day ? 'bg-blue-600 text-surface' : isOpen(x) ? (inside ? 'bg-blue-100 text-blue-700 hover:bg-blue-300' : 'text-muted ring-1 ring-line ring-inset hover:ring-blue-300') : cx('font-normal!', inside ? 'text-muted/55' : 'text-muted/30'))}>
                    {Number(x.slice(8))}
                    {x === today && <span aria-hidden="true" className="absolute bottom-1.5 h-0.5 w-3.5 rounded-full bg-blue-600" />}
                  </button>
                </td>); })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-auto pt-4 text-small text-muted">{t('booking.sundayThursdayTomorrow')}</p>
    </div>
  );
}
