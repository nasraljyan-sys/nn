'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/i18n/navigation';
import { dialogClass } from '@/components/ui/dialog';
import { Icon, type IconName } from '@/components/ui/icon';
import { LanguageSwitch } from '@/components/ui/language-switch';
import { LogoMark } from '@/components/ui/logo';
import { A, TileLink } from '@/components/ui/tile';

const link = 'inline-flex min-h-11 items-center rounded-control px-3 text-[15px] font-medium whitespace-nowrap text-muted transition-colors hover:text-ink aria-[current=page]:text-blue-700';

/**
 * The public site's header. It lies flat on the page at the top, then lifts into a white
 * floating bar once the reader scrolls. `dashboard` is the signed-in visitor's own dashboard;
 * without it the header offers signing in.
 */
export function SiteHeader({ dashboard }: { dashboard: string | null }) {
  const t = useTranslations('site');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const section = (id: string) => (pathname === '/' ? `#${id}` : `/#${id}`);
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    const onScroll = () => setLifted(window.scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  const services: Array<{ href: string; icon: IconName; label: string; note: string }> = [
    { href: section('process'), icon: 'megaphone', label: t('header.management'), note: t('header.managementNote') },
    { href: section('features'), icon: 'clip', label: t('header.clipping'), note: t('header.clippingNote') },
    { href: section('safety'), icon: 'shield', label: t('header.protection'), note: t('header.protectionNote') },
    { href: section('dashboards'), icon: 'columns', label: t('header.reports'), note: t('header.reportsNote') },
  ];
  const links = [
    { href: section('results'), label: t('header.campaigns') },
    { href: section('pricing'), label: t('header.pricing') },
    { href: section('about'), label: t('header.about') },
    { href: '/faq', label: t('header.questions') },
    { href: '/clippers', label: t('nav.clippers') },
  ];
  const account = dashboard ? { href: dashboard, label: t('nav.dashboard') } : { href: '/login', label: t('nav.login') };
  const current = (href: string) => (pathname === href ? ('page' as const) : undefined);

  return (
    <header className="sticky top-[calc(var(--bar)+8px)] z-40 -mb-16 px-[clamp(8px,2.2vw,32px)] print:hidden">
      <div
        className={`mx-auto flex h-16 max-w-[1320px] items-center gap-2 rounded-[18px] ps-3 pe-2.5 transition-[background-color,box-shadow] duration-200 md:ps-4 ${lifted ? 'bg-surface shadow-bar' : 'bg-surface/0'}`}
      >
        <Link href="/" className="flex min-h-11 items-center gap-2.5 rounded-control">
          <LogoMark size={34} />
          <span className="font-display text-[26px] leading-none font-extrabold max-sm:sr-only">{tc('brand')}</span>
        </Link>
        <nav aria-label={t('nav.label')} className="mx-auto hidden items-center lg:flex">
          <Services label={t('header.services')}>
            {(close) =>
              services.map((item) => (
                <A key={item.href} href={item.href} onClick={close} className="grid grid-cols-[40px_1fr] items-center gap-3 rounded-card p-3 transition-colors hover:bg-line-soft">
                  <span className="grid size-10 place-items-center rounded-control bg-blue-100 text-blue-700">
                    <Icon name={item.icon} size={20} />
                  </span>
                  <span className="grid">
                    <span className="text-[15px] leading-6 font-semibold">{item.label}</span>
                    <span className="text-micro text-muted">{item.note}</span>
                  </span>
                </A>
              ))
            }
          </Services>
          {links.map((item) => (
            <A key={item.href} href={item.href} aria-current={current(item.href)} className={link}>
              {item.label}
            </A>
          ))}
        </nav>
        <div className="flex items-center gap-1 max-lg:ms-auto">
          <div className="max-xl:hidden">
            <LanguageSwitch className="px-3 text-muted hover:text-ink" />
          </div>
          <A href={account.href} aria-current={current(account.href)} className={`${link} max-md:hidden`}>
            {account.label}
          </A>
          <TileLink s="md" href="/join/advertiser">
            {t('nav.requestCampaign')}
          </TileLink>
          <PhoneMenu title={tc('brand')} openLabel={t('nav.menuOpen')} closeLabel={t('nav.menuClose')}>
            <nav aria-label={t('nav.label')} className="grid">
              {[...services, ...links].map((item) => (
                <A key={item.href} href={item.href} aria-current={current(item.href)} className="h-item border-b border-line-soft py-3 aria-[current=page]:text-blue-700">
                  {item.label}
                </A>
              ))}
            </nav>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <A href={account.href} className="text-small inline-flex min-h-11 items-center justify-center rounded-control px-3 font-semibold ring-1 ring-line ring-inset hover:bg-line-soft">
                {account.label}
              </A>
              <LanguageSwitch className="justify-center ring-1 ring-line ring-inset hover:bg-line-soft" />
            </div>
            <A href="/join/clipper" className="mt-2 flex min-h-11 items-center justify-center rounded-control text-[15px] font-semibold text-blue-700 hover:bg-blue-100">
              {t('nav.joinClipper')}
            </A>
          </PhoneMenu>
        </div>
      </div>
    </header>
  );
}

/** Opens under its button; closes on Escape, on a press outside it, and when the focus leaves it. */
function Services({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" aria-expanded={open} aria-controls="menu-services" onClick={() => setOpen((value) => !value)} className={`${link} gap-1`}>
        {label}
        <Icon name="chevron" size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id="menu-services" hidden={!open} className="absolute start-0 top-full mt-2 w-[540px] animate-fade rounded-[18px] bg-surface p-2 text-ink shadow-float ring-1 ring-line">
        <div className="grid grid-cols-2 gap-1">{children(() => setOpen(false))}</div>
      </div>
    </div>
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
