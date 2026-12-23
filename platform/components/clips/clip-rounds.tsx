import { getTranslations } from 'next-intl/server';
import type { Round } from '@/lib/clips/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { StatusChip } from '@/components/ui/status-chip';

async function RoundItem({ round, audience, locale }: { round: Round; audience: 'agency' | 'clipper'; locale: Locale }) {
  const t = await getTranslations('clips');
  const ts = await getTranslations('campaigns.side');
  const system = round.by_system || round.side === 'system';
  const sentence = () => {
    if (system) return t('decided.expired');
    // The client gives an opinion, never a decision (BR-3.7), and is quoted as such.
    if (round.side === 'brand' && round.decision !== 'request_changes') return t(`opinion.${round.decision}`);
    return t(`decided.${round.decision}`);
  };
  // The task that closes a clip writes the reason's own label as its note: it would be said twice.
  const note = system ? null : round.note?.trim() || null;
  return (
    <li className="flex min-w-0 flex-col gap-2 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0">
      <p className="text-body font-semibold">{sentence()}</p>
      {!system && round.reason_label_ar !== null ? (
        <p className="text-small [overflow-wrap:anywhere]">
          <LocalText ar={round.reason_label_ar} en={round.reason_label_en} locale={locale} />
        </p>
      ) : null}
      {note !== null ? (
        <blockquote className="text-small border-s-2 border-line ps-3 text-muted">
          <FreeText text={note} />
        </blockquote>
      ) : null}
      <p className="text-label flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
        {audience === 'agency' && round.by_name !== null ? (
          <span className="[overflow-wrap:anywhere]">
            <bdi>{round.by_name}</bdi>
          </span>
        ) : null}
        <StatusChip tone="mute">{ts(system ? 'system' : round.side)}</StatusChip>
        <time dateTime={round.at}>{formatDateTime(round.at, locale)}</time>
      </p>
    </li>
  );
}

/**
 * What was decided on a clip, oldest first, as the database answers it: the word, the reason,
 * what was written and when. Only the agency reads who; the clipper's rows carry no name, and
 * none is shown to them even if one did.
 */
export async function ClipRounds({ rounds, audience, locale, empty }: { rounds: Round[]; audience: 'agency' | 'clipper'; locale: Locale; empty: string }) {
  if (rounds.length === 0) return <p className="text-body text-muted">{empty}</p>;
  return (
    <ol className="flex min-w-0 flex-col">
      {rounds.map((round, index) => (
        <RoundItem key={`${round.at}:${index}`} round={round} audience={audience} locale={locale} />
      ))}
    </ol>
  );
}
