import { getTranslations } from 'next-intl/server';
import { accountTone, clipTone, opinionTone } from '@/lib/clips/tones';
import type { AccountState, ClipStatus, OpinionDecision } from '@/lib/clips/types';
import { StatusChip } from '@/components/ui/status-chip';

/**
 * The state of a clip, of a social account and of the client's opinion: always the same word
 * and the same tone, in all three dashboards.
 */
export async function ClipStatusChip({ status }: { status: ClipStatus }) {
  const t = await getTranslations('clips.status');
  return <StatusChip tone={clipTone[status]}>{t(status)}</StatusChip>;
}

export async function AccountStateChip({ state }: { state: AccountState }) {
  const t = await getTranslations('clips.accountState');
  return <StatusChip tone={accountTone[state]}>{t(state)}</StatusChip>;
}

/** What the client said of the clip; null while it said nothing. */
export async function OpinionChip({ opinion }: { opinion: OpinionDecision | null }) {
  const t = await getTranslations('clips.opinion');
  const key = opinion ?? 'none';
  return <StatusChip tone={opinionTone[key]}>{t(key)}</StatusChip>;
}

/** Beside a clip that came back after a change request. */
export async function ResubmittedChip() {
  const t = await getTranslations('clips');
  return <StatusChip tone="info">{t('resubmitted')}</StatusChip>;
}
