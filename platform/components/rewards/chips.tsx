import { getTranslations } from 'next-intl/server';
import type { Flag, Hold, Reading } from '@/lib/rewards/narrow';
import { flagTone, holdTone, readingTone, severityTone } from '@/lib/rewards/tones';
import { StatusChip } from '@/components/ui/status-chip';

/** The states of a reading, a flag and a hold: always the same word and the same tone. */
export async function ReadingChip({ status, counted }: Pick<Reading, 'status' | 'counted'>) {
  const t = await getTranslations('rewards.reading');
  const late = status === 'approved' && counted === false;
  return <StatusChip tone={late ? 'mute' : readingTone[status]}>{t(late ? 'uncounted' : status)}</StatusChip>;
}

export async function FlagChip({ status }: Pick<Flag, 'status'>) {
  const t = await getTranslations('rewards.flag');
  return <StatusChip tone={flagTone[status]}>{t(status)}</StatusChip>;
}

export async function SeverityChip({ severity }: Pick<Flag, 'severity'>) {
  const t = await getTranslations('rewards.severity');
  return <StatusChip tone={severityTone[severity]}>{t(severity)}</StatusChip>;
}

/** With `blocked`, why it still waits. */
export async function HoldChip({ status, blocked }: Pick<Hold, 'status' | 'blocked'>) {
  const t = await getTranslations('rewards');
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <StatusChip tone={holdTone[status]}>{t(`hold.${status}`)}</StatusChip>
      {blocked ? <StatusChip tone="wait">{t(`blocked.${blocked}`)}</StatusChip> : null}
    </span>
  );
}
