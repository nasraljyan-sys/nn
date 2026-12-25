import { getTranslations } from 'next-intl/server';
import type { BrandMembership } from '@/lib/auth/context';
import type { BrandClip, ClipCounts, ReasonCode } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { ClipFigure } from '@/lib/results/narrow';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Facts } from '@/components/ui/facts';
import { BrandClipRow } from './clip-row';

/** On the client's page of a campaign: how its clips stand, whether its opinion is asked for, and the latest of them. */
export async function CampaignClipsCard({
  campaignId,
  counts,
  asksOpinion,
  clips,
  figures,
  brand,
  codes,
  locale,
}: {
  campaignId: string;
  counts: ClipCounts;
  asksOpinion: boolean;
  /** The latest, already cut to what the card shows. */
  clips: BrandClip[];
  figures: Map<string, ClipFigure>;
  brand: Pick<BrandMembership, 'roles' | 'permissions'>;
  codes: ReasonCode[];
  locale: Locale;
}) {
  const t = await getTranslations('brandClips.campaignCard');
  const ts = await getTranslations('clips.show');
  const shown = asksOpinion ? (['waiting', 'approved', 'rejected', 'awaiting_opinion'] as const) : (['waiting', 'approved', 'rejected'] as const);
  return (
    <Card
      title={t('title')}
      lead={t(asksOpinion ? 'opinionOn' : 'opinionOff')}
      action={
        <Link href={`/brand/clips?campaign=${campaignId}`} className={buttonClass('text', 'text-small -mx-4')}>
          {t('open')}
        </Link>
      }
    >
      <Facts items={shown.map((name) => ({ label: ts(name === 'awaiting_opinion' ? 'awaiting' : name), value: <span className="num">{formatCount(counts[name])}</span> }))} />
      {clips.length > 0 ? (
        <ul aria-label={t('latest')} className="-mb-3.5 flex min-w-0 flex-col border-t border-line-soft">
          {clips.map((clip) => (
            <BrandClipRow key={clip.clip_id} clip={clip} result={figures.get(clip.clip_id)} named={false} brand={brand} codes={codes} locale={locale} />
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
