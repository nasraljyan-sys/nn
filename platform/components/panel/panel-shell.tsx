import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { waitingBySection } from '@/lib/administration/data';
import { signOutAction } from '@/lib/auth/actions';
import { shownBrand } from '@/lib/auth/brand-choice';
import { panelsOf, type Panel, type SessionContext } from '@/lib/auth/context';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { myUnread } from '@/lib/notices/data';
import { groupsOf, navOf, tabsOf, type NavItem } from '@/lib/panel/nav';
import { BrandSwitch } from '@/components/panel/brand-switch';
import { KeepInSight, PanelMenu, TopTitle } from '@/components/panel/panel-menu';
import { tabClass } from '@/components/panel/tab-class';
import { Icon } from '@/components/ui/icon';
import { LanguageSwitch } from '@/components/ui/language-switch';
import { Logo } from '@/components/ui/logo';

export { Stage } from '@/components/ui/stage';
export { Card } from '@/components/ui/card';

/** On the dark sidebar of the agency, or on white. The rows are lower where there is a pointer. */
const navLink = (dark: boolean) =>
  `text-small flex min-h-11 items-center gap-3 rounded-[8px] px-3 transition-colors duration-150 aria-[current=page]:font-semibold lg:min-h-8.5 lg:pointer-coarse:min-h-11 ${
    dark
      ? 'text-blue-on hover:bg-surface/8 hover:text-surface aria-[current=page]:bg-surface/14 aria-[current=page]:text-surface'
      : 'text-muted hover:bg-line-soft hover:text-ink aria-[current=page]:bg-blue-100 aria-[current=page]:text-blue-700'
  }`;

/** What waits in a section, as a figure for the eye and a sentence for a screen reader. */
function WaitingMark({ count, words, dark = false, small = false }: { count: number; words: string; dark?: boolean; small?: boolean }) {
  return (
    <span className={`inline-flex items-center justify-center font-bold ${small ? 'absolute -end-3.5 -top-1.5 min-w-4.5 rounded-full px-1 py-0.5 text-[10px]' : 'text-micro min-w-5.5 rounded-chip px-1.5 py-0.5'} ${dark ? 'bg-focus text-ink' : 'bg-blue-600 text-surface'}`}>
      <span aria-hidden="true" className="num leading-none">
        {count > 99 ? '99+' : formatCount(count)}
      </span>
      <span className="sr-only">{words}</span>
    </span>
  );
}

/** How many wait in each section, by its key. */
export type Waiting = Record<string, number>;

/** Section names are looked up by key; tests/unit/panel-nav.test.ts proves every key has its texts. */
async function namesOf(panel: Panel) {
  const t = await getTranslations('panel');
  const look = t as unknown as (key: string) => string;
  return {
    t,
    name: (item: NavItem) => look(`${panel}.sections.${item.key || 'home'}.nav`),
    href: (item: NavItem) => `/${panel}${item.key ? `/${item.key}` : ''}`,
    words: (item: NavItem, count: number) => (item.key === 'notifications' ? t('unread', { count }) : t('waiting', { count })),
  };
}

/** The sections of a panel under their headings, with the open one marked and what waits beside each. */
export async function PanelNavList({ panel, items, current, waiting = {}, dark = false }: { panel: Panel; items: NavItem[]; current: string | null; waiting?: Waiting; dark?: boolean }) {
  const { t, name, href, words } = await namesOf(panel);
  return groupsOf(items).map(({ group, items: section }) => (
    <div key={group ?? ''} className="flex flex-col gap-0.5">
      {group ? <p className={`text-micro px-3 pt-1 pb-1 font-semibold ${dark ? 'text-blue-300' : 'text-muted'}`}>{t(`groups.${group}`)}</p> : null}
      <ul className="flex flex-col gap-0.5">
        {section.map((item) => {
          const count = waiting[item.key] ?? 0;
          return (
            <li key={item.key}>
              <Link href={href(item)} aria-current={current === item.key ? 'page' : undefined} className={navLink(dark)}>
                <Icon name={item.icon} className="size-[19px]" />
                <span className="min-w-0 flex-1 truncate">{name(item)}</span>
                {count > 0 ? <WaitingMark count={count} words={words(item, count)} dark={dark} /> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  ));
}

/** The bar at the bottom of a phone: four sections within reach of the thumb, and «More». */
async function PanelTabs({ panel, items, current, waiting, menu }: { panel: Panel; items: NavItem[]; current: string | null; waiting: Waiting; menu: ReactNode }) {
  const { t, name, href, words } = await namesOf(panel);
  const tc = await getTranslations('common');
  const tabs = tabsOf(panel, items);
  const hidden = items.filter((item) => !tabs.includes(item));
  return (
    <nav aria-label={t('quickNav')} className="fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      {tabs.map((item) => {
        const count = waiting[item.key] ?? 0;
        const on = item.key === current;
        return (
          <Link key={item.key} href={href(item)} aria-current={on ? 'page' : undefined} className={`${tabClass} ${on ? 'text-blue-700' : 'text-muted'}`}>
            <span className="relative">
              <Icon name={item.icon} className="size-[22px]" />
              {count > 0 ? <WaitingMark small count={count} words={words(item, count)} /> : null}
            </span>
            <span className="max-w-full truncate">{name(item)}</span>
            {on ? <span aria-hidden="true" className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-blue-600" /> : null}
          </Link>
        );
      })}
      <PanelMenu label={t('menuOpen')} title={t('menuTitle')} closeLabel={tc('close')} marked={hidden.some((item) => (waiting[item.key] ?? 0) > 0)} current={current === null || hidden.some((item) => item.key === current)}>
        {menu}
      </PanelMenu>
    </nav>
  );
}

/**
 * The layout shared by the dashboards (design system §3): from 1024px a sidebar beside the
 * content, dark for the agency and white for clients and clippers; below that a slim bar at
 * the top and the panel's sections in a bar at the bottom.
 */
export async function PanelFrame({
  panel,
  items,
  current,
  waiting = {},
  homeHref,
  person,
  before,
  after,
  children,
}: {
  /** Null for somebody with no panel yet: the account page alone. */
  panel: Panel | null;
  items: NavItem[];
  current: string | null;
  waiting?: Waiting;
  homeHref: string;
  /** Who is signed in and as what. The first letter stands for their picture. */
  person: { name: string; role: ReactNode; href: string; current?: boolean };
  /** Above and below the sections of the menu. */
  before?: ReactNode;
  after?: (dark: boolean) => ReactNode;
  children: ReactNode;
}) {
  const t = await getTranslations('panel');
  const tc = await getTranslations('common');
  const dark = panel === 'admin';
  const list = (onDark: boolean) => (panel ? <PanelNavList panel={panel} items={items} current={current} waiting={waiting} dark={onDark} /> : null);
  const card = (onDark: boolean) => (
    <Link
      href={person.href}
      aria-current={person.current ? 'page' : undefined}
      className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-[8px] p-2 transition-colors duration-150 ${onDark ? 'hover:bg-surface/8 aria-[current=page]:bg-surface/14' : 'hover:bg-line-soft aria-[current=page]:bg-blue-100'}`}
    >
      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-control font-display text-[17px] font-black ${onDark ? 'bg-surface/14' : 'bg-blue-100 text-blue-700'}`}>
        {person.name.trim().slice(0, 1) || '·'}
      </span>
      <span className="min-w-0 leading-snug">
        <span className="sr-only">{t('account')}: </span>
        <span className="text-small block truncate font-semibold">
          <bdi>{person.name}</bdi>
        </span>
        <span className={`text-micro block truncate ${onDark ? 'text-blue-300' : 'text-muted'}`}>{person.role}</span>
      </span>
    </Link>
  );
  const foot = (onDark: boolean) => {
    const quiet = onDark ? 'text-blue-on hover:bg-surface/8 hover:text-surface' : 'text-muted hover:bg-line-soft hover:text-ink';
    return (
      <div className={`flex flex-col gap-0.5 border-t px-2.5 py-2 ${onDark ? 'border-surface/12' : 'border-line-soft'}`}>
        {card(onDark)}
        <div className="flex items-center justify-between gap-1">
          <LanguageSwitch className={quiet} />
          <form action={signOutAction}>
            <button type="submit" className={`text-small inline-flex min-h-11 items-center gap-2 rounded-control px-3.5 font-semibold transition-colors duration-150 ${quiet}`}>
              <Icon name="out" flip className="size-[18px]" />
              {t('signOut')}
            </button>
          </form>
        </div>
      </div>
    );
  };
  return (
    <div className="lg:grid lg:grid-cols-[236px_minmax(0,1fr)] print:block">
      <aside className={`sticky top-(--bar) hidden h-[calc(100dvh-var(--bar))] flex-col lg:flex print:hidden ${dark ? 'bg-ink text-surface' : 'border-e border-line bg-surface'}`}>
        <Link href={homeHref} className="mx-3 mt-3 mb-1 flex min-h-11 shrink-0 items-center rounded-control px-2">
          <Logo label={tc('brand')} white={dark} />
        </Link>
        <KeepInSight className="relative min-h-0 flex-1 overflow-y-auto px-2.5 pb-2 [scrollbar-width:thin]">
          <nav aria-label={t('navLabel')} className="flex flex-col gap-2">
            {before}
            {list(dark)}
            {after?.(dark)}
          </nav>
          <span aria-hidden="true" className={`pointer-events-none sticky -bottom-2 block h-6 bg-gradient-to-t to-transparent ${dark ? 'from-ink' : 'from-surface'}`} />
        </KeepInSight>
        {foot(dark)}
      </aside>
      <div className="min-w-0">
        <header className="sticky top-(--bar) z-40 flex h-13 items-center gap-2.5 border-b border-line bg-surface/92 px-4 backdrop-blur-md lg:hidden print:hidden">
          <Link href={homeHref} aria-label={tc('brand')} className="-ms-2 inline-flex size-11 shrink-0 items-center justify-center rounded-control">
            <Logo label="" />
          </Link>
          <TopTitle brand={tc('brand')} />
          <span className="text-micro ms-auto max-w-[45%] shrink-0 truncate text-muted">{person.role}</span>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[1320px] min-w-0 flex-col gap-4 px-4 pt-5 pb-28 outline-none md:gap-5 md:px-6 lg:px-8 lg:py-7 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
      {panel ? (
        <PanelTabs
          panel={panel}
          items={items}
          current={current}
          waiting={waiting}
          menu={
            <>
              <nav aria-label={t('navLabel')} className="flex flex-col gap-3">
                {before}
                {list(false)}
                {after?.(false)}
              </nav>
              {foot(false)}
            </>
          }
        />
      ) : (
        <div className="p-4 lg:hidden">{foot(false)}</div>
      )}
    </div>
  );
}

/**
 * The frame of the three dashboards and the account page, for the signed-in person.
 * `current` is the open section's key ('' for the panel's home, 'account' for the account page).
 */
export async function PanelShell({
  context,
  panel,
  current,
  children,
}: {
  context: SessionContext;
  panel: Panel | 'account';
  current: string;
  children: ReactNode;
}) {
  const t = await getTranslations('panel');
  const tr = await getTranslations('roles');
  const locale = await getLocale();
  const panels = panelsOf(context);
  const home = panel === 'account' ? (panels[0] ?? null) : panel;
  const onAccount = panel === 'account';
  const [unread, queues, brand] = await Promise.all([home ? myUnread() : null, home === 'admin' ? waitingBySection() : null, home === 'brand' ? shownBrand(context) : null]);
  const waiting: Waiting = { ...queues, notifications: home ? (unread?.[home] ?? 0) : 0 };
  const role = () => {
    if (home === 'admin') return new Intl.ListFormat(locale, { type: 'unit' }).format(context.agency_roles.map((name) => tr(name)));
    if (home === 'brand' && brand) return <bdi>{locale === 'en' && brand.name_en ? brand.name_en : brand.name_ar}</bdi>;
    if (home === 'clipper' && context.clipper) return t(`clipper.status.${context.clipper.status}`);
    return t('account');
  };
  const others = panels.filter((other) => other !== home);

  return (
    <PanelFrame
      panel={home}
      items={home ? navOf(home, context) : []}
      current={onAccount ? null : current}
      waiting={waiting}
      homeHref={home ? `/${home}` : '/account'}
      person={{ name: context.full_name ?? context.email, role: role(), href: '/account', current: onAccount }}
      before={home === 'brand' && context.brands.length > 1 ? <BrandSwitch context={context} /> : null}
      after={(dark) =>
        others.length > 0 ? (
          <ul className={`flex flex-col gap-0.5 border-t pt-2 ${dark ? 'border-surface/12' : 'border-line-soft'}`}>
            {others.map((other) => (
              <li key={other}>
                <Link href={`/${other}`} className={navLink(dark)}>
                  <Icon name="arrow" flip className="size-[19px]" />
                  <span className="min-w-0 flex-1">{t(`${other}.nav`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null
      }
    >
      {children}
    </PanelFrame>
  );
}

/**
 * The top of a dashboard page: the page's one `h1`, a line that says what it is for, and at
 * most one primary action opposite it. `eyebrow` names what the page belongs to (a client, a
 * campaign), never the dashboard itself: the menu says that.
 */
export function PageHeader({
  eyebrow,
  title,
  lead,
  chip,
  action,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  chip?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        {eyebrow ? <p className="text-label font-medium text-muted">{eyebrow}</p> : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="t-h2 [overflow-wrap:anywhere]">{title}</h1>
          {chip}
        </div>
        {lead ? <div className="text-small max-w-[75ch] text-muted">{lead}</div> : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </header>
  );
}
