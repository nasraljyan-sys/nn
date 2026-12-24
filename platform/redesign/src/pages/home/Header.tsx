import { useEffect, useRef, useState } from 'react';
import { BRAND, useApp } from '@/app/state';
import { Icon, Mark, type IconName } from '@/ui/icons';
import { cx, Dialog, IconButton } from '@/ui/kit';
import { TileLink } from './base';
import { JoinButton } from './Requests';

/** Lies flat on the page at the top, then lifts into a white floating bar once the reader scrolls. */
export function Header() {
  const { t, p, href, go } = useApp();
  const [lifted, setLifted] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const on = () => setLifted(window.scrollY > 24);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  const services: { sub: string; icon: IconName; label: string; note: string }[] = [
    { sub: 'process', icon: 'megaphone', label: t('إدارة الحملة كاملة', 'Full campaign management'), note: t('من الموجز إلى التسوية', 'From the brief to the settlement') },
    { sub: 'features', icon: 'clip', label: t('قصّ ونشر على ثلاث منصات', 'Clipping on three platforms'), note: t('تيك توك وريلز وشورتس', 'TikTok, Reels and Shorts') },
    { sub: 'safety', icon: 'shield', label: t('حماية علامتك', 'Brand protection'), note: t('مراجعة كل مقطع بيد شخص', 'A person reviews every clip') },
    { sub: 'dashboards', icon: 'chart', label: t('تقارير المشاهدات', 'View reports'), note: t('كل رقم بمصدره ووقته', 'Every number with its source and time') },
  ];
  const links = [
    { sub: 'results', label: t('الحملات', 'Campaigns') },
    { sub: 'pricing', label: t('الأسعار', 'Pricing') },
    { sub: 'about', label: t('من نحن', 'About') },
    { sub: 'faq', label: t('الأسئلة', 'Questions') },
  ];
  const link = 'inline-flex min-h-11 items-center rounded-control px-3 text-[15px] font-medium text-muted transition-colors hover:text-ink';
  return (
    <header className="sticky top-[calc(var(--bar)+8px)] z-50 -mb-[64px] px-[clamp(8px,2.2vw,32px)]">
      <div className={cx('mx-auto flex h-16 max-w-[1320px] items-center gap-2 rounded-[18px] ps-3 pe-2.5 transition-[background-color,box-shadow] duration-200 md:ps-4', lifted ? 'bg-surface shadow-[0_1px_2px_rgb(12_20_48/0.06),0_10px_34px_rgb(12_20_48/0.10)]' : 'bg-surface/0')}>
        <a href={href('home')} className="flex min-h-11 items-center gap-2.5"><Mark size={34} /><span className="font-display text-[26px] leading-none font-extrabold max-sm:sr-only">{p(BRAND)}</span></a>
        <nav aria-label={t('أقسام الصفحة', 'Page sections')} className="mx-auto hidden items-center lg:flex">
          <Services label={t('خدماتنا', 'Services')} items={services} className={link} />
          {links.map((x) => <a key={x.sub} href={href('home', x.sub)} className={link}>{x.label}</a>)}
        </nav>
        <div className="flex items-center gap-1 max-lg:ms-auto">
          <JoinButton className={cx(link, 'max-lg:hidden')} />
          <Menu label={t('دخول', 'Sign in')} className={cx(link, 'gap-1')} wrap="max-md:hidden" items={[{ href: href('advertiser'), icon: 'megaphone', label: t('دخول المعلن', 'Advertiser sign-in') }, { href: href('clipper'), icon: 'scissors', label: t('دخول الكليبر', 'Clipper sign-in') }]} />
          <TileLink s="md" href={href('advertiser', 'new')}>{t('ابدأ حملتك', 'Start a campaign')}</TileLink>
          <IconButton icon="menu" label={t('القائمة', 'Menu')} onClick={() => setMenu(true)} className="bg-line-soft lg:hidden" />
        </div>
      </div>
      <Dialog open={menu} onClose={() => setMenu(false)} title={p(BRAND)}>
        <nav className="grid text-ink">
          {[...services, ...links].map((x) => <a key={x.sub} href={href('home', x.sub)} onClick={() => setMenu(false)} className="h-item border-b border-line-soft py-3">{x.label}</a>)}
        </nav>
        <div className="mt-5 grid grid-cols-2 gap-2">
          {([['advertiser', t('دخول المعلن', 'Advertiser sign-in')], ['clipper', t('دخول الكليبر', 'Clipper sign-in')]] as const).map(([k, label]) => <button key={k} type="button" onClick={() => go(k)} className="min-h-11 rounded-control px-3 text-[15px] font-semibold ring-1 ring-line ring-inset hover:bg-line-soft">{label}</button>)}
        </div>
        <JoinButton className="mt-2 min-h-11 w-full rounded-control text-[15px] font-semibold text-blue-700 hover:bg-blue-100" />
      </Dialog>
    </header>
  );
}

/** Opens under its button; closes on Escape, on an outside press, and when focus leaves. */
function useMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('focusin', away); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return { open, setOpen, box, button };
}
function Menu({ label, items, className, wrap }: { label: string; items: { href: string; icon: IconName; label: string }[]; className: string; wrap: string }) {
  const { open, setOpen, box, button } = useMenu();
  return (
    <div ref={box} className={cx('relative', wrap)}>
      <button ref={button} type="button" aria-expanded={open} aria-controls="menu-signin" onClick={() => setOpen((v) => !v)} className={className}>{label}<Icon name="down" size={16} className={cx('transition-transform duration-200', open && 'rotate-180')} /></button>
      <div id="menu-signin" hidden={!open} className="absolute end-0 top-full mt-2 min-w-[210px] animate-fade rounded-card bg-surface p-1.5 text-ink shadow-float ring-1 ring-line">
        {items.map((x) => <a key={x.label} href={x.href} className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-[15px] font-semibold hover:bg-line-soft"><Icon name={x.icon} size={18} className="text-blue-600" />{x.label}</a>)}
      </div>
    </div>
  );
}
function Services({ label, items, className }: { label: string; items: { sub: string; icon: IconName; label: string; note: string }[]; className: string }) {
  const { href } = useApp();
  const { open, setOpen, box, button } = useMenu();
  return (
    <div ref={box} className="relative">
      <button ref={button} type="button" aria-expanded={open} aria-controls="menu-services" onClick={() => setOpen((v) => !v)} className={cx(className, 'gap-1')}>{label}<Icon name="down" size={16} className={cx('transition-transform duration-200', open && 'rotate-180')} /></button>
      <div id="menu-services" hidden={!open} className="absolute start-0 top-full mt-2 w-[540px] animate-fade rounded-[18px] bg-surface p-2 text-ink shadow-float ring-1 ring-line">
        <div className="grid grid-cols-2 gap-1">
          {items.map((x) => (
            <a key={x.sub} href={href('home', x.sub)} onClick={() => setOpen(false)} className="grid grid-cols-[40px_1fr] items-center gap-3 rounded-card p-3 transition-colors hover:bg-line-soft">
              <span className="grid size-10 place-items-center rounded-control bg-blue-100 text-blue-700"><Icon name={x.icon} size={20} /></span>
              <span className="grid"><span className="text-[15px] leading-6 font-semibold">{x.label}</span><span className="text-micro text-muted">{x.note}</span></span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
