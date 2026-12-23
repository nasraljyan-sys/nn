import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { Flag } from '@/lib/rewards/narrow';
import { FreeText } from '@/components/campaigns/long-text';
import { FlagChip, SeverityChip } from './chips';

/** A flag as it was raised and, once decided, how. */
export async function FlagFacts({ flag, locale }: { flag: Flag; locale: Locale }) {
  const t = await getTranslations('rewards');
  const tp = await getTranslations('rewardParts.flag');
  const { details } = flag;
  const system = flag.raised_by_name === null;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-body font-bold">{t(`signal.${flag.signal}`)}</h3>
        <FlagChip status={flag.status} />
        <SeverityChip severity={flag.severity} />
      </div>
      <p className="text-small text-muted">
        {tp.rich(system ? 'raisedBySystem' : 'raisedBy', { name: () => <bdi>{flag.raised_by_name}</bdi>, when: formatDateTime(flag.created_at, locale) })}
      </p>
      {details?.previous_views != null && details.views != null ? (
        <p className="text-small">{tp('change', { from: formatCount(details.previous_views), to: formatCount(details.views) })}</p>
      ) : null}
      {details?.note ? <div className="text-small"><FreeText text={details.note} /></div> : null}
      {flag.resolved_at !== null ? (
        <div className="text-small flex flex-col gap-1 rounded-control bg-line-soft p-3">
          <p className="font-semibold">{tp.rich('resolvedBy', { name: () => <bdi>{flag.resolved_by_name ?? '—'}</bdi>, when: formatDateTime(flag.resolved_at, locale) })}</p>
          {flag.resolution_note ? <FreeText text={flag.resolution_note} /> : null}
        </div>
      ) : null}
    </div>
  );
}
