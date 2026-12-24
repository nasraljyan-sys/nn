import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { parseHash, useApp } from '@/app/state';
import { Icon } from '@/ui/icons';
import { cx } from '@/ui/kit';
import { About } from './About';
import { Audience } from './Audience';
import { Benefits } from './Benefits';
import { Booking } from './Booking';
import { Clients } from './Clients';
import { ClipRow } from './ClipRow';
import { Compare } from './Compare';
import { Dashboards } from './Dashboards';
import { Definition } from './Definition';
import { Faq } from './Faq';
import { Features } from './Features';
import { Footer } from './Footer';
import { Guides } from './Guides';
import { Pricing } from './Pricing';
import { Problem } from './Problem';
import { Process } from './Process';
import { Results } from './Results';
import { Safety } from './Safety';
import { Header } from './Header';
import { Hero, Reel } from './Hero';
import { scrollToId, scrollToY, useReveal, useSmoothScroll } from './motion';

export function Home() {
  const { motion, sub, lang } = useApp();
  const root = useRef<HTMLDivElement>(null);
  useSmoothScroll(motion);
  useReveal(root, motion, [lang]);
  useEffect(() => { if (sub) { const id = setTimeout(() => scrollToId(sub, motion), 60); return () => clearTimeout(id); } }, [sub, motion]);
  // A link to the section already in the address changes nothing for the browser, yet the visitor asked to go there.
  const again = (e: MouseEvent) => {
    const href = (e.target as Element).closest('a')?.getAttribute('href');
    if (!href?.startsWith('#') || href !== location.hash || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const to = parseHash(href).sub;
    if (to) scrollToId(to, motion); else scrollToY(0, motion);
  };
  return (
    <div ref={root} data-motion={motion} onClick={again}>
      <Header />
      <main id="main-content">
        <Hero /><Reel /><Clients /><Booking /><Problem /><Features /><Process /><Safety /><Results /><ClipRow />
        <Dashboards /><About /><Benefits /><Pricing /><Definition /><Audience /><Compare /><Faq /><Guides />
      </main>
      <Footer />
      <ToTop />
    </div>
  );
}

/** Back to the top, with a ring that fills as the page is read. */
function ToTop() {
  const { t, motion } = useApp();
  const [at, setAt] = useState(0);
  useEffect(() => {
    const on = () => setAt(window.scrollY < 900 ? 0 : Math.min(1, window.scrollY / (document.documentElement.scrollHeight - innerHeight)));
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return (
    <button type="button" onClick={() => scrollToY(0, motion)} aria-label={t('إلى أعلى الصفحة', 'Back to the top')} inert={!at} className={cx('fixed end-4 bottom-4 z-40 grid size-12 place-items-center rounded-full bg-blue-100 text-blue-700 shadow-card transition-opacity duration-200 hover:bg-surface md:end-6 md:bottom-6', !at && 'opacity-0')}>
      <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute inset-0 -rotate-90"><circle cx="24" cy="24" r="22.500" fill="none" strokeWidth="2" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - at} className="stroke-blue-600" /></svg>
      <Icon name="arrow" size={18} className="-rotate-90 rtl:rotate-90" />
    </button>
  );
}
