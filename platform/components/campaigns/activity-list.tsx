import { getTranslations } from 'next-intl/server';
import { activityHas, activityKeyOf, oneOf } from '@/lib/campaigns/narrow';
import type { TimelineEntry } from '@/lib/campaigns/types';
import { completionReasons } from '@/lib/campaigns/vocabulary';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';
import { Amount } from './amount';
import { FreeText } from './long-text';
import { CampaignStatusChip } from './status-chips';

async function Entry({ entry, locale }: { entry: TimelineEntry; locale: Locale }) {
  const t = await getTranslations('campaigns');
  const tp = await getTranslations('campaignParts.activity');
  // Why a campaign was completed is one of three words, not something a person wrote.
  const completed = entry.kind === 'state' && entry.to_status === 'completed';
  const completion = completed ? oneOf(completionReasons, entry.reason) : null;
  const quoted = completed ? null : entry.reason?.trim() || null;
  return (
    <li className="flex min-w-0 flex-col gap-1.5 border-b border-line-soft py-3 first:pt-0 last:border-0 last:pb-0">
      <p className="text-small font-semibold [overflow-wrap:anywhere]">
        {t.rich(`activity.${activityKeyOf(entry)}`, {
          has: activityHas(entry),
          subject: entry.subject ?? '',
          kind: entry.content_kind === null ? '' : t(`kind.${entry.content_kind}`),
          version: entry.terms_version ?? 0,
          name: (chunks) => <bdi>{chunks}</bdi>,
        })}
      </p>
      {entry.kind === 'state' && entry.to_status !== null ? (
        <p className="flex flex-wrap items-center gap-1.5">
          {entry.from_status !== null ? (
            <>
              <CampaignStatusChip status={entry.from_status} />
              <Icon name="arrow" flip className="size-4 text-muted" />
              <span className="sr-only">{tp('to')}</span>
            </>
          ) : null}
          <CampaignStatusChip status={entry.to_status} />
        </p>
      ) : null}
      {completion !== null ? <p className="text-small text-muted">{t(`completion.${completion}`)}</p> : null}
      {quoted !== null ? (
        <blockquote className="text-small border-s-2 border-line ps-3 text-muted">
          <FreeText text={quoted} />
        </blockquote>
      ) : null}
      {entry.amount !== null ? (
        <p className="text-small">
          <Amount halalas={entry.amount} locale={locale} simulated={entry.simulated === true} />
        </p>
      ) : null}
      <p className="text-micro flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
        {entry.actor_name !== null ? <bdi className="[overflow-wrap:anywhere]">{entry.actor_name}</bdi> : null}
        <StatusChip tone="mute">{t(`side.${entry.actor_side ?? 'system'}`)}</StatusChip>
        <time dateTime={entry.at}>{formatDateTime(entry.at, locale)}</time>
      </p>
    </li>
  );
}

/**
 * What happened to a campaign and who did it, in the order given (the loader answers newest
 * first; the page puts a `Pager` with `param="activity"` under it).
 */
export async function ActivityList({ entries, locale }: { entries: TimelineEntry[]; locale: Locale }) {
  if (entries.length === 0) {
    const t = await getTranslations('campaignParts.activity');
    return <p className="text-body text-muted">{t('empty')}</p>;
  }
  return (
    <ol className="flex min-w-0 flex-col">
      {entries.map((entry, index) => (
        // Two steps may share a moment, so the place in the list is part of the key.
        <Entry key={`${entry.at}:${index}`} entry={entry} locale={locale} />
      ))}
    </ol>
  );
}
