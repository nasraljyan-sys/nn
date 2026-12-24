import { useEffect, useState } from 'react';
import { BRAND, useApp } from '@/app/state';
import { Mark } from '@/ui/icons';
import { buttonClass, cx, Dialog, IconButton } from '@/ui/kit';

export function Header() {
  const { t, p, href, go } = useApp();
  const [tone, setTone] = useState<'blue' | 'ink' | 'light'>('blue');
  const [menu, setMenu] = useState(false);
  const solid = tone === 'light';
  // The header takes the colour of the section passing under it.
  useEffect(() => {
    const seen = new Map<Element, boolean>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) seen.set(e.target, e.isIntersecting);
      const on = [...seen].filter(([, v]) => v).map(([el]) => (el as HTMLElement).dataset.tone as 'blue' | 'ink');
      setTone(on[on.length - 1] ?? 'light');
    }, { rootMargin: '-90px 0px -85% 0px' });
    document.querySelectorAll('[data-tone]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  const links = [
    { sub: 'story', label: t('كيف نعمل', 'How it works') },
    { sub: 'clips', label: t('المقاطع', 'Clips') },
    { sub: 'calculator', label: t('الحاسبة', 'Calculator') },
    { sub: 'campaigns', label: t('الحملات', 'Campaigns') },
    { sub: 'faq', label: t('الأسئلة', 'Questions') },
  ];
  return (
    <header className={cx('sticky top-(--bar) z-50 -mb-[68px] transition-[background-color,color,box-shadow] duration-200', solid ? 'bg-surface/94 text-ink shadow-card backdrop-blur-md' : tone === 'ink' ? 'on-dark bg-ink/90 text-surface backdrop-blur-md' : 'on-dark text-surface')}>
      <div className="shell flex h-[68px] items-center gap-4">
        <a href={href('home')} className="flex items-center gap-2.5"><Mark onBlue={!solid} size={32} /><span className="font-display text-[27px] leading-none font-black">{p(BRAND)}</span></a>
        <nav aria-label={t('أقسام الصفحة', 'Page sections')} className="ms-6 hidden gap-1 lg:flex">
          {links.map((x) => <a key={x.sub} href={href('home', x.sub)} className={cx('inline-flex min-h-11 items-center rounded-control px-3 text-[15px] font-medium transition-colors', solid ? 'text-muted hover:text-ink' : 'text-blue-on hover:text-surface')}>{x.label}</a>)}
        </nav>
        <div className="ms-auto flex items-center gap-1.5">
          <a href={href('advertiser')} className={buttonClass('ghost', 'md', cx('max-sm:hidden', !solid && 'text-surface! hover:bg-surface/12!'))}>{t('دخول', 'Sign in')}</a>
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
