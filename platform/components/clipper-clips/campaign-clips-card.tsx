import { getTranslations } from 'next-intl/server';
import type { ClipCounts, SubmitStanding } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { Card } from '@/components/ui/card';

/** On a campaign's page: how the clipper's clips in it stand, and why it takes no other one now. Sending one is the action of the page's head. */
export async function CampaignClipsCard({ campaignId, counts, standing }: { campaignId: string; counts: ClipCounts; standing: SubmitStanding }) {
  const t = await getTranslations('clipperClips.campaignCard');
  const ts = await getTranslations('clips.show');
  return (
    <Card
      title={t('title')}
      action={
        counts.total > 0 ? (
          <Link href={`/clipper/clips?campaign=${campaignId}`} className="text-small -my-1 inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline">
            {t('mine')}
          </Link>
        ) : undefined
      }
    >
      {counts.total > 0 ? (
        <dl className="grid grid-cols-4 gap-2">
          {(['waiting', 'needs_changes', 'approved', 'rejected'] as const).map((name) => (
            <div key={name} className="flex min-w-0 flex-col-reverse justify-end gap-0.5">
              <dt className="text-micro text-muted">{ts(name)}</dt>
              <dd className={`num t-stat w-fit ${counts[name] === 0 ? 'text-muted' : ''}`}>{formatCount(counts[name])}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-small text-muted">{t('none')}</p>
      )}
      {standing !== 'open' ? <p className="text-small">{t(`notOpen.${standing}`)}</p> : null}
    </Card>
  );
}
