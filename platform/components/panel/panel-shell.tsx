import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { signOutAction } from '@/lib/auth/actions';
import { panelsOf, type Panel, type SessionContext } from '@/lib/auth/context';
import { formatCount } from '@/lib/money';
import { myUnread } from '@/lib/notices/data';
import { navOf, type NavItem } from '@/lib/panel/nav';
import { BrandSwitch } from '@/components/panel/brand-switch';
import { buttonClass } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { Icon } from '@/components/ui/icon';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitch } from '@/components/ui/language-switch';

export { Stage } from '@/components/ui/stage';
export { Card } from '@/components/ui/card';

const navLink =
  'text-small flex min-h-11 items-center gap-3 rounded-control px-3 font-semibold text-muted transition-colors duration-100 hover:bg-line-soft hover:text-ink aria-[current=page]:bg-blue-100 aria-[current=page]:text-blue-700';

/** How many notifications wait to be read, as a figure for the eye and a sentence for a screen reader. */
function UnreadMark({ count, words }: { count: number; words: string }) {
  return (
    <span className="text-label inline-flex min-w-6 items-center justify-center rounded-chip bg-blue-600 px-1.5 py-0.5 font-bold text-surface">
      <span aria-hidden className="num">
        {count > 99 ? '99+' : formatCount(count)}
      </span>
      <span className="sr-only">{words}</span>
    </span>
  );
}

/** The list of a panel's sections, with the open one marked. */
export async function PanelNavList({ panel, items, current, unread = 0 }: { panel: Panel; items: NavItem[]; current: string | null; unread?: number }) {
  const t = await getTranslations('panel');
  // Section names are looked up by key; tests/unit/panel-nav.test.ts proves every key has its texts.
  const sectionName = t as unknown as (key: string) => string;
  return (
    <ul className="grid grid-cols-2 gap-1 desk:grid-cols-1">
      {items.map((item) => (
        <li key={item.key}>
          <Link
            href={`/${panel}${item.key ? `/${item.key}` : ''}`}
            aria-current={current === item.key ? 'page' : undefined}
            className={navLink}
          >
            <Icon name={item.icon} />
            <span className="min-w-0 flex-1">{sectionName(`${panel}.sections.${item.key || 'home'}.nav`)}</span>
            {item.key === 'notifications' && unread > 0 ? <UnreadMark count={unread} words={t('unread', { count: unread })} /> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The layout shared by the dashboards (design system §3): from 1200px a 240px sidebar
 * beside the content; below that, the same navigation behind a menu button at the top,
 * laid out in two columns.
 */
export async function PanelFrame({ homeHref, nav, notice, children }: { homeHref: string; nav: ReactNode; /** Shown beside the menu button while the menu is closed on small screens. */ notice?: ReactNode; children: ReactNode }) {
  const t = await getTranslations('panel');
  const tc = await getTranslations('common');
  return (
    <div className="mx-auto w-full max-w-[1280px] desk:grid desk:grid-cols-[240px_minmax(0,1fr)] desk:items-start">
      <aside className="gutter flex print:hidden flex-wrap items-center justify-between gap-3 border-b border-line bg-surface py-3 desk:sticky desk:top-0 desk:max-h-dvh desk:flex-col desk:flex-nowrap desk:items-stretch desk:justify-start desk:gap-6 desk:overflow-y-auto desk:border-b-0 desk:bg-transparent desk:px-4 desk:py-6">
        <Link href={homeHref} className="rounded-control desk:px-3">
          <Logo label={tc('brand')} />
        </Link>
        {notice}
        <Disclosure openLabel={t('menuOpen')} closeLabel={t('menuClose')} showFrom="desk" panelClassName="block basis-full">
          <nav aria-label={t('navLabel')} className="flex flex-col gap-4">
            {nav}
          </nav>
        </Disclosure>
      </aside>
      <main id="main" className="gutter flex min-w-0 flex-col gap-6 py-6 desk:ps-4">
        {children}
      </main>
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
  const panels = panelsOf(context);
  const home = panel === 'account' ? (panels[0] ?? null) : panel;
  const onAccount = panel === 'account';
  const unread = home ? ((await myUnread())[home] ?? 0) : 0;

  return (
    <PanelFrame
      homeHref={home ? `/${home}` : '/account'}
      notice={
        home && unread > 0 ? (
          <Link href={`/${home}/notifications`} className="ms-auto inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-blue-700 desk:hidden">
            <Icon name="bell" />
            <UnreadMark count={unread} words={t('unread', { count: unread })} />
          </Link>
        ) : null
      }
      nav={
        <>
          {home === 'brand' && context.brands.length > 1 ? <BrandSwitch context={context} /> : null}
          {home ? <PanelNavList panel={home} items={navOf(home, context)} current={onAccount ? null : current} unread={unread} /> : null}
          <ul className="grid grid-cols-2 gap-1 border-t border-line pt-4 desk:grid-cols-1">
            {panels
              .filter((other) => other !== home)
              .map((other) => (
                <li key={other}>
                  <Link href={`/${other}`} className={navLink}>
                    <Icon name="arrow" flip />
                    <span className="min-w-0 flex-1">{t(`${other}.nav`)}</span>
                  </Link>
                </li>
              ))}
            <li>
              <Link href="/account" aria-current={onAccount ? 'page' : undefined} className={navLink}>
                <Icon name="user" />
                <span className="min-w-0 flex-1">{t('account')}</span>
              </Link>
            </li>
          </ul>
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <LanguageSwitch />
            <form action={signOutAction}>
              <button type="submit" className={buttonClass('secondary')}>
                {t('signOut')}
              </button>
            </form>
          </div>
        </>
      }
    >
      {children}
    </PanelFrame>
  );
}

/**
 * The top of a dashboard page: where you are (eyebrow), the page's one `h1`, and at most
 * one primary action opposite it.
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
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow ? <p className="text-small font-semibold text-muted">{eyebrow}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="t-h1">{title}</h1>
          {chip}
        </div>
        {lead ? <div className="text-body max-w-[65ch] text-muted">{lead}</div> : null}
      </div>
      {action}
    </header>
  );
}
