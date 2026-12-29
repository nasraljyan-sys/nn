'use client';

import { startTransition, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Section, TextLink } from './base';
import { Icon } from './icons';
import { Segmented } from './kit';

/** The questions that decide, for each of the two readers. The rest are on their own page. */
const QUESTIONS = { clipper: ['c1', 'c4', 'c2', 'c6'], brand: ['b1', 'b5', 'b3', 'b2'] } as const;

export function Faq() {
  const t = useTranslations('site.faq');
  const tm = useTranslations('market');
  const [who, setWho] = useState<keyof typeof QUESTIONS>('clipper');
  return (
    <Section id="faq">
      {(h) => (
        <div className="shell grid gap-7 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
          <div className="grid content-start justify-items-start gap-5">
            <h2 id={h} data-reveal className="h-sec">{tm('faq.title')}</h2>
            <Segmented value={who} onChange={(next) => startTransition(() => setWho(next))} label={t('groupsLabel')} options={[{ v: 'clipper', label: t('groups.clipper') }, { v: 'brand', label: t('groups.brand') }]} className="max-sm:flex max-sm:w-full max-sm:*:flex-1 [&>button]:min-h-11 [&>button]:px-5" />
            <TextLink href="/faq" className="inline-flex min-h-11 items-center">{tm('faq.all')}</TextLink>
          </div>
          <div key={who} className="animate-fade border-y border-line">
            {QUESTIONS[who].map((key, i) => (
              <details key={key} open={i === 0} className="group border-line not-first:border-t">
                <summary className="flex min-h-15 list-none items-center justify-between gap-4 py-4 transition-colors hover:text-blue-700 [&::-webkit-details-marker]:hidden"><h3 className="font-display text-[19px] leading-[1.35] font-bold md:text-[21px]">{t(`items.${key}.q`)}</h3><Icon name="plus" size={20} strokeWidth={2} className="shrink-0 text-blue-600 transition-transform duration-200 group-open:rotate-45" /></summary>
                <p className="max-w-[66ch] pb-6 text-[15px] leading-[1.85] text-pretty text-muted md:text-[16px]">{t(`items.${key}.a`)}</p>
              </details>
            ))}
          </div>
        </div>
      )}
    </Section>
  );
}
