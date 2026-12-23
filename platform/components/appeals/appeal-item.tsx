import { getTranslations } from 'next-intl/server';
import { payOwedAction } from '@/lib/finance/actions';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { decideAppealAction } from '@/lib/results/actions';
import type { QueuedAppeal } from '@/lib/results/narrow';
import { appealOutcomes, appealTone } from '@/lib/results/vocabulary';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { ReauthNote } from '@/components/finance/reauth-note';
import { ListedClipRow } from '@/components/rewards/listed-clip-row';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';

/** One appeal for the agency: what the clipper wrote, beside the decision it is against, and the two answers. */
export async function AppealItem({ appeal, canOpenClip, locale }: { appeal: QueuedAppeal; canOpenClip: boolean; locale: Locale }) {
  const t = await getTranslations('appeals');
  const ta = await getTranslations('appeals.admin');
  const by = (name: string | null, at: string) =>
    name === null ? ta('originalSystem', { when: formatDateTime(at, locale) }) : ta.rich('originalBy', { name: () => <bdi>{name}</bdi>, when: formatDateTime(at, locale) });
  const texts = { overturned: 'accept', upheld: 'keep' } as const;
  return (
    <li>
      <Card>
        <ul>
          <ListedClipRow
            clip={appeal}
            locale={locale}
            chips={
              <>
                <StatusChip tone={appealTone[appeal.status]}>{t(`status.${appeal.status}`)}</StatusChip>
                <ClipStatusChip status={appeal.clip_status} />
              </>
            }
            actions={
              canOpenClip ? (
                <Link href={`/admin/review/${appeal.clip_id}`} className={buttonClass('secondary')}>
                  {ta('open')}
                  <span className="sr-only"> {appeal.clipper_name}</span>
                </Link>
              ) : undefined
            }
          />
        </ul>
        <h2 className="text-body font-bold">{ta(`against.${appeal.against}`)}</h2>
        <div className="grid min-w-0 gap-6 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <h3 className="text-label font-semibold text-muted">{ta('says')}</h3>
            <FreeText text={appeal.body} />
            <time dateTime={appeal.created_at} className="text-label text-muted">
              {formatDateTime(appeal.created_at, locale)}
            </time>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <h3 className="text-label font-semibold text-muted">{ta('original')}</h3>
            {appeal.reason_label_ar !== null ? (
              <p className="text-body font-semibold">
                <LocalText ar={appeal.reason_label_ar} en={appeal.reason_label_en} locale={locale} />
              </p>
            ) : null}
            {appeal.decision_note_original !== null && appeal.decided_by_original !== null ? <FreeText text={appeal.decision_note_original} /> : null}
            {appeal.decided_at_original !== null ? <p className="text-label text-muted">{by(appeal.decided_by_original, appeal.decided_at_original)}</p> : null}
          </div>
        </div>
        {appeal.decision_note !== null && appeal.decided_at !== null ? (
          <div className="flex min-w-0 flex-col gap-2 border-t border-line-soft pt-4">
            <h3 className="text-label font-semibold text-muted">{ta('answer')}</h3>
            <FreeText text={appeal.decision_note} />
            <p className="text-label text-muted">{by(appeal.decided_by_name, appeal.decided_at)}</p>
            {appeal.owed > 0 ? (
              <Alert tone={appeal.owed_paid > 0 ? 'ok' : 'wait'}>
                {ta(appeal.owed_paid > 0 ? 'owedPaid' : 'owed')} <Amount halalas={appeal.owed_paid > 0 ? appeal.owed_paid : appeal.owed} simulated={appeal.is_simulated} locale={locale} />
              </Alert>
            ) : null}
            {appeal.owed_due > 0 ? (
              <>
                <ReauthNote next="/admin/appeals?show=decided" />
                <CommandButton
                  action={payOwedAction}
                  hidden={{ appeal_id: appeal.appeal_id }}
                  label={ta('payOwed')}
                  pending={ta('sending')}
                  confirm={{ question: ta('payOwedQuestion'), yes: ta('payOwed'), no: ta('cancel') }}
                />
              </>
            ) : null}
          </div>
        ) : null}
        {appeal.status === 'open' ? (
          appeal.can_decide ? (
            <div className="flex flex-col gap-3 border-t border-line-soft pt-4">
              {appeal.campaign_settled ? <p className="text-small text-muted">{ta('settled')}</p> : null}
              <div className="flex flex-wrap gap-2">
                {appealOutcomes.map((outcome) => (
                  <ReasonDialog
                    key={outcome}
                    trigger={ta(texts[outcome])}
                    triggerVariant={outcome === 'overturned' ? 'primary' : 'secondary'}
                    title={ta(`${texts[outcome]}Title`)}
                    body={<p>{ta(`${texts[outcome]}Body`)}</p>}
                    reasonLabel={ta('reason')}
                    reasonHint={ta('reasonHint')}
                    confirm={ta(texts[outcome])}
                    pending={ta('sending')}
                    cancel={ta('cancel')}
                    action={decideAppealAction}
                    hidden={{ appeal_id: appeal.appeal_id, outcome }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <p className="text-small border-t border-line-soft pt-4 text-muted">{ta(appeal.own_decision ? 'own' : 'readOnly')}</p>
          )
        ) : null}
      </Card>
    </li>
  );
}
