import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { payOwedAction } from '@/lib/finance/actions';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { decideAppealAction } from '@/lib/results/actions';
import type { QueuedAppeal } from '@/lib/results/narrow';
import { appealOutcomes, appealTone } from '@/lib/results/vocabulary';
import { Waited } from '@/components/admin-ops/waited';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { ClipLink } from '@/components/clips/clip-link';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { ReauthNote } from '@/components/finance/reauth-note';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { StatusChip } from '@/components/ui/status-chip';

/** Who said what, and when, in the order it was said. The head names it; the text is theirs. */
function Said({ title, when, children }: { title: string; when: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 border-t border-line-soft py-4 first:border-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <h3 className="text-small font-bold">{title}</h3>
        <span className="text-label text-muted">{when}</span>
      </div>
      {children}
    </div>
  );
}

/** One appeal for the agency: the clip, the decision it is against and what the clipper wrote, then the two answers. */
export async function AppealItem({ appeal, canOpenClip, locale }: { appeal: QueuedAppeal; canOpenClip: boolean; locale: Locale }) {
  const t = await getTranslations('appeals');
  const ta = await getTranslations('appeals.admin');
  const tp = await getTranslations('platforms');
  const by = (name: string | null, at: string) =>
    name === null ? ta('originalSystem', { when: formatDateTime(at, locale) }) : ta.rich('originalBy', { name: () => <bdi>{name}</bdi>, when: formatDateTime(at, locale) });
  const texts = { overturned: 'accept', upheld: 'keep' } as const;
  return (
    <li className={`${surfaceClass} grid lg:grid-cols-[232px_minmax(0,1fr)] desk:grid-cols-[272px_minmax(0,1fr)]`}>
      <div className="flex min-w-0 gap-4 border-line-soft p-4 max-lg:border-b md:p-5 lg:flex-col lg:border-e">
        <ClipThumb size="lg" label={tp(appeal.platform)} platform={appeal.platform} seed={appeal.url} />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <p className="text-body leading-snug font-semibold [overflow-wrap:anywhere]">
            <bdi dir="ltr">@{appeal.handle}</bdi>
          </p>
          <p className="text-label text-muted [overflow-wrap:anywhere]">
            <bdi>{appeal.clipper_name}</bdi>
            {' · '}
            <LocalText ar={appeal.campaign_title_ar} en={appeal.campaign_title_en} locale={locale} />{' '}
            <bdi dir="ltr" className="num text-micro whitespace-nowrap">
              {appeal.campaign_code}
            </bdi>
          </p>
          <ClipLink url={appeal.url} platform={appeal.platform} />
          {canOpenClip ? (
            <Link href={`/admin/review/${appeal.clip_id}`} className={buttonClass('secondary', 'text-small')}>
              {ta('open')}
              <span className="sr-only"> {appeal.clipper_name}</span>
            </Link>
          ) : null}
        </div>
      </div>
      <div className="flex min-w-0 flex-col">
        <div className="flex flex-col gap-1.5 px-4 pt-4 pb-3 md:px-5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h2 className="t-h4">{ta(`against.${appeal.against}`)}</h2>
            <StatusChip tone={appealTone[appeal.status]}>{t(`status.${appeal.status}`)}</StatusChip>
            <ClipStatusChip status={appeal.clip_status} />
            {appeal.status === 'open' ? (
              <span className="text-label ms-auto text-muted">
                <Waited since={appeal.created_at} locale={locale} sentence />
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex min-w-0 flex-col px-4 pb-4 md:px-5">
          <Said title={ta('original')} when={appeal.decided_at_original !== null ? by(appeal.decided_by_original, appeal.decided_at_original) : null}>
            {appeal.reason_label_ar !== null ? (
              <p className="text-body font-semibold">
                <LocalText ar={appeal.reason_label_ar} en={appeal.reason_label_en} locale={locale} />
              </p>
            ) : null}
            {appeal.decision_note_original !== null && appeal.decided_by_original !== null ? <FreeText text={appeal.decision_note_original} /> : null}
          </Said>
          <Said title={ta('says')} when={<time dateTime={appeal.created_at}>{formatDateTime(appeal.created_at, locale)}</time>}>
            <FreeText text={appeal.body} />
          </Said>
          {appeal.decision_note !== null && appeal.decided_at !== null ? (
            <Said title={ta('answer')} when={by(appeal.decided_by_name, appeal.decided_at)}>
              <FreeText text={appeal.decision_note} />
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
            </Said>
          ) : null}
        </div>
        {appeal.status === 'open' ? (
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line px-4 py-3.5 md:px-5">
            {appeal.can_decide ? (
              <>
                <div className="flex flex-wrap gap-2">
                  {appealOutcomes.map((outcome) => (
                    <ReasonDialog
                      key={outcome}
                      trigger={ta(texts[outcome])}
                      triggerVariant={outcome === 'overturned' ? 'ok' : 'secondary'}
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
                {appeal.campaign_settled ? <p className="text-label max-w-[52ch] text-muted">{ta('settled')}</p> : null}
              </>
            ) : (
              <p className="text-small text-muted">{ta(appeal.own_decision ? 'own' : 'readOnly')}</p>
            )}
          </div>
        ) : null}
      </div>
    </li>
  );
}
