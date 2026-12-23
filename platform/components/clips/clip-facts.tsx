import { getTranslations } from 'next-intl/server';
import type { ClipDetail } from '@/lib/clips/types';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { LocalText } from '@/components/campaigns/long-text';
import { Handle } from './handle';

/** What a clip is: where it was published, by which account, for which campaign, and when. */
export async function ClipFacts({
  clip,
  campaign,
  account,
  campaignHref,
  locale,
}: {
  clip: Pick<ClipDetail['clip'], 'platform' | 'submitted_at' | 'resubmitted_at' | 'resubmission_count' | 'terms_version'>;
  campaign: Pick<ClipDetail['campaign'], 'title_ar' | 'title_en'>;
  account: Pick<ClipDetail['account'], 'handle' | 'profile_url'>;
  /** The campaign's page in the reader's own dashboard, when they may open it. */
  campaignHref?: string;
  locale: Locale;
}) {
  const t = await getTranslations('clipParts.facts');
  const tp = await getTranslations('platforms');
  const title = <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />;
  return (
    <DefinitionList
      columns={2}
      items={[
        { label: t('platform'), value: tp(clip.platform) },
        { label: t('account'), value: <Handle handle={account.handle} profileUrl={account.profile_url} /> },
        {
          label: t('campaign'),
          value: campaignHref ? (
            <Link href={campaignHref} className="-my-3 inline-block max-w-full py-3 font-semibold text-blue-700 underline-offset-4 hover:underline">
              {title}
            </Link>
          ) : (
            title
          ),
        },
        { label: t('instructions'), value: t('version', { version: clip.terms_version }) },
        { label: t('submitted'), value: <time dateTime={clip.submitted_at}>{formatDateTime(clip.submitted_at, locale)}</time> },
        ...(clip.resubmitted_at === null
          ? []
          : [
              {
                label: t('resubmitted'),
                value: <time dateTime={clip.resubmitted_at}>{formatDateTime(clip.resubmitted_at, locale)}</time>,
                note: t('times', { count: clip.resubmission_count, shown: formatCount(clip.resubmission_count) }),
              },
            ]),
      ]}
    />
  );
}
