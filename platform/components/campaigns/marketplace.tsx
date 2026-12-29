'use client';

import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { campaignFields } from '@/content/demo-campaigns';
import type { Platform } from '@/lib/campaigns/types';
import { byShare, findCampaigns, sorts, type CampaignCard as Campaign, type CampaignQuery, type CampaignSort, type MarketField } from '@/lib/site/market';
import { inputClass } from '@/components/ui/field';
import { buttonClass } from '@/components/ui/button';
import { useApp } from '@/components/home/app';
import { Icon } from '@/components/home/icons';
import { cx, Segmented } from '@/components/home/kit';
import { FIELD } from '@/components/home/posted';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { CampaignCard } from './campaign-card';
import { usePlatformName } from './parts';
import { useSaved } from './saved';
import { useFlip } from './use-flip';

/** Always offered. The other platforms are, once a campaign is for them. */
const PLATFORMS: readonly Platform[] = ['tiktok', 'instagram', 'youtube'];

/** The orders a list of campaigns may stand in. What is left is compared by its share once one of them is open: its amount is not said. */
export function SortBy({ campaigns, value, onChange, className = '' }: { campaigns: readonly Campaign[]; value: CampaignSort; onChange: (sort: CampaignSort) => void; className?: string }) {
  const t = useTranslations('market');
  const share = byShare(campaigns);
  return <Segmented value={value} onChange={onChange} label={t('sortBy')} options={sorts.map((v) => ({ v, label: t(`sort.${v === 'remaining' && share ? 'share' : v}`) }))} className={className} />;
}

/** The fields to choose from: the nine that have a demo campaign, and any other that a campaign is about. */
function fieldsOf(campaigns: readonly Campaign[]): MarketField[] {
  const used = new Set(campaigns.flatMap((one) => (one.field ? [one.field] : [])));
  const nine = campaigns.some((one) => one.kind === 'demo') ? campaignFields : campaignFields.filter((field) => used.has(field));
  return [...nine, ...[...used].filter((field) => !(nine as readonly MarketField[]).includes(field))];
}

export interface MarketQuery extends CampaignQuery { savedOnly: boolean }
const NOTHING: MarketQuery = { text: '', field: null, platform: null, sort: 'featured', savedOnly: false };

/** What is being looked for, as the end of the page's address, so that a search can be sent or gone back to. */
function addressOf(query: MarketQuery): string {
  const parts = new URLSearchParams();
  if (query.text.trim()) parts.set('q', query.text.trim());
  if (query.field) parts.set('field', query.field);
  if (query.platform) parts.set('platform', query.platform);
  if (query.sort !== 'featured') parts.set('sort', query.sort);
  if (query.savedOnly) parts.set('saved', '1');
  const text = parts.toString();
  return text ? `?${text}` : '';
}

/** All the campaigns: looked through by name, by field and by platform, put in order, and the saved ones apart. */
export function Marketplace({ campaigns, start }: { campaigns: readonly Campaign[]; start: Partial<MarketQuery> }) {
  const t = useTranslations('market');
  const { t: th } = useApp();
  const { saved } = useSaved();
  const [query, setQuery] = useState<MarketQuery>({ ...NOTHING, ...start });
  const text = useDeferredValue(query.text);
  const shown = useMemo(() => {
    const found = findCampaigns(campaigns, { ...query, text });
    return query.savedOnly ? found.filter((one) => saved.has(one.id)) : found;
  }, [campaigns, query, text, saved]);
  const { list, before } = useFlip(shown.map((one) => one.id).join());
  const change = (part: Partial<MarketQuery>) => { before(); setQuery((last) => ({ ...last, ...part })); };
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    history.replaceState(history.state, '', `${location.pathname}${addressOf(query)}`);
  }, [query]);
  const narrowed = Boolean(query.text.trim() || query.field || query.platform || query.savedOnly);
  const fields = useMemo(() => fieldsOf(campaigns), [campaigns]);
  const platforms = useMemo(() => [...new Set([...PLATFORMS, ...campaigns.flatMap((one) => one.platforms)])], [campaigns]);
  const nameOfPlatform = usePlatformName();
  const chip = (on: boolean) => cx('inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control px-3.5 text-small font-semibold whitespace-nowrap transition-colors', on ? 'bg-ink text-surface' : 'bg-line-soft text-ink hover:bg-blue-100 hover:text-blue-700');

  return (
    <div className="grid grid-cols-1 gap-6 md:gap-8">
      <div className="grid grid-cols-1 gap-3 rounded-stage p-3 ring-1 ring-line md:p-4">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="relative block">
            <span className="sr-only">{t(byShare(campaigns) ? 'searchAny' : 'search')}</span>
            <Icon name="search" size={20} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search" value={query.text} placeholder={t(byShare(campaigns) ? 'searchAny' : 'searchHint')} autoComplete="off" enterKeyHint="search"
              onChange={(event) => { const { value } = event.target; setQuery((last) => ({ ...last, text: value })); }}
              className={cx(inputClass, 'ps-11! [&::-webkit-search-cancel-button]:hidden')}
            />
          </label>
          <Segmented
            value={query.platform ?? 'all'} onChange={(platform) => change({ platform: platform === 'all' ? null : platform })} label={t('platform')} className="max-lg:flex max-lg:*:flex-1 max-sm:*:px-2"
            options={[{ v: 'all' as const, label: t('all') }, ...platforms.map((v) => ({ v, label: <><PlatformIcon platform={v} size={15} /><span className={platforms.length > PLATFORMS.length ? 'sr-only' : 'max-[420px]:sr-only'}>{nameOfPlatform(v)}</span></> }))]}
          />
          <SortBy campaigns={campaigns} value={query.sort} onChange={(sort) => change({ sort })} className="max-lg:flex max-lg:*:flex-1 max-sm:*:px-2" />
        </div>
        <div className="flex items-center gap-2">
          <div role="group" aria-label={t('field')} className="no-scrollbar -ms-3 flex min-w-0 flex-1 gap-2 overflow-x-auto ps-3 md:-ms-4 md:ps-4">
            <button type="button" aria-pressed={!query.field} onClick={() => change({ field: null })} className={chip(!query.field)}>{t('allFields')}</button>
            {fields.map((field) => <button key={field} type="button" aria-pressed={query.field === field} onClick={() => change({ field: query.field === field ? null : field })} className={chip(query.field === field)}>{th(FIELD[field])}</button>)}
          </div>
          <button type="button" aria-pressed={query.savedOnly} onClick={() => change({ savedOnly: !query.savedOnly })} className={cx(chip(query.savedOnly), 'gap-1.5')}>
            <Icon name="bookmark" size={18} strokeWidth={2} className={query.savedOnly ? 'fill-current' : ''} /><span className="max-sm:sr-only">{t('savedOnly')}</span><span className="fig">{saved.size}</span>
          </button>
        </div>
      </div>

      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-[15px] text-muted">{t('found', { count: shown.length })}</p>
        {narrowed && <button type="button" onClick={() => change({ ...NOTHING, sort: query.sort })} className={buttonClass('text')}>{t('clear')}</button>}
      </div>

      {shown.length > 0 ? (
        <ul ref={list} className="-mt-3 grid gap-4 sm:grid-cols-2 md:-mt-5 lg:grid-cols-3 lg:gap-5">
          {shown.map((one, i) => <li key={one.id} className="min-w-0"><CampaignCard campaign={one} eager={i < 3} sizes="(width < 36rem) 92vw, (width < 64rem) 46vw, 420px" /></li>)}
        </ul>
      ) : (
        <div className="grid justify-items-center gap-3 rounded-stage bg-line-soft px-5 py-16 text-center">
          <Icon name={query.savedOnly && saved.size === 0 ? 'bookmark' : 'search'} size={28} className="text-blue-600" />
          <p className="h-item">{t(query.savedOnly && saved.size === 0 ? 'noneSaved' : 'noneFound')}</p>
          <p className="max-w-[44ch] text-[15px] text-muted">{t(query.savedOnly && saved.size === 0 ? 'noneSavedHow' : 'noneFoundHow')}</p>
          <button type="button" onClick={() => startTransition(() => change({ ...NOTHING }))} className={buttonClass('primary', 'mt-2')}>{t('showAll')}</button>
        </div>
      )}
    </div>
  );
}
