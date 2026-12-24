import { useState } from 'react';
import ar from '@platform/lib/i18n/messages/ar/site.json';
import en from '@platform/lib/i18n/messages/en/site.json';
import { BRAND, useApp } from '@/app/state';
import { duhaTop } from '@/data/demo';
import { Icon, Mark } from '@/ui/icons';
import { buttonClass, cx, Segmented } from '@/ui/kit';
import { poster } from '@/video/player';

type Group = 'b' | 'c' | 'g';
/** The approved draft answers, read from the platform's own text files. */
export function Faq() {
  const { t, lang } = useApp();
  const [g, setG] = useState<Group>('b');
  const [open, setOpen] = useState<string | null>('b1');
  const items = Object.entries((lang === 'ar' ? ar : en).faq.items as Record<string, { q: string; a: string }>).filter(([k]) => k.startsWith(g));
  return (
    <section id="faq" className="bg-surface py-14 lg:py-24" aria-label={t('الأسئلة الشائعة', 'Common questions')}>
      <div className="shell grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div className="grid content-start justify-items-start gap-5 lg:sticky lg:top-[calc(var(--bar)+110px)] lg:self-start">
          <h2 data-reveal className="d-1">{t('أسئلة قبل البدء', 'Before you start')}</h2>
          <Segmented value={g} onChange={(v) => { setG(v); setOpen(`${v}1`); }} label={t('الفئة', 'Audience')} options={[{ v: 'b', label: t('للمعلنين', 'Advertisers') }, { v: 'c', label: t('للكليبرز', 'Clippers') }, { v: 'g', label: t('عام', 'General') }]} />
        </div>
        <ul key={g} className="animate-fade border-b border-line">
          {items.map(([k, x]) => {
            const on = open === k;
            return (
              <li key={k} className="border-t border-line">
                <h3><button type="button" aria-expanded={on} aria-controls={`faq-${k}`} onClick={() => setOpen(on ? null : k)} className="flex w-full items-center justify-between gap-5 py-5 text-start font-display text-[20px] leading-snug font-extrabold hover:text-blue-700 md:text-[23px]">{x.q}<Icon name="plus" size={22} strokeWidth={2.2} className={cx('text-blue-600 transition-transform duration-300', on && 'rotate-45')} /></button></h3>
                <div id={`faq-${k}`} inert={!on} className={cx('grid transition-[grid-template-rows] duration-350 ease-out-soft', on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}><p className="overflow-hidden"><span className="block max-w-[62ch] pb-6 text-muted">{x.a.replaceAll('Clip Mode', BRAND[lang])}</span></p></div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

export function Closing() {
  const { t, p, href } = useApp();
  const max = duhaTop[0]!.views;
  const row = [...duhaTop].reverse();
  return (
    <>
      <section data-tone="blue" className="on-dark relative overflow-hidden bg-blue-600 text-surface" aria-label={t('ابدأ', 'Start')}>
        <div className="shell relative z-10 grid gap-6 pt-16 lg:pt-24">
          <h2 className="d-hero max-w-[11em] leading-[1.16]!">{t('ادفع على المشاهدة الموثّقة، لا على الوعد', 'Pay for verified views, not for promises')}</h2>
          <div className="flex flex-wrap gap-2.5"><a href={href('advertiser', 'new')} className={buttonClass('white', 'lg')}>{t('ابدأ حملتك', 'Start a campaign')}<Icon name="arrow" size={19} /></a><a href={href('clipper')} className={buttonClass('outlineWhite', 'lg')}>{t('انضم ككليبر', 'Join as a clipper')}</a></div>
        </div>
        <div aria-hidden="true" data-reveal="children" className="shell mt-12 flex h-[210px] items-end gap-1.5 md:h-[300px] md:gap-3 lg:-mt-[170px] lg:h-[430px]">
          {row.map((c, i) => <span key={c.id} className={cx('relative min-w-0 flex-1 overflow-hidden rounded-t-[8px] bg-blue-700 md:rounded-t-card', i < 5 && 'max-md:hidden')} style={{ height: `${(c.views / max) * 100}%` }}><img src={poster(c.media)} alt="" loading="lazy" className="absolute inset-x-0 top-0 min-h-full w-full object-cover object-top" /></span>)}
        </div>
      </section>
      <footer data-tone="ink" className="on-dark bg-ink text-blue-on">
        <div className="shell flex flex-wrap items-center gap-x-8 gap-y-4 py-8 text-small">
          <a href={href('home')} className="flex items-center gap-2.5 text-surface"><Mark size={26} /><span className="font-display text-[21px] leading-none font-black">{p(BRAND)}</span></a>
          <nav aria-label={t('روابط التذييل', 'Footer links')} className="flex flex-wrap gap-x-5">{([['advertiser', t('لوحة المعلن', 'Advertiser')], ['clipper', t('لوحة الكليبر', 'Clipper')], ['campaign', t('مثال حملة', 'Sample campaign')]] as const).map(([k, l]) => <a key={k} href={href(k)} className="inline-flex min-h-11 items-center hover:text-surface">{l}</a>)}</nav>
          <span className="text-micro text-blue-300 md:ms-auto">{t('الشروط والخصوصية ورقم السجل التجاري تُضاف قبل الإطلاق', 'Terms, privacy and the commercial registration number are added before launch')}</span>
        </div>
      </footer>
    </>
  );
}
