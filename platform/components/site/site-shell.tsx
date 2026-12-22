import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { getSessionContext, homePathOf } from '@/lib/auth/context';
import { isProduction } from '@/lib/env';
import { siteFacts } from '@/lib/site';
import { buttonClass } from '@/components/ui/button';
import { Disclosure } from '@/components/ui/disclosure';
import { Logo } from '@/components/ui/logo';
import { LanguageSwitch } from '@/components/ui/language-switch';
import { SiteNavLink } from './site-nav-link';

const sections = [
  { key: 'advertisers', href: '/advertisers' },
  { key: 'clippers', href: '/clippers' },
  { key: 'how', href: '/how-it-works' },
  { key: 'faq', href: '/faq' },
] as const;

/**
 * The frame of every public page: the navigation pill, the page, and the footer.
 * A signed-in visitor is offered their dashboard instead of "sign in".
 */
export async function SiteShell({ children }: { children: ReactNode }) {
  const t = await getTranslations('site');
  const tc = await getTranslations('common');
  const context = await getSessionContext();
  const facts = siteFacts();

  return (
    <div className="gutter mx-auto flex w-full max-w-[1280px] flex-col gap-[clamp(32px,6vw,72px)] py-4">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-card bg-surface px-4 py-2.5 shadow-card">
        <Link href="/" className="rounded-control">
          <Logo label={tc('brand')} />
        </Link>
        <Disclosure
          openLabel={t('nav.menuOpen')}
          closeLabel={t('nav.menuClose')}
          showFrom="desk"
          panelClassName="flex basis-full flex-col gap-3"
        >
          <nav aria-label={t('nav.label')} className="flex flex-col gap-1 desk:flex-row desk:items-center">
            {sections.map((section) => (
              <SiteNavLink key={section.key} href={section.href}>
                {t(`nav.${section.key}`)}
              </SiteNavLink>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 desk:border-0 desk:pt-0">
            <LanguageSwitch />
            {context ? (
              <Link href={homePathOf(context)} className={buttonClass('secondary')}>
                {t('nav.dashboard')}
              </Link>
            ) : (
              <Link href="/login" className={buttonClass('secondary')}>
                {t('nav.login')}
              </Link>
            )}
            <Link href="/join/advertiser" className={buttonClass('primary')}>
              {t('nav.requestCampaign')}
            </Link>
          </div>
        </Disclosure>
      </header>

      <main id="main" className="flex flex-col gap-[clamp(40px,7vw,88px)]">
        {children}
      </main>

      <footer className="text-small flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line py-6 text-muted">
        <p className="flex flex-wrap items-center gap-x-2">
          <span>{t('footer.rights', { year: new Date().getFullYear() })}</span>
          {facts.commercialRegistration ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{t.rich('footer.cr', { number: () => <bdi className="num">{facts.commercialRegistration}</bdi> })}</span>
            </>
          ) : isProduction ? null : (
            <>
              <span aria-hidden="true">·</span>
              <span>{t('footer.crMissing')}</span>
            </>
          )}
        </p>
        <nav aria-label={t('footer.label')} className="flex flex-wrap gap-x-1">
          {(['terms', 'privacy', 'contact'] as const).map((key) => (
            <Link
              key={key}
              href={`/${key}`}
              className="inline-flex min-h-11 items-center rounded-control px-2 font-semibold text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              {t(`footer.${key}`)}
            </Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}

/** The opening of a public page: its one `h1` and a lead paragraph. */
export function PageIntro({ title, lead, children }: { title: ReactNode; lead?: string; children?: ReactNode }) {
  return (
    <div className="flex max-w-[820px] flex-col gap-4">
      <h1 className="t-display">{title}</h1>
      {lead ? <p className="text-body max-w-[62ch] text-muted md:text-[18px]">{lead}</p> : null}
      {children}
    </div>
  );
}

/** A titled part of a public page. */
export function Section({
  title,
  lead,
  action,
  children,
}: {
  title: string;
  lead?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div className="flex max-w-[70ch] flex-col gap-2">
          <h2 className="t-h2">{title}</h2>
          {lead ? <p className="text-body text-muted">{lead}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Three or four short cards side by side; one column on a phone. */
export function CardGrid({ columns = 3, children }: { columns?: 3 | 4; children: ReactNode }) {
  return (
    <ul className={`grid gap-4 md:grid-cols-2 ${columns === 4 ? 'desk:grid-cols-4' : 'desk:grid-cols-3'}`}>{children}</ul>
  );
}

export function InfoCard({ title, body, step }: { title: string; body: string; step?: number }) {
  return (
    <li className="flex flex-col gap-2 rounded-card bg-surface p-6 shadow-card">
      {step ? (
        <span aria-hidden="true" className="num flex size-9 items-center justify-center rounded-chip bg-blue-100 font-extrabold text-blue-700">
          {step}
        </span>
      ) : null}
      <h3 className="t-h3">{title}</h3>
      <p className="text-body text-muted">{body}</p>
    </li>
  );
}

/** The closing call to action: a white card, so the page keeps its single blue stage. */
export async function ClosingCta({ title, primary = 'brand' }: { title: string; primary?: 'brand' | 'clipper' }) {
  const t = await getTranslations('site.nav');
  const brand = (
    <Link href="/join/advertiser" className={buttonClass(primary === 'brand' ? 'primary' : 'secondary')}>
      {t('requestCampaign')}
    </Link>
  );
  const clipper = (
    <Link href="/join/clipper" className={buttonClass(primary === 'clipper' ? 'primary' : 'secondary')}>
      {t('joinClipper')}
    </Link>
  );
  return (
    <section className="flex flex-wrap items-center justify-between gap-6 rounded-stage bg-surface p-[clamp(24px,5vw,56px)] shadow-card">
      <h2 className="t-h1 max-w-[20ch]">{title}</h2>
      <div className="flex flex-wrap gap-3">
        {primary === 'brand' ? brand : clipper}
        {primary === 'brand' ? clipper : brand}
      </div>
    </section>
  );
}

/** A list of questions that open in place. Uses the browser's own disclosure element. */
export function FaqList({ items }: { items: Array<{ q: string; a: string }> }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((item) => (
        <details key={item.q} className="group rounded-card bg-surface shadow-card">
          <summary className="text-body flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-card px-6 py-3 font-bold [&::-webkit-details-marker]:hidden">
            {item.q}
            <span aria-hidden="true" className="num text-[22px] leading-none text-blue-700 transition-transform duration-100 group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="text-body max-w-[70ch] px-6 pb-5 text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
