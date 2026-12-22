import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { signOutAction } from '@/lib/auth/actions';
import { panelsOf, type Panel, type SessionContext } from '@/lib/auth/context';
import { buttonClass } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitch } from '@/components/ui/language-switch';

const navLink =
  'text-small inline-flex min-h-11 items-center rounded-control px-3 font-semibold text-muted hover:text-ink aria-[current=page]:bg-blue-100 aria-[current=page]:text-blue-700';

/**
 * The frame shared by the three dashboards and the account page. Each dashboard fills it
 * with its own navigation as its modules are built; for now: overview, team, account.
 */
export async function PanelShell({
  context,
  panel,
  current,
  children,
}: {
  context: SessionContext;
  panel: Panel | 'account';
  current: 'overview' | 'team' | 'account';
  children: ReactNode;
}) {
  const t = await getTranslations('panel');
  const tc = await getTranslations('common');
  const panels = panelsOf(context);
  const home = panel === 'account' ? (panels[0] ?? null) : panel;
  const hasTeam = home === 'admin' || home === 'brand';

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-[clamp(16px,4vw,48px)] py-6">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Link href={home ? `/${home}` : '/account'} className="rounded-control">
          <Logo label={tc('brand')} />
        </Link>
        <nav aria-label={t('navLabel')} className="flex flex-wrap items-center gap-1">
          {home ? (
            <Link href={`/${home}`} aria-current={current === 'overview' ? 'page' : undefined} className={navLink}>
              {t(`${home}.nav`)}
            </Link>
          ) : null}
          {hasTeam ? (
            <Link href={`/${home}/team`} aria-current={current === 'team' ? 'page' : undefined} className={navLink}>
              {t('team')}
            </Link>
          ) : null}
          {panels
            .filter((other) => other !== home)
            .map((other) => (
              <Link key={other} href={`/${other}`} className={navLink}>
                {t(`${other}.nav`)}
              </Link>
            ))}
          <Link href="/account" aria-current={current === 'account' ? 'page' : undefined} className={navLink}>
            {t('account')}
          </Link>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSwitch />
          <form action={signOutAction}>
            <button type="submit" className={buttonClass('secondary')}>
              {t('signOut')}
            </button>
          </form>
        </div>
      </header>
      <main id="main" className="flex flex-col gap-6">
        {children}
      </main>
    </div>
  );
}

/** The screen's one blue stage: who you are here, and the state that matters most. */
export function Stage({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-stage bg-blue-600 p-[clamp(20px,4vw,40px)] text-surface">
      <p className="text-small font-semibold text-blue-on">{eyebrow}</p>
      <h1 className="font-display text-[clamp(28px,4vw,44px)] leading-[1.2] font-extrabold">{title}</h1>
      {children}
    </section>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card">
      <h2 className="font-display text-2xl leading-[1.3] font-extrabold">{title}</h2>
      {children}
    </section>
  );
}
