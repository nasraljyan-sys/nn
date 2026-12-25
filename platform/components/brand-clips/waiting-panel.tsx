import { getTranslations } from 'next-intl/server';
import type { CampaignListItem } from '@/lib/campaigns/types';
import type { BrandClip } from '@/lib/clips/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { CampaignCover } from '@/components/brand-campaigns/campaign-cover';
import { LocalText } from '@/components/campaigns/long-text';
import { Handle } from '@/components/clips/handle';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { ClipThumb } from '@/components/ui/clip-thumb';

const SHOWN = 3;

/** What waits for this person, in one place: the clips their opinion is asked on, and the requests they have not sent. */
export async function WaitingPanel({ awaiting, clips, drafts, locale }: { /** How many wait in all. */ awaiting: number; clips: BrandClip[]; drafts: CampaignListItem[]; locale: Locale }) {
  const t = await getTranslations('results.brandHome');
  const tp = await getTranslations('platforms');
  const row = 'flex min-w-0 items-center gap-3 border-t border-line-soft py-2.5 first:border-t-0';
  return (
    <section aria-labelledby="waiting" className={`${surfaceClass} flex flex-col`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-4 pt-4 pb-1 md:px-5">
        <h2 id="waiting" className="t-h4">
          {t('awaiting')}
        </h2>
        {awaiting > 0 ? <p className="text-small text-muted">{t('awaitingCount', { count: awaiting, shown: formatCount(awaiting) })}</p> : null}
      </div>
      <ul className="flex min-w-0 flex-col px-4 md:px-5">
        {clips.slice(0, SHOWN).map((clip) => (
          <li key={clip.clip_id} className={row}>
            <ClipThumb size="sm" label={tp(clip.platform)} platform={clip.platform} seed={clip.url} />
            <div className="min-w-0 flex-1">
              <p className="text-small truncate font-semibold">
                <Handle handle={clip.handle} />
              </p>
              <p className="text-micro truncate text-muted">
                <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
              </p>
              <p className="text-micro text-muted">{t('submittedOn', { date: formatDate(clip.submitted_at, locale) })}</p>
            </div>
          </li>
        ))}
        {drafts.map((draft) => (
          <li key={draft.id} className={row}>
            <CampaignCover id={draft.id} draft />
            <div className="min-w-0 flex-1">
              <p className="text-small font-semibold">
                <LocalText ar={draft.title_ar} en={draft.title_en} locale={locale} />
              </p>
              <p className="text-micro text-muted">{t('draft')}</p>
            </div>
            <Link href={`/brand/campaigns/${draft.id}`} className={buttonClass('secondary')}>
              {t('finish')}
            </Link>
          </li>
        ))}
      </ul>
      {awaiting > 0 ? (
        <div className="mt-auto flex flex-col gap-2 border-t border-line-soft px-4 py-3 md:px-5">
          <Link href="/brand/clips?show=awaiting" className={buttonClass('secondary', 'w-full')}>
            {t('awaitingAction')}
          </Link>
          <p className="text-micro text-muted">{t('awaitingNote')}</p>
        </div>
      ) : null}
    </section>
  );
}
