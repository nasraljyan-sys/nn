import { useEffect, useRef } from 'react';
import { useApp } from '@/app/state';
import { Header } from './Header';
import { Hero } from './Hero';
import { Story } from './Story';
import { Showcase } from './Showcase';
import { BeforeAfter } from './BeforeAfter';
import { Calculator } from './Calculator';
import { Campaigns } from './Campaigns';
import { Evidence } from './Evidence';
import { Closing, Faq } from './Closing';
import { scrollToId, useReveal, useSmoothScroll } from './motion';

export function Home() {
  const { motion, sub, lang } = useApp();
  const root = useRef<HTMLDivElement>(null);
  useSmoothScroll(motion);
  useReveal(root, motion, [lang]);
  useEffect(() => { if (sub) { const id = setTimeout(() => scrollToId(sub, motion), 60); return () => clearTimeout(id); } }, [sub, motion]);
  return (
    <div ref={root}>
      <Header />
      <main id="main-content"><Hero /><Story /><Showcase /><BeforeAfter /><Calculator /><Campaigns /><Evidence /><Faq /></main>
      <Closing />
    </div>
  );
}
