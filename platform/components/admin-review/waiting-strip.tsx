import { getTranslations } from 'next-intl/server';
import type { QueueItem } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { LocalText } from '@/components/campaigns/long-text';
import { Waited } from '@/components/admin-ops/waited';
import { ClipThumb } from '@/components/ui/clip-thumb';

/**
 * What else waits for a decision, beside the clip on the screen: a column from the desktop
 * width, a strip of tiles below it. Moving from one to the next needs no way back to the list.
 */
export async function WaitingStrip({ clips, currentId, nextId, more, locale }: { clips: QueueItem[]; currentId: string; /** The one the letter N opens. */ nextId: string | null; /** There are more than are shown. */ more: boolean; locale: Locale }) {
  const t = await getTranslations('adminReview.strip');
  const tp = await getTranslations('platforms');
  return (
    <nav aria-labelledby="waiting-strip" className="flex min-w-0 flex-col max-lg:-mx-4 md:max-lg:-mx-6 lg:border-line lg:max-desk:col-span-2 lg:max-desk:border-b desk:row-span-2 desk:border-e">
      <div className="flex items-baseline justify-between gap-3 px-4 md:max-lg:px-6 lg:border-b lg:border-line-soft lg:py-3">
        <h2 id="waiting-strip" className="text-small font-bold">
          {more ? t('more', { shown: formatCount(clips.length) }) : t('title', { count: clips.length, shown: formatCount(clips.length) })}
        </h2>
        {/* The head of the page leads back to the list; here only when it holds more than these. */}
        {more ? (
          <Link href="/admin/review" className="text-label inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline lg:min-h-6">
            {t('all')}
          </Link>
        ) : null}
      </div>
      {/* relative: the hidden labels are placed from this row, so that they scroll with it instead of widening the page. */}
      <ol className="no-scrollbar relative flex gap-1 overflow-x-auto px-2.5 pb-1 md:max-lg:px-4.5 lg:p-1.5 desk:max-h-[70dvh] desk:flex-col desk:gap-0.5 desk:overflow-x-hidden desk:overflow-y-auto">
        {clips.map((clip) => {
          const current = clip.clip_id === currentId;
          return (
            <li key={clip.clip_id} className={`shrink-0 ${current ? '[scroll-initial-target:nearest]' : ''}`}>
              <Link
                href={`/admin/review/${clip.clip_id}`}
                aria-current={current ? 'page' : undefined}
                aria-keyshortcuts={clip.clip_id === nextId ? 'N' : undefined}
                className="flex min-w-0 gap-3 rounded-control p-1.5 transition-colors duration-100 hover:bg-line-soft aria-[current=page]:bg-blue-100 max-desk:aria-[current=page]:ring-2 max-desk:aria-[current=page]:ring-blue-600 max-desk:aria-[current=page]:ring-inset"
              >
                <ClipThumb size="sm" label={tp(clip.platform)} platform={clip.platform} seed={clip.url} />
                <span className="flex min-w-0 flex-1 flex-col max-desk:sr-only">
                  <span className="text-small truncate font-semibold">
                    <bdi dir="ltr">@{clip.handle}</bdi>
                  </span>
                  <span className="text-micro truncate text-muted">
                    <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
                  </span>
                  <span className="text-micro">
                    <Waited since={clip.waiting_since} locale={locale} />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
