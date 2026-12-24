'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from '@/lib/i18n/navigation';
import { useMedia } from '@/lib/use-media';
import { Icon } from '@/components/ui/icon';
import { LogoMark } from '@/components/ui/logo';
import { A, phoneWide, TileLink } from '@/components/ui/tile';

const link = 'inline-flex min-h-10 items-center text-start text-[15px] leading-snug text-muted transition-colors hover:text-blue-700';

/**
 * The public site's footer: the name and one line about it, the two ways in, lists of links
 * (folded on phones), the legal line, and the name again across the whole page.
 * `legal` is printed as it comes: the commercial registration, or what stands in for it.
 */
export function SiteFooter({ year, legal, dashboard }: { year: number; legal: ReactNode; dashboard: string | null }) {
  const t = useTranslations('site');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const wide = useMedia('(min-width: 48rem)', true);
  const section = (id: string) => (pathname === '/' ? `#${id}` : `/#${id}`);

  const lists: Array<{ title: string; items: Array<[href: string, label: string]> }> = [
    {
      title: t('footer.services'),
      items: [
        [section('process'), t('footer.management')],
        [section('features'), t('footer.clipping')],
        [section('safety'), t('footer.protection')],
        [section('dashboards'), t('footer.reports')],
        [section('pricing'), t('footer.pricing')],
      ],
    },
    {
      title: t('footer.campaigns'),
      items: [
        [section('results'), t('footer.samples')],
        ['/example-campaign', t('footer.example')],
        [section('audience'), t('footer.podcasts')],
        [section('audience'), t('footer.restaurants')],
        [section('audience'), t('footer.sport')],
        [section('audience'), t('footer.travel')],
      ],
    },
    {
      title: t('footer.pages'),
      items: [
        ['/advertisers', t('nav.advertisers')],
        ['/clippers', t('nav.clippers')],
        ['/how-it-works', t('nav.how')],
        ['/faq', t('nav.faq')],
      ],
    },
    {
      title: t('footer.company'),
      items: [
        [section('about'), t('footer.aboutUs')],
        [section('booking'), t('footer.bookCall')],
        ['/contact', t('footer.contact')],
        ['/join/clipper', t('nav.joinClipper')],
      ],
    },
    {
      title: t('footer.help'),
      items: [
        [section('compare'), t('footer.compare')],
        dashboard ? [dashboard, t('nav.dashboard')] : ['/login', t('footer.signIn')],
        ['/terms', t('footer.terms')],
        ['/privacy', t('footer.privacy')],
      ],
    },
  ];
  const list = (items: Array<[string, string]>) => (
    <ul className="grid">
      {items.map(([href, label]) => (
        <li key={label} className="flex">
          <A href={href} className={link}>
            {label}
          </A>
        </li>
      ))}
    </ul>
  );

  return (
    <footer className="relative overflow-hidden bg-linear-to-b from-surface from-55% to-blue-100 print:hidden">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-blue-600 [mask-image:linear-gradient(to_right,transparent_4%,black_50%,transparent_96%)]" />
      <div className="shell pt-12 md:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-7">
          <div className="max-w-[330px]">
            <A href="/" className="inline-flex min-h-11 items-center gap-3 rounded-control">
              <LogoMark size={42} />
              <span className="font-display text-[30px] leading-none font-extrabold">{tc('brand')}</span>
            </A>
            <p className="mt-3 text-[15px] leading-[1.75] text-pretty text-muted">{t('footer.about')}</p>
          </div>
          <div className="flex items-center gap-2 max-sm:w-full max-sm:flex-col sm:gap-5">
            <TileLink href={section('booking')} className={phoneWide}>
              {t('footer.bookCall')}
            </TileLink>
            <A
              href="/join/clipper"
              className="inline-flex min-h-13 items-center justify-center rounded-[13px] px-3 text-[16px] font-semibold text-blue-700 underline decoration-blue-300 decoration-1 underline-offset-[6px] hover:decoration-blue-700 max-sm:w-full sm:pe-0"
            >
              {t('nav.joinClipper')}
            </A>
          </div>
        </div>

        <nav aria-label={t('footer.label')} className="mt-9 border-t border-line md:mt-12 md:pt-10">
          <h2 className="pt-6 pb-3 text-[13px] font-semibold text-muted md:sr-only">{t('footer.explore')}</h2>
          {wide ? (
            <div className="grid grid-cols-3 gap-x-6 gap-y-9 lg:grid-cols-5">
              {lists.map((group) => (
                <div key={group.title}>
                  <h3 className="mb-2.5 text-[15px] font-semibold">{group.title}</h3>
                  {list(group.items)}
                </div>
              ))}
            </div>
          ) : (
            <div className="border-b border-line">
              {lists.map((group) => (
                <details key={group.title} className="group border-t border-line">
                  <summary className="flex min-h-14 list-none items-center gap-2.5 [&::-webkit-details-marker]:hidden">
                    <h3 className="text-[16px] font-semibold">{group.title}</h3>
                    <span aria-hidden="true" className="fig text-[13px] text-muted">
                      {group.items.length}
                    </span>
                    <Icon name="chevron" size={18} className="ms-auto text-muted transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div className="pb-4">{list(group.items)}</div>
                </details>
              ))}
            </div>
          )}
        </nav>

        <p className="mt-8 flex flex-wrap gap-x-4 gap-y-1 border-line pb-1 text-[13px] text-muted md:mt-10 md:border-t md:pt-5">
          <span>{t('footer.rights', { year })}</span>
          {legal}
        </p>
      </div>
      <Wordmark />
    </footer>
  );
}

/** The name in both scripts around our slash, as wide as the page and cut by its bottom edge. */
function Wordmark() {
  const t = useTranslations('site');
  const names = [t('footer.nameHere'), t('footer.nameThere')];
  return (
    <div aria-hidden="true" className="shell mt-6 select-none md:mt-4">
      <div className="@container">
        <div className="flex h-[13.4cqw] items-start justify-between overflow-hidden font-display text-[16.5cqw] leading-[1.12] font-black">
          <span className="text-blue-300 opacity-70">{names[0]}</span>
          <svg viewBox="0 0 100 140" className="mt-[1.5cqw] h-[15.4cqw] shrink-0 overflow-visible">
            <path d="M12 124 88 17.6" strokeWidth="24" strokeLinecap="round" className="stroke-blue-600" />
          </svg>
          <span className="text-blue-300 opacity-70">{names[1]}</span>
        </div>
      </div>
    </div>
  );
}
