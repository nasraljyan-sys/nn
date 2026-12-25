'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { platforms } from '@/lib/campaigns/vocabulary';
import { Icon } from '@/components/ui/icon';

interface Written {
  title: string;
  objective: string;
  platforms: string[];
  budget: string;
}

const nothing: Written = { title: '', objective: '', platforms: [], budget: '' };

/**
 * A new request being written, and beside it what it says so far and what it still needs
 * before it can be sent. It only reads the fields: what is saved, and whether it may be, is
 * the form's and the server's.
 */
export function RequestDesk({ children }: { /** The form. */ children: ReactNode }) {
  const t = useTranslations('brandCampaigns.new');
  const tp = useTranslations('platforms');
  const tc = useTranslations('common');
  const locale = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const [written, setWritten] = useState(nothing);
  const read = () => {
    const form = box.current?.querySelector('form');
    if (!form) return;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? '').trim();
    setWritten({ title: text('title_ar'), objective: text('objective'), platforms: data.getAll('platforms').map(String), budget: text('requested_budget') });
  };
  const chosen = platforms.filter((platform) => written.platforms.includes(platform));
  const needs = [
    { key: 'title', met: written.title !== '' },
    { key: 'platforms', met: chosen.length > 0 },
    { key: 'objective', met: written.objective !== '' },
    { key: 'budget', met: written.budget !== '' },
    { key: 'content', met: false },
  ] as const;
  const none = <span className="font-normal text-muted">{t('summary.notSet')}</span>;

  return (
    <div className="grid min-w-0 items-start gap-6 desk:grid-cols-[minmax(0,1fr)_336px] desk:gap-10">
      <div ref={box} onInput={read} onChange={read} className="min-w-0">
        {children}
      </div>
      <aside aria-label={t('summary.label')} className="flex min-w-0 flex-col rounded-card bg-surface ring-1 ring-line desk:sticky desk:top-24">
        <div className="flex items-center gap-4 p-4 max-desk:hidden">
          <span aria-hidden="true" className="grid h-[104px] w-[58px] shrink-0 place-items-center rounded-control border border-dashed border-muted/50 text-muted">
            <Icon name="play" className="size-5" />
          </span>
          <p className={`t-h4 min-w-0 [overflow-wrap:anywhere] ${written.title === '' ? 'text-muted' : ''}`}>{written.title === '' ? t('summary.untitled') : <bdi>{written.title}</bdi>}</p>
        </div>
        <dl className="text-small flex flex-col divide-y divide-line-soft border-t border-line-soft px-4 max-desk:hidden">
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-muted">{t('summary.platforms')}</dt>
            <dd className="min-w-0 text-end font-semibold">{chosen.length > 0 ? new Intl.ListFormat(locale, { type: 'unit' }).format(chosen.map((platform) => tp(platform))) : none}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-muted">{t('summary.budget')}</dt>
            <dd className="min-w-0 truncate font-semibold">
              {written.budget === '' ? (
                none
              ) : (
                <>
                  <bdi dir="ltr" className="num">
                    {written.budget}
                  </bdi>{' '}
                  {tc('currency')}
                </>
              )}
            </dd>
          </div>
        </dl>
        <div className="flex flex-col gap-2 border-line-soft p-4 max-desk:hidden desk:border-t">
          <h2 className="text-small font-semibold">{t('summary.needs')}</h2>
          <ul className="text-small flex flex-col gap-1.5">
            {needs.map(({ key, met }) => (
              <li key={key} className={`flex items-center gap-2 ${met ? '' : 'text-muted'}`}>
                <span aria-hidden="true" className={`grid size-4.5 shrink-0 place-items-center rounded-full ${met ? 'bg-ok-bg text-ok-fg' : 'ring-1 ring-muted/40 ring-inset'}`}>
                  {met ? <Icon name="check" className="size-3" /> : null}
                </span>
                {t(`summary.need.${key}`)}
                {met ? <span className="sr-only"> ({t('summary.met')})</span> : null}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-label p-4 text-muted desk:border-t desk:border-line-soft">{t('after')}</p>
      </aside>
    </div>
  );
}
