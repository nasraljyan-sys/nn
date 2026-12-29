'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/i18n/navigation';
import { dialogClass } from '@/components/ui/dialog';
import { Icon } from '@/components/ui/icon';
import { LanguageSwitch } from '@/components/ui/language-switch';
import { Logo } from '@/components/ui/logo';
import { A, TileLink } from '@/components/ui/tile';

const link = 'inline-flex min-h-11 items-center rounded-control px-2.5 text-[15px] font-medium whitespace-nowrap text-muted transition-colors 2xl:px-3 hover:text-ink aria-[current=page]:text-blue-700';

/**
 * The public site's header. It lies flat on the page at the top, then lifts into a white
 * floating bar once the reader scrolls. `dashboard` is the signed-in visitor's own dashboard;
 * without it the header offers signing in.
 */
export function SiteHeader({ dashboard }: { dashboard: string | null }) {
  const t = useTranslations('site');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    const onScroll = () => setLifted(window.scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { href: '/campaigns', label: t('nav.campaigns') },
    { href: '/clippers', label: t('nav.clippers') },
    { href: '/advertisers', label: t('nav.advertisers') },
    { href: '/how-it-works', label: t('nav.how') },
    { href: '/faq', label: t('nav.faq') },
  ];
  const account = dashboard ? { href: dashboard, label: t('nav.dashboard') } : { href: '/login', label: t('nav.login') };
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? ('page' as const) : undefined);

  return (
    <header className="sticky top-[calc(var(--bar)+8px)] z-40 -mb-16 px-[clamp(8px,2.2vw,32px)] print:hidden">
      <div
        className={`mx-auto flex h-16 max-w-[1320px] items-center gap-2 rounded-[18px] ps-3 pe-2.5 transition-[background-color,box-shadow] duration-200 md:ps-4 ${lifted ? 'bg-surface shadow-bar' : 'bg-surface/0'}`}
      >
        <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-control">
          <Logo label={tc('brand')} />
        </Link>
        {/* English says the same in more letters: its sections wait in the menu until there is room for them. */}
        <nav aria-label={t('nav.label')} className="mx-auto hidden items-center lg:flex [&:lang(en)]:max-xl:hidden">
          {links.map((item) => (
            <A key={item.href} href={item.href} aria-current={current(item.href)} className={link}>
              {item.label}
            </A>
          ))}
        </nav>
        <div className="flex items-center gap-1 max-lg:ms-auto [&:lang(en)]:max-xl:ms-auto">
          <div className="max-xl:hidden">
            <LanguageSwitch className="px-2.5 text-muted hover:text-ink 2xl:px-3" />
          </div>
          <A href={account.href} aria-current={current(account.href)} className={`${link} max-md:hidden`}>
            {account.label}
          </A>
          {/* The two ways in, side by side. A phone has room for neither beside the name: there the campaigns stand, and both ways are in the menu. */}
          <div className="flex items-center gap-2 max-md:hidden">
            <TileLink s="md" v="outline" href="/join/clipper">
              {t('nav.startClipper')}
            </TileLink>
            <TileLink s="md" href="/join/advertiser">
              {t('nav.requestCampaign')}
            </TileLink>
          </div>
          <A href="/campaigns" className="inline-flex min-h-11 items-center rounded-control bg-blue-100 px-4 text-[15px] font-semibold text-blue-700 transition-colors hover:bg-blue-300 md:hidden">
            {t('nav.campaigns')}
          </A>
          <PhoneMenu title={tc('brand')} openLabel={t('nav.menuOpen')} closeLabel={t('nav.menuClose')}>
            <nav aria-label={t('nav.label')} className="grid">
              {links.map((item) => (
                <A key={item.href} href={item.href} aria-current={current(item.href)} className="h-item border-b border-line-soft py-3 aria-[current=page]:text-blue-700">
                  {item.label}
                </A>
              ))}
            </nav>
            <div className="mt-5 grid gap-2">
              <TileLink wide href="/join/clipper" v="outline">
                {t('nav.startClipper')}
              </TileLink>
              <TileLink wide href="/join/advertiser">
                {t('nav.requestCampaign')}
              </TileLink>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <A href={account.href} className="text-small inline-flex min-h-11 items-center justify-center rounded-control px-3 font-semibold ring-1 ring-line ring-inset hover:bg-line-soft">
                {account.label}
              </A>
              <LanguageSwitch className="justify-center ring-1 ring-line ring-inset hover:bg-line-soft" />
            </div>
          </PhoneMenu>
        </div>
      </div>
    </header>
  );
}

/** Everything the bar has no room for on a narrow screen, in a sheet at the bottom of it. */
function PhoneMenu({ title, openLabel, closeLabel, children }: { title: string; openLabel: string; closeLabel: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const iconButton = 'inline-flex size-11 items-center justify-center rounded-control transition-colors hover:bg-line-soft';
  return (
    <>
      <button type="button" aria-haspopup="dialog" aria-label={openLabel} onClick={() => dialog.current?.showModal()} className={`${iconButton} bg-line-soft xl:hidden`}>
        <Icon name="menu" size={20} />
      </button>
      <dialog
        ref={dialog}
        aria-label={openLabel}
        data-lenis-prevent
        onClick={(event) => {
          // A press outside the sheet, or on a link in it, closes it.
          if (event.target === event.currentTarget || (event.target as Element).closest('a')) close();
        }}
        className={dialogClass}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line-soft bg-surface py-1.5 ps-5 pe-2">
          <p className="t-h3">{title}</p>
          <button type="button" aria-label={closeLabel} onClick={close} className={iconButton}>
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="p-5 pt-2 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>
      </dialog>
    </>
  );
}
