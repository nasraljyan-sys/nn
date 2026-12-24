import { useEffect, useRef, useState } from 'react';
import { BRAND, useApp } from '@/app/state';
import { Icon, Mark } from '@/ui/icons';
import { buttonClass, cx, Dialog, IconButton } from '@/ui/kit';

export function Header() {
  const { t, p, href, go } = useApp();
  const [tone, setTone] = useState<'blue' | 'ink' | 'light'>('blue');
  const [menu, setMenu] = useState(false);
  const solid = tone === 'light';
  const bar = useRef<HTMLElement>(null);
  // The header takes the colour of the section under it, once that section has reached the header's top edge.
  useEffect(() => {
    const seen = new Map<Element, boolean>();
    let io: IntersectionObserver | undefined;
    const watch = () => {
      io?.disconnect();
      const line = Math.round(parseFloat(getComputedStyle(bar.current!).top) || 0) + 4;
      io = new IntersectionObserver((entries) => {
        for (const e of entries) seen.set(e.target, e.isIntersecting);
        const on = [...seen].filter(([, v]) => v).map(([el]) => (el as HTMLElement).dataset.tone as 'blue' | 'ink');
        setTone(on[on.length - 1] ?? 'light');
      }, { rootMargin: `-${line}px 0px -${window.innerHeight - line - 2}px 0px` });
      document.querySelectorAll('[data-tone]').forEach((el) => io!.observe(el));
    };
    watch();
    addEventListener('resize', watch);
    return () => { io?.disconnect(); removeEventListener('resize', watch); };
  }, []);
  const links = [
    { sub: 'story', label: t('كيف نعمل', 'How it works') },
    { sub: 'clips', label: t('المقاطع', 'Clips') },
    { sub: 'calculator', label: t('الحاسبة', 'Calculator') },
    { sub: 'campaigns', label: t('الحملات', 'Campaigns') },
    { sub: 'faq', label: t('الأسئلة', 'Questions') },
  ];
  return (
    <header ref={bar} className={cx('sticky top-(--bar) z-50 -mb-[68px] transition-[background-color,color,box-shadow] duration-200', solid ? 'bg-surface/94 text-ink shadow-card backdrop-blur-md' : tone === 'ink' ? 'on-dark bg-ink/90 text-surface backdrop-blur-md' : 'on-dark bg-blue-600/94 text-surface backdrop-blur-md')}>
      <div className="shell flex h-[68px] items-center gap-4">
        <a href={href('home')} className="flex items-center gap-2.5"><Mark onBlue={!solid} size={32} /><span className="font-display text-[27px] leading-none font-black">{p(BRAND)}</span></a>
        <nav aria-label={t('أقسام الصفحة', 'Page sections')} className="ms-6 hidden gap-1 lg:flex">
          {links.map((x) => <a key={x.sub} href={href('home', x.sub)} className={cx('inline-flex min-h-11 items-center rounded-control px-3 text-[15px] font-medium transition-colors', solid ? 'text-muted hover:text-ink' : 'text-blue-on hover:text-surface')}>{x.label}</a>)}
        </nav>
        <div className="ms-auto flex items-center gap-1.5">
          <SignIn solid={solid} />
          <a href={href('advertiser', 'new')} className={buttonClass(solid ? 'primary' : 'white', 'md')}>{t('ابدأ حملتك', 'Start a campaign')}</a>
          <IconButton icon="menu" label={t('القائمة', 'Menu')} onClick={() => setMenu(true)} className={cx('lg:hidden', !solid && 'hover:bg-surface/12')} />
        </div>
      </div>
      <Dialog open={menu} onClose={() => setMenu(false)} title={p(BRAND)}>
        <nav className="grid text-ink">{links.map((x) => <a key={x.sub} href={href('home', x.sub)} onClick={() => setMenu(false)} className="d-3 border-b border-line-soft py-3.5">{x.label}</a>)}</nav>
        <div className="mt-5 grid grid-cols-2 gap-2"><button type="button" onClick={() => go('advertiser')} className={buttonClass('secondary')}>{t('دخول المعلن', 'Advertiser sign-in')}</button><button type="button" onClick={() => go('clipper')} className={buttonClass('secondary')}>{t('دخول الكليبر', 'Clipper sign-in')}</button></div>
      </Dialog>
    </header>
  );
}

/** The same two doors as the phone menu, one click away on wider screens. */
function SignIn({ solid }: { solid: boolean }) {
  const { t, href } = useApp();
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
  return (
    <div ref={box} className="relative max-sm:hidden">
      <button ref={button} type="button" aria-expanded={open} aria-controls="sign-in" onClick={() => setOpen((v) => !v)} className={buttonClass('ghost', 'md', cx('gap-1!', !solid && 'text-surface! hover:bg-surface/12!'))}>{t('دخول', 'Sign in')}<Icon name="down" size={17} className={cx('transition-transform duration-200', open && 'rotate-180')} /></button>
      <div id="sign-in" hidden={!open} className="absolute end-0 top-full mt-2 min-w-[210px] animate-fade rounded-card bg-surface p-1.5 text-ink shadow-float ring-1 ring-line">
        {([['advertiser', 'megaphone', t('دخول المعلن', 'Advertiser sign-in')], ['clipper', 'scissors', t('دخول الكليبر', 'Clipper sign-in')]] as const).map(([k, icon, label]) => <a key={k} href={href(k)} className="flex min-h-11 items-center gap-2.5 rounded-control px-3 text-[15px] font-semibold hover:bg-line-soft"><Icon name={icon} size={18} className="text-blue-600" />{label}</a>)}
      </div>
    </div>
  );
}
