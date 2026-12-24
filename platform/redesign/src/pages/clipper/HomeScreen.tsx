import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { campaigns, clipReward, formatStamp, readAt, type Campaign } from '@/data/demo';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon } from '@/ui/icons';
import { Button, buttonClass, ClipStatusBadge, Count, cx, IconButton, Money, Panel, Percent, PlatformTag } from '@/ui/kit';
import { ClipPlayer } from '@/video/player';
import { Poster } from '@/video/viewer';
import { BalanceBar, campaignOf, LeftBar, MONEY_TONE, MoreLink, SubmitFloat, SubmitLink, Thumb, TimeLeft, Txt, useDay, useNouns, ViewsNote } from './parts';
import { arrival, parts, pctLeft, useClipper } from './store';

export function HomeScreen() {
  const { t } = useApp();
  const [fix, setFix] = useState<HTMLElement | null>(null);
  return (
    <>
      <ScreenHead title={t('أهلاً ريان', 'Hello Rayan')} actions={<SubmitLink className="max-md:hidden" />} />
      <section className="grid grid-cols-[minmax(0,1fr)] rounded-card bg-surface ring-1 ring-line lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Money_ />
        <Action fixRef={setFix} />
      </section>
      <Strip />
      <Mine />
      <SubmitFloat under={fix} />
    </>
  );
}

/* What is mine now, what is coming and when, and the total it adds up to. */
function Money_() {
  const { t, href } = useApp();
  const day = useDay();
  const { wallet: w, open } = useClipper();
  const waiting = parts.filter((x) => !x.released).sort((a, b) => a.releaseAt.localeCompare(b.releaseAt));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] content-between gap-5 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div className="flex-1">
          <h2 className="flex items-center gap-2 text-small text-muted"><span aria-hidden="true" className={cx('size-2.5 rounded-[3px]', MONEY_TONE.available)} />{t('متاح للسحب الآن', 'Available to withdraw now')}</h2>
          <p className="mt-1.5 font-semibold"><Money v={w.available} className="text-[40px] max-[374px]:text-[33px] md:text-[48px]" sim /></p>
        </div>
        <a href={href('clipper', 'wallet')} className={buttonClass(open ? 'secondary' : 'primary', 'md', 'md:px-6')}>{open ? t('تابع طلبك', 'Track request') : t('اسحب', 'Withdraw')}</a>
      </div>
      <div>
        <BalanceBar />
        <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-[1.5fr_1fr_1fr]">
          <Part tone={MONEY_TONE.held} label={t('قيد الانتظار', 'On hold')} v={w.held} className="max-md:col-span-2">
            <ul className="mt-1.5 grid gap-0.5 text-micro text-muted">{waiting.map((x) => <li key={x.id}><Txt>{t(`${(x.amount / 100).toFixed(2)} تتاح في ${day(x.releaseAt)}`, `${(x.amount / 100).toFixed(2)} available on ${day(x.releaseAt)}`)}</Txt></li>)}</ul>
          </Part>
          {open ? <Part tone={MONEY_TONE.reserved} label={t('في طلب سحب', 'In a withdrawal')} v={open.amount} /> : <Part tone={MONEY_TONE.paid} label={t('دُفع لك', 'Paid to you')} v={w.paid} />}
          <Part label={t('مجموع ما كسبته', 'Earned in total')} v={w.earned} />
        </dl>
      </div>
    </div>
  );
}
function Part({ tone, label, v, children, className = '' }: { tone?: string; label: string; v: number; children?: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="flex items-center gap-2 text-small text-muted">{tone && <span aria-hidden="true" className={cx('size-2.5 rounded-[3px]', tone)} />}{label}</dt>
      <dd className="mt-1"><Money v={v} className="text-[21px]" />{children}</dd>
    </div>
  );
}

function Action({ fixRef }: { fixRef: (el: HTMLElement | null) => void }) {
  const { t, p, href } = useApp();
  const { mine, setSheet, openClip } = useClipper();
  const x = mine.find((c) => c.status === 'changes');
  const back = mine.find((c) => c.id === 'c15');
  return (
    <div className="border-t border-line p-4 md:p-6 lg:border-s lg:border-t-0">
      <div className="mb-4 flex min-h-6 flex-wrap items-center justify-between gap-2"><h2 className="d-4">{x ? t('يحتاج منك إجراء', 'Needs your action') : t('لا شيء مطلوب منك الآن', 'Nothing is needed from you now')}</h2>{x?.fixHours && <TimeLeft hours={x.fixHours} />}</div>
      {x ? (
        <div className="flex gap-4">
          <Thumb x={x} className="w-[92px] shrink-0 self-start" />
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <p className="font-semibold leading-snug">{p(x.title)}</p>
            <p className="mt-0.5 text-micro text-muted">{p(campaignOf(x).name)}</p>
            {x.reason && <p className="mt-2.5 mb-3 text-small leading-relaxed">{p(x.reason.note)}</p>}
            <span ref={fixRef} className="mt-auto"><Button onClick={() => setSheet({ kind: 'fix', id: x.id })}>{t('عدّله وأعد التسليم', 'Fix and resubmit')}</Button></span>
          </div>
        </div>
      ) : back && (
        <div className="flex items-center gap-4">
          <Thumb x={back} className="w-[64px] shrink-0" />
          <div className="min-w-0"><p className="font-semibold leading-snug">{p(back.title)}</p><p className="mt-1 text-small text-muted">{t('أُعيد تسليمه، وعاد إلى المراجعة.', 'Resubmitted, and back under review.')}</p><MoreLink to={href('clipper', 'clips')} onClick={() => openClip(back.id)}>{t('تابعه في مقاطعي', 'Follow it in My clips')}</MoreLink></div>
        </div>
      )}
    </div>
  );
}

/* ── Open campaigns: the films lead, one of them plays ───────────────────── */
function Strip() {
  const { t, href, dir, motion } = useApp();
  const box = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const list = campaigns.filter((c) => c.status === 'active');
  const show = useCallback((i: number) => {
    const el = box.current; const card = el?.children[i] as HTMLElement | undefined;
    setAt(i);
    if (!el || !card) return;
    const a = card.getBoundingClientRect(), b = el.getBoundingClientRect(); const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0;
    el.scrollBy({ left: dir === 'rtl' ? a.right - b.right + pad : a.left - b.left - pad, behavior: motion === 'full' ? 'smooth' : 'auto' });
  }, [dir, motion]);
  // On touch screens the card that stops at the reading edge is the one that plays.
  useEffect(() => {
    const el = box.current;
    if (!el || !matchMedia('(pointer: coarse)').matches) return;
    let timer = 0;
    const settle = () => {
      const b = el.getBoundingClientRect(); const mid = b.left + b.width / 2; let best = 0, d = Infinity;
      [...el.children].forEach((c, i) => { const r = c.getBoundingClientRect(); const x = Math.abs(r.left + r.width / 2 - mid); if (x < d) { d = x; best = i; } });
      setAt(best);
    };
    const on = () => { clearTimeout(timer); timer = window.setTimeout(settle, 120); };
    el.addEventListener('scroll', on, { passive: true });
    return () => { el.removeEventListener('scroll', on); clearTimeout(timer); };
  }, []);
  return (
    <section aria-labelledby="open-campaigns" className="mt-7">
      <header className="mb-2 flex items-center justify-between gap-4">
        <h2 id="open-campaigns" className="d-3">{t('الحملات المفتوحة', 'Open campaigns')}</h2>
        <div className="flex items-center gap-1">
          <MoreLink to={href('clipper', 'campaigns')}>{t('كل الحملات', 'All campaigns')}</MoreLink>
          <span className="hidden gap-1 md:flex">
            <IconButton icon="chevron" label={t('السابقة', 'Previous')} className="[&_svg]:rotate-180 disabled:opacity-35" disabled={at === 0} onClick={() => show(at - 1)} />
            <IconButton icon="chevron" label={t('التالية', 'Next')} className="disabled:opacity-35" disabled={at === list.length - 1} onClick={() => show(at + 1)} />
          </span>
        </div>
      </header>
      <ul ref={box} className="no-scrollbar relative -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-1 md:-mx-6 md:snap-none md:scroll-px-6 md:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8">
        {list.map((c, i) => <CampaignFilm key={c.id} c={c} on={i === at} onFocus={() => show(i)} />)}
      </ul>
    </section>
  );
}
function CampaignFilm({ c, on, onFocus }: { c: Campaign; on: boolean; onFocus: () => void }) {
  const { t, p, href } = useApp();
  const day = useDay();
  const { joined } = useClipper();
  const left = pctLeft(c);
  const facts = (
    <span className="pointer-events-none absolute inset-x-2 bottom-2.5 z-20 block rounded-[10px] bg-ink p-3 text-surface">
      <span className="flex items-baseline justify-between gap-2"><Money v={c.rate} className="text-[25px]" /><span className="text-micro text-blue-on">{t('لكل ألف مشاهدة', 'per 1,000 views')}</span></span>
      <LeftBar pct={left} onDark className="mt-2.5" />
      <span className="mt-1.5 flex justify-between text-micro text-blue-on"><span>{t('المتبقي من الميزانية', 'Budget remaining')}</span><Percent v={left} className="text-small text-surface" /></span>
    </span>
  );
  return (
    <li className="w-[68vw] max-w-[252px] shrink-0 snap-center md:w-[228px]">
      <div className="relative">
        {on ? <ClipPlayer media={c.media} label={p(c.name)} active eager className="aspect-[9/16] w-full">{facts}</ClipPlayer> : (
          <button type="button" onClick={onFocus} aria-label={t(`شغّل نموذج حملة ${c.name.ar}`, `Play the sample for ${p(c.name)}`)} className="group/f relative block aspect-[9/16] w-full overflow-hidden rounded-card bg-ink">
            <Poster media={c.media} className="transition-transform duration-300 ease-out-soft group-hover/f:scale-[1.03]" />
            <span className="absolute inset-0 m-auto grid size-11 place-items-center rounded-full bg-surface/92 text-blue-700"><Icon name="play" size={20} /></span>
          </button>
        )}
        {!on && facts}
      </div>
      <a href={href('clipper', 'campaigns')} onClick={() => { arrival.id = c.id; }} className="group/n mt-3 block rounded-chip">
        <span className="flex items-center gap-1.5 d-4 group-hover/n:text-blue-700">{p(c.name)}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 text-small text-muted"><span className="inline-flex gap-1.5">{c.platforms.map((x) => <PlatformTag key={x} name={x} withName={false} />)}</span><span><Txt>{p(c.clipLength)}</Txt></span></span>
        <span className="mt-0.5 block text-small text-muted"><Txt>{t(`تنتهي في ${day(c.endsAt)}`, `Ends on ${day(c.endsAt)}`)}</Txt>{joined.has(c.id) && <span className="text-ok-fg"> · {t('أنت مشارك', 'Joined')}</span>}</span>
      </a>
    </li>
  );
}

/* ── How my clips are doing ──────────────────────────────────────────────── */
function Mine() {
  const { t, p, href } = useApp();
  const { mine, openClip } = useClipper();
  const n = useNouns();
  const rows = [...mine].filter((x) => x.status === 'approved' || x.status === 'review').sort((a, b) => b.views - a.views);
  const approved = rows.filter((x) => x.status === 'approved');
  const views = approved.reduce((s, x) => s + x.views, 0);
  const lastRead = approved.map(readAt).sort().at(-1);
  const go = (id: string) => openClip(id);
  return (
    <Panel className="mt-8" pad={false} title={t('أداء مقاطعي', 'How my clips are doing')} action={<span className="flex flex-wrap items-center gap-x-4 text-small text-muted"><span><Txt>{t(`${n.views(views)} معتمدة على ${n.clips(approved.length)}`, `${n.views(views)} approved across ${n.clips(approved.length)}`)}</Txt></span>{lastRead && <span><Txt>{t(`آخر قراءة ${formatStamp(lastRead, 'ar')}`, `Last read ${formatStamp(lastRead, 'en')}`)}</Txt></span>}<MoreLink to={href('clipper', 'clips')}>{t('كل مقاطعي', 'All my clips')}</MoreLink></span>}>
      <ul className="mt-2 divide-y divide-line-soft border-t border-line-soft">
        {rows.map((x) => (
          <li key={x.id} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-4 px-4 py-2.5 transition-colors hover:bg-paper md:grid-cols-[36px_minmax(0,1fr)_160px_116px_110px] xl:grid-cols-[36px_minmax(0,1fr)_280px_130px_130px] md:py-2 md:px-5">
            <Thumb x={x} list={rows.filter((r) => !r.local).map((r) => r.id)} className="w-11 max-md:row-span-2 md:w-9" />
            <div className="min-w-0"><a href={href('clipper', 'clips')} onClick={() => go(x.id)} className="block truncate font-semibold hover:text-blue-700">{p(x.title)}</a><p className="flex items-center gap-2 truncate text-micro text-muted"><PlatformTag name={x.platform} withName={false} />{p(campaignOf(x).name)}</p><p className="mt-1.5 flex flex-wrap items-center gap-x-3 text-small md:hidden"><ClipStatusBadge s={x.status} />{x.status === 'approved' && <Money v={clipReward(x).total} className="text-[15px]" />}</p></div>
            <div className="text-end md:hidden">{x.views > 0 && <><Count v={x.views} className="text-[17px]" /><p className="text-micro text-muted">{t('مشاهدة', 'views')}</p></>}</div>
            <p className="mt-1.5 leading-snug max-md:col-span-2 max-md:col-start-2 md:mt-0">{x.views > 0 && <span className="block max-md:hidden"><Count v={x.views} className="text-[17px]" /></span>}<ViewsNote x={x} /></p>
            <span className="max-md:hidden"><ClipStatusBadge s={x.status} /></span>
            <div className="text-end max-md:hidden">{x.status === 'approved' ? <Money v={clipReward(x).total} className="text-[17px]" /> : <span className="text-small text-muted">{t('بعد القبول', 'Once accepted')}</span>}</div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
