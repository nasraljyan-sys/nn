import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { ListedHold } from '@/lib/rewards/narrow';
import { httpUrl } from '@/lib/validation/site';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { outside } from '@/components/clips/clip-link';
import { Handle } from '@/components/clips/handle';
import { shortDay } from '@/components/notices/moments';
import { HoldChip } from '@/components/rewards/chips';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { Icon } from '@/components/ui/icon';

/** The columns of the rewards on wide screens. */
export const holdGrid = 'desk:grid-cols-[36px_minmax(0,1.9fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] desk:gap-x-5';

/** One reward: the clip that earned it, the approved views it is for, the amount, and when it becomes available or why it waits. */
export async function HoldRow({ hold, locale }: { hold: ListedHold; locale: Locale }) {
  const t = await getTranslations('adminRewards');
  const tp = await getTranslations('platforms');
  const tl = await getTranslations('clipParts.link');
  const when = hold.released_at ?? (hold.status === 'held' ? hold.release_at : null);
  return (
    <li className={`text-small grid min-w-0 grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-line-soft px-4 py-3 last:border-0 md:px-5 ${holdGrid}`}>
      <span className="[&>span]:w-9 max-desk:row-span-2 max-desk:self-start">
        <ClipThumb label={tp(hold.platform)} platform={hold.platform} seed={hold.url} size="sm" />
      </span>
      {/* On narrow screens the link leaves the names and takes the line under them, where it can be read. */}
      <div className="min-w-0 leading-snug max-desk:contents">
        <div className="min-w-0 max-desk:self-start">
          <p className="font-semibold [overflow-wrap:anywhere]">
            <bdi>{hold.clipper_name}</bdi>{' '}
            <span className="font-normal text-muted max-md:block">
              <span className="max-md:hidden">· </span>
              <Handle handle={hold.handle} />
            </span>
          </p>
          <p className="text-label [overflow-wrap:anywhere] text-muted">
            <bdi dir="ltr" className="num">
              {hold.campaign_code}
            </bdi>{' '}
            <LocalText ar={hold.campaign_title_ar} en={hold.campaign_title_en} locale={locale} />
          </p>
        </div>
        {/* The address itself is what the link says: one line here, in full on hover and where it opens. */}
        {httpUrl.safeParse(hold.url).success ? (
          <a href={hold.url} {...outside} title={hold.url} className="text-micro inline-flex min-h-6 max-w-full items-center gap-1.5 text-blue-700 underline-offset-4 hover:underline max-desk:order-1 max-desk:col-span-2 max-desk:col-start-2 max-desk:-mt-2 max-desk:min-h-11">
            <Icon name="external" className="size-3.5 shrink-0" />
            <bdi dir="ltr" className="truncate">
              {hold.url.replace(/^https?:\/\/(www\.)?/, '')}
            </bdi>
            <span className="sr-only">({tl('newTab')})</span>
          </a>
        ) : (
          <p className="text-micro [overflow-wrap:anywhere] text-muted max-desk:order-1 max-desk:col-span-2 max-desk:col-start-2">
            <bdi dir="ltr">{hold.url}</bdi>
          </p>
        )}
      </div>
      <p className="text-label leading-snug text-muted max-desk:order-2 max-desk:col-span-3 max-desk:-mt-2 max-desk:-mb-1">{hold.views !== null ? t.rich('row.forViews', { shown: () => <span className="num text-small font-semibold text-ink">{formatCount(hold.views!)}</span> }) : t('row.fixed')}</p>
      <p className="max-desk:self-start max-desk:text-end max-md:[&>span]:flex-col max-md:[&>span]:items-end">
        <Amount halalas={hold.amount} simulated={hold.is_simulated} locale={locale} />
      </p>
      <div className="flex min-w-0 flex-col items-start gap-1 max-desk:order-3 max-desk:col-span-3 max-desk:flex-row max-desk:flex-wrap max-desk:items-center max-desk:gap-x-3">
        <HoldChip status={hold.status} blocked={hold.blocked} />
        {when ? (
          <time dateTime={when} title={formatDateTime(when, locale)} className="text-label text-muted">
            {t(hold.released_at !== null ? 'row.releasedOn' : 'row.releaseOn', { date: shortDay(when, locale) })}
          </time>
        ) : null}
      </div>
    </li>
  );
}
