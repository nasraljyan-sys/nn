'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/home/icons';
import { cx } from '@/components/home/kit';

/* What the page of any campaign is made of, a demo one or an open one. */

export function Part({ title, lead, children }: { title: string; lead?: string; children?: ReactNode }) {
  return <section className="min-w-0"><h2 className="font-display text-[clamp(25px,2.5vw,36px)] leading-[1.2] font-bold text-balance">{title}</h2>{lead && <p className="lead mt-2">{lead}</p>}{children && <div className="mt-5">{children}</div>}</section>;
}

export function List({ title, items, no = false }: { title?: string; items: readonly string[]; no?: boolean }) {
  return (
    <div>
      {title && <h3 className="mb-3 text-[16px] font-semibold">{title}</h3>}
      <ul className="grid gap-3">{items.map((item) => <li key={item} className="grid grid-cols-[24px_1fr] gap-3 text-[15px] leading-[1.7] md:text-[16px]"><span aria-hidden="true" className={cx('mt-0.5 grid size-6 place-items-center rounded-chip', no ? 'bg-no-bg text-no-fg' : 'bg-ok-bg text-ok-fg')}><Icon name={no ? 'close' : 'check'} size={15} strokeWidth={2.4} /></span>{item}</li>)}</ul>
    </div>
  );
}

/** What happens to a clip from its link to its reward. The same for every campaign. */
export function ReviewSteps() {
  const t = useTranslations('market');
  return (
    <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
      {(['hand', 'person', 'count', 'pay'] as const).map((one, i) => <li key={one} className="grid content-start gap-2 border-t-2 border-blue-600 pt-4"><h3 className="flex items-baseline gap-2.5 font-display text-[20px] leading-tight font-bold"><span aria-hidden="true" className="fig text-blue-600">{i + 1}</span>{t(`page.${one}.t`)}</h3><p className="text-[15px] leading-[1.75] text-pretty text-muted">{t(`page.${one}.d`)}</p></li>)}
    </ol>
  );
}
