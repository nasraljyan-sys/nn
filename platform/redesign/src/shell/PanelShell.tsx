import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BRAND, useApp, type Page } from '@/app/state';
import { Icon, Mark, type IconName } from '@/ui/icons';
import { cx, DemoTag, Dialog, Empty } from '@/ui/kit';

export interface NavItem { sub: string; icon: IconName; label: string; count?: number; /** Not redrawn in this preview: opens a short note instead of a dead link. */ later?: boolean }
export interface NavGroup { title?: string; items: NavItem[] }

/**
 * Frame of the three dashboards: side navigation from 1024px, a thumb-reach tab bar below it.
 * `tabs` lists the 4 destinations for the tab bar; everything else is under «المزيد».
 * `within` names screens that are not destinations themselves, and the section each belongs to.
 */
export function PanelShell({ page, groups, tabs, within = {}, who, role, dark = false, children }: { page: Page; groups: NavGroup[]; tabs: string[]; within?: Record<string, { of: string; label: string }>; who: string; role: string; dark?: boolean; children: ReactNode }) {
  const { t, sub: at, href, p } = useApp();
  const inner = within[at];
  const sub = inner?.of ?? at;
  const [more, setMore] = useState(false);
  const scrolled = useHeadingGone(at);
  const rail = useRef<HTMLElement>(null);
  /* A long menu keeps the open section in sight. */
  useEffect(() => {
    const box = rail.current, on = box?.querySelector<HTMLElement>('[aria-current]');
    if (!box || !on) return;
    const over = on.offsetTop + on.offsetHeight + 28 - (box.scrollTop + box.clientHeight), under = on.offsetTop - 28 - box.scrollTop;
    if (over > 0) box.scrollTop += over; else if (under < 0) box.scrollTop += under;
  }, [sub]);
  const all = groups.flatMap((g) => g.items);
  const current = all.find((x) => x.sub === sub);
  const tabItems = tabs.map((k) => all.find((x) => x.sub === k)).filter((x): x is NavItem => !!x);
  const inTabs = tabItems.some((x) => x.sub === sub);
  const hidden = all.filter((x) => !tabs.includes(x.sub));
  const hiddenCount = hidden.reduce((s, x) => s + (x.count ?? 0), 0);
  const link = (x: NavItem, onDark: boolean, onGo?: () => void) => {
    const on = x.sub === sub;
    return (
      <a key={x.sub} href={href(page, x.sub)} onClick={onGo} aria-current={on ? (inner ? 'true' : 'page') : undefined}
        className={cx('flex min-h-11 items-center gap-3 rounded-[8px] px-3 text-[14.5px] lg:min-h-8.5 transition-colors duration-150', on ? (onDark ? 'bg-surface/14 font-semibold text-surface' : 'bg-blue-100 font-semibold text-blue-700') : onDark ? 'text-blue-on hover:bg-surface/8 hover:text-surface' : 'text-muted hover:bg-line-soft hover:text-ink')}>
        <Icon name={x.icon} size={19} /><span className="min-w-0 flex-1 truncate">{x.label}</span>
        {!!x.count && <span className={cx('fig rounded-chip px-1.5 py-1 text-micro leading-none', onDark ? 'bg-focus text-ink' : 'bg-blue-600 text-surface')}>{x.count}</span>}
      </a>
    );
  };
  const nav = (onDark: boolean, onGo?: () => void) => groups.map((g, i) => (
    <div key={i} className="grid gap-0.5">
      {g.title && <p className={cx('px-3 pt-3 pb-1 text-micro font-semibold lg:pt-2', onDark ? 'text-blue-300' : 'text-muted')}>{g.title}</p>}
      {g.items.map((x) => link(x, onDark, onGo))}
    </div>
  ));
  return (
    <div className="lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <a href="#main-content" onClick={(e) => { e.preventDefault(); document.getElementById('main-content')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-14 focus:z-[70] focus:rounded-control focus:bg-surface focus:px-4 focus:py-2">{t('تخطَّ إلى المحتوى', 'Skip to content')}</a>
      <aside className={cx('sticky top-(--bar) hidden h-[calc(100svh-var(--bar))] flex-col lg:flex', dark ? 'on-dark bg-ink text-surface' : 'border-e border-line bg-surface')}>
        <a href={href('home')} className="flex shrink-0 items-center gap-2.5 px-5 pt-4.5 pb-2.5"><Mark size={28} /><span className="font-display text-[23px] leading-none font-black">{p(BRAND)}</span></a>
        <nav ref={rail} aria-label={t('أقسام اللوحة', 'Dashboard sections')} className="relative grid min-h-0 flex-1 content-start gap-1 overflow-y-auto px-2.5 [scrollbar-width:thin]">{nav(dark)}<span aria-hidden="true" className={cx('pointer-events-none sticky bottom-0 -mt-1 block h-7 bg-gradient-to-t to-transparent', dark ? 'from-ink' : 'from-surface')} /></nav>
        <div className={cx('flex shrink-0 items-center gap-3 border-t px-4 py-2.5', dark ? 'border-surface/12' : 'border-line-soft')}>
          <span aria-hidden="true" className={cx('grid size-9 place-items-center rounded-control font-display text-[17px] font-black', dark ? 'bg-surface/14' : 'bg-blue-100 text-blue-700')}>{who.slice(0, 1)}</span>
          <span className="min-w-0 leading-snug"><span className="block truncate text-small font-semibold">{who}</span><span className={cx('block truncate text-micro', dark ? 'text-blue-300' : 'text-muted')}>{role}</span></span>
        </div>
      </aside>
      <div className="min-w-0 pb-24 lg:pb-10">
        <header className="sticky top-(--bar) z-40 flex h-13 items-center gap-3 border-b border-line bg-surface/92 px-4 backdrop-blur-md lg:hidden">
          <a href={href('home')} aria-label={p(BRAND)}><Mark size={26} /></a>
          <span className={cx('d-4 min-w-0 truncate', !scrolled && 'font-black')}>{scrolled ? inner?.label ?? current?.label : p(BRAND)}</span>
          <span className="ms-auto text-micro text-muted">{role}</span>
        </header>
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1320px] px-4 py-5 outline-none md:px-6 lg:px-8 lg:py-7">
          {current?.later ? <LaterScreen label={current.label} /> : children}
        </main>
      </div>
      <nav aria-label={t('التنقل السريع', 'Quick navigation')} className="fixed inset-x-0 bottom-0 z-50 grid auto-cols-fr grid-flow-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabItems.map((x) => (
          <a key={x.sub} href={href(page, x.sub)} aria-current={x.sub === sub ? (inner ? 'true' : 'page') : undefined} className={cx('relative grid min-h-15 place-content-center justify-items-center gap-0.5 px-1 text-[11.5px] font-semibold', x.sub === sub ? 'text-blue-700' : 'text-muted')}>
            <span className="relative"><Icon name={x.icon} size={22} />{!!x.count && <span className="fig absolute -end-3 -top-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] text-surface">{x.count}</span>}</span><span className="max-w-full truncate">{x.label}</span>
            {x.sub === sub && <span aria-hidden="true" className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-blue-600" />}
          </a>
        ))}
        <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" className={cx('relative grid min-h-15 place-content-center justify-items-center gap-0.5 text-[11.5px] font-semibold', inTabs ? 'text-muted' : 'text-blue-700')}><span className="relative"><Icon name="menu" size={22} />{hiddenCount > 0 && <span className="absolute -end-1 -top-0.5 size-2 rounded-full bg-blue-600" />}</span>{t('المزيد', 'More')}</button>
      </nav>
      <Dialog open={more} onClose={() => setMore(false)} title={t('كل الأقسام', 'All sections')}><nav aria-label={t('كل الأقسام', 'All sections')} className="-m-2 grid gap-1">{nav(false, () => setMore(false))}</nav></Dialog>
    </div>
  );
}

/** On phones the bar names the brand while the screen's own heading shows, and the section once it has scrolled away. */
function useHeadingGone(screen: string) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    setGone(false);
    let io: IntersectionObserver | undefined;
    const frame = requestAnimationFrame(() => {
      const h = document.querySelector('#main-content h1');
      if (!h) { setGone(true); return; }
      io = new IntersectionObserver(([e]) => setGone(!!e && !e.isIntersecting && e.boundingClientRect.top < 200), { rootMargin: '-60px 0px 0px' });
      io.observe(h);
    });
    return () => { cancelAnimationFrame(frame); io?.disconnect(); };
  }, [screen]);
  return gone;
}

/** Heading row of a dashboard screen: what this is on one side, what to do on the other. */
export function ScreenHead({ title, lead, actions }: { title: ReactNode; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0"><div className="flex flex-wrap items-center gap-3"><h1 className="d-2">{title}</h1><DemoTag className="text-muted" /></div>{lead && <p className="mt-1 max-w-[70ch] text-small text-muted">{lead}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
function LaterScreen({ label }: { label: string }) {
  const { t } = useApp();
  return <><h1 className="d-2 mb-5">{label}</h1><div className="rounded-card bg-surface ring-1 ring-line"><Empty icon="clock" title={t('لم تُرسم هذه الشاشة بعد', 'Not redrawn yet')} body={t('هذه الشاشة تعمل في النظام الحالي. تأخذ الشكل الجديد في المرحلة التالية، بعد اعتمادك.', 'This screen works in the current system. It takes the new design in the next phase, once you approve.')} /></div></>;
}
