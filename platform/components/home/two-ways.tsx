'use client';

import { useTranslations } from 'next-intl';
import { DOTS, PLAY } from '@/components/ui/logo';
import { A } from '@/components/ui/tile';
import { Icon } from './icons';
import { cx } from './kit';

/** The end of the page: the same two ways in that opened it, side by side and equal. */
export function TwoWays() {
  const t = useTranslations('market');
  const side = 'group relative isolate grid min-h-[316px] content-end gap-3 overflow-hidden rounded-stage p-5 text-surface md:min-h-[400px] md:p-9';
  const arrow = 'mt-3 inline-flex min-h-13 w-fit items-center gap-3 rounded-[13px] bg-surface ps-5 pe-4 text-[16px] font-semibold text-ink transition-[gap] duration-300 group-hover:gap-5';
  const ways = [
    { key: 'clipper', href: '/join/clipper', look: 'bg-ink', shape: 'fill-blue-600', path: PLAY, box: '940 236 130 122', cta: t('register') },
    { key: 'brand', href: '/join/advertiser', look: 'bg-blue-600', shape: 'fill-blue-700', path: DOTS, box: '890 50 246 116', cta: t('launch') },
  ] as const;
  return (
    <section aria-label={t('end.label')} className="later bg-surface pb-14 md:pb-20">
      <div data-reveal="children" className="shell grid gap-3 md:grid-cols-2 md:gap-5">
        {ways.map(({ key, href, look, shape, path, box, cta }) => (
          <A key={key} href={href} className={cx(side, look)}>
            <svg viewBox={box} aria-hidden="true" className="absolute -end-6 -top-6 -z-10 w-[104px] md:w-[clamp(100px,18%,150px)] transition-transform duration-700 ease-out-soft group-hover:-translate-x-3 rtl:group-hover:translate-x-3"><path d={path} className={shape} /></svg>
            <h2 className="font-display text-[clamp(32px,3.9vw,58px)] leading-[1.1] font-extrabold text-balance">{t(`end.${key}.t`)}</h2>
            <p className="max-w-[40ch] text-[16px] leading-[1.75] text-blue-on">{t(`end.${key}.d`)}</p>
            <span className={arrow}>{cta}<Icon name="arrow" size={20} className="text-blue-600" /></span>
          </A>
        ))}
      </div>
    </section>
  );
}
