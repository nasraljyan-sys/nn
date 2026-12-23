import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { withdrawAppealAction } from '@/lib/results/actions';
import type { ClipResults } from '@/lib/results/narrow';
import { appealTone } from '@/lib/results/vocabulary';
import { CommandButton } from '@/components/campaigns/command-button';
import { FreeText } from '@/components/campaigns/long-text';
import { TimeLeft } from '@/components/clips/time-left';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';
import { AppealForm } from './appeal-form';

/** The clipper's appeals on one clip and, while the time lasts, a new one. Nothing when there is neither. */
export async function MyAppeal({ clipId, results, locale }: { clipId: string; results: ClipResults; locale: Locale }) {
  const t = await getTranslations('appeals');
  const tp = await getTranslations('campaignParts');
  const { appeals, can_appeal: canAppeal, appeal_until: until } = results;
  if (appeals.length === 0 && until === null) return null;
  return (
    <section id="appeal" className="scroll-mt-24">
      <Card title={t('mine.title')} lead={canAppeal ? t('mine.lead') : undefined}>
        {appeals.length > 0 ? (
          <ul className="flex min-w-0 flex-col">
            {appeals.map((appeal) => (
              <li key={appeal.appeal_id} className="flex min-w-0 flex-col items-start gap-3 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0">
                <p className="text-label flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
                  <StatusChip tone={appealTone[appeal.status]}>{t(`status.${appeal.status}`)}</StatusChip>
                  <time dateTime={appeal.created_at}>{t('mine.sentOn', { when: formatDateTime(appeal.created_at, locale) })}</time>
                </p>
                <FreeText text={appeal.body} />
                {appeal.decision_note !== null && appeal.decided_at !== null ? (
                  <div className="flex min-w-0 flex-col gap-1 border-s-2 border-line ps-3">
                    <p className="text-small font-semibold">{t('mine.answer')}</p>
                    <FreeText text={appeal.decision_note} />
                    <time dateTime={appeal.decided_at} className="text-label text-muted">
                      {t('mine.decidedOn', { when: formatDateTime(appeal.decided_at, locale) })}
                    </time>
                  </div>
                ) : null}
                {appeal.status === 'open' ? (
                  <CommandButton
                    action={withdrawAppealAction}
                    hidden={{ appeal_id: appeal.appeal_id }}
                    label={t('mine.withdraw')}
                    pending={t('mine.withdrawing')}
                    variant="secondary"
                    confirm={{ question: t('mine.withdrawAsk'), yes: t('mine.withdraw'), no: tp('goBack') }}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {canAppeal && until !== null ? (
          <>
            <p className="text-small font-semibold">
              {t('mine.until')}: <TimeLeft until={until} locale={locale} />
            </p>
            <AppealForm clipId={clipId} />
          </>
        ) : appeals.length === 0 ? (
          <p className="text-body text-muted">{t('mine.over')}</p>
        ) : null}
      </Card>
    </section>
  );
}
