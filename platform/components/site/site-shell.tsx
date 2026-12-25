import { useId, type ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { getSessionContext, homePathOf } from '@/lib/auth/context';
import { isProduction } from '@/lib/env';
import { siteFacts } from '@/lib/site';
import { DemoChip } from '@/components/ui/chips';
import { Eyebrow } from '@/components/ui/eyebrow';
import { Icon, type IconName } from '@/components/ui/icon';
import { TileLink } from '@/components/ui/tile';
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

/**
 * The opening of a public page: its name, its one `h1`, a lead paragraph and what to do next.
 * With `side`, a picture or a panel stands beside the words on wide screens and under them on a phone.
 */
export function PageIntro({ badge, title, lead, side, children }: { badge?: string; title: ReactNode; lead?: string; side?: ReactNode; children?: ReactNode }) {
  const words = (
    <div className={`flex flex-col items-start gap-4 md:gap-5 ${side ? '' : 'max-w-[860px]'}`}>
      {badge ? <Eyebrow>{badge}</Eyebrow> : null}
      <h1 className="font-display text-[clamp(33px,4.3vw,62px)] leading-[1.12] font-extrabold text-balance">{title}</h1>
      {lead ? <p className="lead max-w-[56ch] md:text-[18px]">{lead}</p> : null}
      {children}
    </div>
  );
  if (!side) return words;
  return (
    <div className="grid items-center gap-9 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-16">
      {words}
      <div className="min-w-0">{side}</div>
    </div>
  );
}

/** The buttons of a page's opening: one under the other on a phone, side by side after that. */
export function Actions({ children }: { children: ReactNode }) {
  return <div className="mt-2 flex w-full flex-col gap-2.5 max-sm:[&>a>span:last-child]:flex-1 max-sm:[&>a>span:last-child]:ps-3 max-sm:[&>a>span:last-child]:pe-16 max-sm:[&>a>span:last-child]:text-center sm:w-auto sm:flex-row sm:flex-wrap">{children}</div>;
}

/** A titled part of a public page. `split` puts the heading beside the content on wide screens, and keeps it in sight. */
export function Section({
  title,
  lead,
  action,
  split = false,
  id,
  children,
}: {
  title: string;
  lead?: string;
  action?: ReactNode;
  split?: boolean;
  id?: string;
  children: ReactNode;
}) {
  const heading = useId();
  return (
    <section
      id={id}
      aria-labelledby={heading}
      className={`scroll-mt-28 ${split ? 'grid gap-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16' : 'flex flex-col gap-7 md:gap-10'}`}
    >
      <div className={split ? 'flex flex-col items-start gap-3 lg:sticky lg:top-[calc(var(--bar)+112px)] lg:self-start' : 'flex flex-wrap items-end justify-between gap-x-8 gap-y-4'}>
        <div className="flex max-w-[46ch] flex-col gap-3">
          <h2 id={heading} className="font-display text-[clamp(26px,3vw,42px)] leading-[1.18] font-bold text-balance">
            {title}
          </h2>
          {lead ? <p className="lead">{lead}</p> : null}
        </div>
        {action}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** Three or four short cards side by side; one column on a phone. */
export function CardGrid({ columns = 3, ordered = false, children }: { columns?: 2 | 3 | 4; ordered?: boolean; children: ReactNode }) {
  const List = ordered ? 'ol' : 'ul';
  const wide = { 2: '', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' }[columns];
  return <List className={`grid gap-3 sm:grid-cols-2 md:gap-5 ${wide}`}>{children}</List>;
}

/** A card with one hairline. It opens with a picture, an icon or the number of its step. */
export function InfoCard({ title, body, step, icon, picture }: { title: string; body: string; step?: number; icon?: IconName; picture?: string }) {
  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-card bg-surface ring-1 ring-line ring-inset">
      {picture ? (
        // eslint-disable-next-line @next/next/no-img-element -- a fixed file with its size written on it
        <img src={`/media/${picture}.jpg`} alt="" width={1280} height={720} loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
      ) : null}
      <div className={`flex flex-1 flex-col gap-2 p-5 md:p-6 ${picture ? '' : 'min-h-[180px]'}`}>
        {step ? (
          <span aria-hidden="true" className="fig mb-auto grid h-7 w-9 place-items-center rounded-chip bg-ink text-[14px] text-surface">
            {String(step).padStart(2, '0')}
          </span>
        ) : icon ? (
          <span className="mb-auto grid size-11 place-items-center rounded-control bg-blue-100 text-blue-700">
            <Icon name={icon} />
          </span>
        ) : null}
        <h3 className="h-item pt-4">{title}</h3>
        <p className="text-[15px] leading-[1.75] text-pretty text-muted">{body}</p>
      </div>
    </li>
  );
}

/** Short statements, each with a tick, parted by hairlines. */
export function Ticks({ items }: { items: string[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3.5 py-4 text-[15px] leading-[1.7] md:text-[16px]">
          <span aria-hidden="true" className="mt-1 grid size-5 shrink-0 place-items-center rounded-chip bg-blue-600 text-surface">
            <Icon name="check" size={13} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

/** One of our dashboards with demo data in it, as a window on a pale ground. */
export async function DashboardShot({ screen, alt }: { screen: 'overview' | 'campaign' | 'reports' | 'review' | 'wallet'; alt: string }) {
  const locale = await getLocale();
  return (
    <figure className="rounded-stage bg-blue-100 p-2.5 md:p-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- a fixed file with its size written on it */}
      <img src={`/media/s-${screen}-${locale}.webp`} alt={alt} width={1200} height={900} loading="lazy" decoding="async" className="block w-full rounded-card shadow-clip ring-1 ring-line" />
      <figcaption className="flex justify-end pt-2.5 text-muted md:pt-3">
        <DemoChip />
      </figcaption>
    </figure>
  );
}

/** What ends a public page: the next step, on a pale ground with our slash behind it. */
export async function ClosingCta({ title, primary = 'brand' }: { title: string; primary?: 'brand' | 'clipper' }) {
  const t = await getTranslations('site.nav');
  const brand = (
    <TileLink href="/join/advertiser" v={primary === 'brand' ? 'primary' : 'outline'}>
      {t('requestCampaign')}
    </TileLink>
  );
  const clipper = (
    <TileLink href="/join/clipper" v={primary === 'clipper' ? 'primary' : 'outline'}>
      {t('joinClipper')}
    </TileLink>
  );
  return (
    <section className="relative overflow-hidden rounded-stage bg-blue-100 px-[clamp(20px,5vw,72px)] py-[clamp(36px,6vw,84px)]">
      <svg viewBox="0 0 200 200" aria-hidden="true" className="pointer-events-none absolute -end-16 -bottom-20 size-[260px] md:-end-4 md:-bottom-24 md:size-[460px]">
        <path d="M62 168 138 32" className="stroke-surface" strokeWidth="34" strokeLinecap="round" />
      </svg>
      <div className="relative flex flex-col items-start gap-7">
        <h2 className="h-sec max-w-[19ch]">{title}</h2>
        <Actions>
          {primary === 'brand' ? brand : clipper}
          {primary === 'brand' ? clipper : brand}
        </Actions>
      </div>
    </section>
  );
}

/** A list of questions that open in place. Uses the browser's own disclosure element. */
export function FaqList({ items }: { items: Array<{ q: string; a: string }> }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-15 cursor-pointer list-none items-center justify-between gap-5 py-4 font-display text-[19px] leading-[1.35] font-bold transition-colors hover:text-blue-700 md:text-[21px] [&::-webkit-details-marker]:hidden">
            {item.q}
            <Icon name="plus" className="size-5 text-blue-600 transition-transform duration-200 group-open:rotate-45" />
          </summary>
          <p className="max-w-[68ch] pb-6 text-[15px] leading-[1.85] text-pretty text-muted md:text-[16px]">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

/** The blue panel beside a public form, or behind a page's key figure: at most one on a page. */
export function BluePanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col gap-4 overflow-hidden rounded-stage bg-blue-600 p-[clamp(20px,3.4vw,40px)] text-surface ${className}`}>{children}</div>;
}

/** A form and what stands beside it. */
export function FormLayout({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
      <div className="lg:sticky lg:top-[calc(var(--bar)+104px)]">{side}</div>
      <div className="flex min-w-0 flex-col gap-6 rounded-stage bg-surface p-[clamp(18px,3.4vw,40px)] ring-1 ring-line ring-inset">{children}</div>
    </div>
  );
}

/** Numbered steps on the blue panel. */
export function PanelSteps({ items }: { items: string[] }) {
  return (
    <ol className="flex flex-col divide-y divide-surface/20 border-t border-surface/20">
      {items.map((item, index) => (
        <li key={item} className="flex items-center gap-3.5 py-3.5 text-[15px] leading-[1.6]">
          <span aria-hidden="true" className="fig grid h-7 w-9 shrink-0 place-items-center rounded-chip bg-surface text-[14px] text-blue-700">
            {String(index + 1).padStart(2, '0')}
          </span>
          {item}
        </li>
      ))}
    </ol>
  );
}
