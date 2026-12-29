'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useMedia } from '@/lib/use-media';
import { Icon } from '@/components/ui/icon';
import { Logo, Wordmark } from '@/components/ui/logo';
import { A, phoneWide, TileLink } from '@/components/ui/tile';

const link = 'inline-flex min-h-10 items-center text-start text-[15px] leading-snug text-muted transition-colors hover:text-blue-700';

/**
 * The public site's footer: the logo and one line about it, the two ways in, lists of links
 * (folded on phones), the legal line, and the logo again across the whole page.
 * `legal` is printed as it comes: the commercial registration, or what stands in for it.
 */
export function SiteFooter({ year, legal, dashboard }: { year: number; legal: ReactNode; dashboard: string | null }) {
  const t = useTranslations('site');
  const tc = useTranslations('common');
  const wide = useMedia('(min-width: 48rem)', true);

  const lists: Array<{ title: string; items: Array<[href: string, label: string]> }> = [
    {
      title: t('footer.forClippers'),
      items: [
        ['/campaigns', t('footer.explore')],
        ['/clippers', t('footer.howEarn')],
        ['/#calculator', t('footer.calculator')],
        ['/join/clipper', t('nav.joinClipper')],
      ],
    },
    {
      title: t('footer.forAdvertisers'),
      items: [
        ['/advertisers', t('footer.management')],
        ['/how-it-works', t('nav.how')],
        ['/advertisers#booking', t('footer.bookCall')],
        ['/join/advertiser', t('nav.requestCampaign')],
      ],
    },
    {
      title: t('footer.help'),
      items: [
        ['/faq', t('nav.faq')],
        ['/contact', t('footer.contact')],
        dashboard ? [dashboard, t('nav.dashboard')] : ['/login', t('footer.signIn')],
      ],
    },
    {
      title: t('footer.legal'),
      items: [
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
              <Logo label={tc('brand')} size="h-11" />
            </A>
            <p className="mt-3 text-[15px] leading-[1.75] text-pretty text-muted">{t('footer.about')}</p>
          </div>
          <div className="flex items-center gap-2.5 max-sm:w-full max-sm:flex-col">
            <TileLink href="/join/clipper" v="outline" className={phoneWide}>
              {t('nav.joinClipper')}
            </TileLink>
            <TileLink href="/join/advertiser" className={phoneWide}>
              {t('nav.requestCampaign')}
            </TileLink>
          </div>
        </div>

        <nav aria-label={t('footer.label')} className="mt-9 border-t border-line md:mt-12 md:pt-10">
          <h2 className="pt-6 pb-3 text-[13px] font-semibold text-muted md:sr-only">{t('footer.label')}</h2>
          {wide ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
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
      {/* As wide as the page and cut by its bottom edge. */}
      <div aria-hidden="true" className="shell mt-8 select-none md:mt-6">
        <div className="aspect-[1372/330] overflow-hidden text-blue-300 opacity-70">
          <Wordmark className="w-full" />
        </div>
      </div>
    </footer>
  );
}
