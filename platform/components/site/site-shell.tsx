import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { getSessionContext, homePathOf } from '@/lib/auth/context';
import { isProduction } from '@/lib/env';
import { siteFacts } from '@/lib/site';
import { buttonClass } from '@/components/ui/button';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

/**
 * The frame of every public page: the header, the page, and the footer, on a white ground.
 * A signed-in visitor is offered their dashboard instead of "sign in". The page lays itself
 * out: the homepage runs from edge to edge, the others stand in a `PageBody`.
 */
export async function SiteShell({ children }: { children: ReactNode }) {
  const t = await getTranslations('site');
  const context = await getSessionContext();
  const { commercialRegistration } = siteFacts();
  const dashboard = context ? homePathOf(context) : null;
  const legal = commercialRegistration ? (
    <span>{t.rich('footer.cr', { number: () => <bdi className="num">{commercialRegistration}</bdi> })}</span>
  ) : isProduction ? null : (
    <span>{t('footer.crMissing')}</span>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SiteHeader dashboard={dashboard} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter year={new Date().getFullYear()} legal={legal} dashboard={dashboard} />
    </div>
  );
}

/** The column of a public page that is not the homepage, clear of the header that floats over its top. */
export function PageBody({ children }: { children: ReactNode }) {
  return <div className="shell flex flex-col gap-[clamp(40px,7vw,88px)] pt-[104px] pb-16 md:pt-[132px] md:pb-24">{children}</div>;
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
