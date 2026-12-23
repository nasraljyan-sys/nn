import { getTranslations } from 'next-intl/server';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { ClipRewardDetail } from '@/lib/rewards/narrow';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { Card } from '@/components/ui/card';
import { HoldChip } from './chips';

/** What the clip has earned and where each part of it stands. Every figure is the database's; none is added up here. */
export async function RewardCard({ detail: { reward, holds }, locale }: { detail: ClipRewardDetail; locale: Locale }) {
  const t = await getTranslations('rewards');
  const tp = await getTranslations('rewardParts.reward');
  const shown = (['target', 'reserved', 'held', 'released', 'reversed', 'unrecovered', 'uncovered'] as const).filter((name) => !(['reversed', 'unrecovered', 'uncovered'] as const).some((quiet) => quiet === name && reward[quiet] === 0));
  return (
    <Card title={tp('title')} lead={reward.is_simulated ? t('simulatedNote') : undefined}>
      <DefinitionList columns={2} items={shown.map((name) => ({ label: t(`money.${name}`), value: <Amount halalas={reward[name]} simulated={reward.is_simulated && (reward[name] ?? 0) > 0} locale={locale} /> }))} />
      {holds.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-line-soft pt-4">
          <h3 className="text-body font-bold">{tp('holds')}</h3>
          <ul className="flex min-w-0 flex-col gap-3">
            {holds.map((hold) => (
              <li key={hold.hold_id} className="text-small flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
                <Amount halalas={hold.amount} locale={locale} />
                <HoldChip status={hold.status} blocked={hold.blocked} />
                <span className="text-muted">
                  {hold.released_at !== null ? tp('releasedOn', { date: formatDate(hold.released_at, locale) }) : hold.status === 'held' ? tp('releaseOn', { date: formatDate(hold.release_at, locale) }) : null}
                  {hold.views !== null ? ` · ${tp('forViews', { shown: formatCount(hold.views) })}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
