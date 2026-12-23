import { getTranslations } from 'next-intl/server';
import { acceptAudienceAction, refuseAudienceAction } from '@/lib/audience/actions';
import { audienceTone, type Audience } from '@/lib/audience/narrow';
import type { UploadRules } from '@/lib/campaigns/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { proofTypes } from '@/lib/rewards/vocabulary';
import { CommandButton } from '@/components/campaigns/command-button';
import { FileLink } from '@/components/campaigns/file-link';
import { FreeText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';
import { AudienceForm } from './audience-form';

/**
 * A campaign's audience condition on one clip, and what was sent to prove it (BR-4.7). The
 * clipper sends (`side="clipper"`, with the upload rules); the agency opens the file and judges.
 */
export async function AudienceCard({ side, clipId, audience, rules = null, locale }: { side: 'clipper' | 'agency'; clipId: string; audience: Audience | null; rules?: UploadRules | null; locale: Locale }) {
  if (!audience) return null;
  const t = await getTranslations('audience');
  return (
    <section id="audience" className="scroll-mt-24">
      <Card title={t('title')} lead={t(side === 'clipper' ? 'lead' : 'agencyLead')}>
        {audience.rule !== null ? (
          <div className="text-body flex min-w-0 flex-col gap-1">
            <p className="text-small font-semibold">{t('rule')}</p>
            <FreeText text={audience.rule} />
          </div>
        ) : null}
        {audience.proofs.length > 0 ? (
          <ul className="flex min-w-0 flex-col">
            {audience.proofs.map((proof) => (
              <li key={proof.id} className="flex min-w-0 flex-col items-start gap-3 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0">
                <p className="text-label flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
                  <StatusChip tone={audienceTone[proof.status]}>{t(`status.${proof.status}`)}</StatusChip>
                  <time dateTime={proof.submitted_at}>{t('sentOn', { when: formatDateTime(proof.submitted_at, locale) })}</time>
                </p>
                {proof.note !== null ? <FreeText text={proof.note} /> : null}
                {side === 'agency' ? (
                  proof.file ? (
                    <FileLink fileId={proof.file.file_id} title={t('untitled')} mime={proof.file.mime} sizeBytes={proof.file.size_bytes} locale={locale} />
                  ) : (
                    <p className="text-small text-muted">{t('removed')}</p>
                  )
                ) : null}
                {proof.decided_at !== null ? (
                  <div className="flex min-w-0 flex-col gap-1 border-s-2 border-line ps-3">
                    {proof.decision_note !== null ? (
                      <>
                        <p className="text-small font-semibold">{t('answer')}</p>
                        <FreeText text={proof.decision_note} />
                      </>
                    ) : null}
                    <time dateTime={proof.decided_at} className="text-label text-muted">
                      {side === 'agency'
                        ? t.rich('decidedBy', { name: () => <bdi>{proof.decided_by_name ?? '—'}</bdi>, when: formatDateTime(proof.decided_at, locale) })
                        : t('decidedOn', { when: formatDateTime(proof.decided_at, locale) })}
                    </time>
                  </div>
                ) : side === 'agency' ? (
                  <div className="flex flex-wrap items-start gap-2">
                    <CommandButton action={acceptAudienceAction} hidden={{ proof_id: proof.id }} label={t('accept')} pending={t('saving')} variant="secondary" confirm={{ question: t('acceptAsk'), yes: t('accept'), no: t('cancel') }} />
                    <ReasonDialog
                      trigger={t('refuse')}
                      title={t('refuseTitle')}
                      body={t('refuseBody')}
                      reasonLabel={t('reason')}
                      reasonHint={t('reasonHint')}
                      confirm={t('refuse')}
                      pending={t('saving')}
                      cancel={t('cancel')}
                      action={refuseAudienceAction}
                      hidden={{ proof_id: proof.id }}
                    />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : side === 'agency' ? (
          <p className="text-body text-muted">{t('none')}</p>
        ) : null}
        {side === 'clipper' && audience.can_send && rules ? <AudienceForm clipId={clipId} rules={{ ...rules, types: [...proofTypes] }} /> : null}
      </Card>
    </section>
  );
}
