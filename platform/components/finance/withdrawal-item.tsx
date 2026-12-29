import { getTranslations } from 'next-intl/server';
import { approveWithdrawalAction, payWithdrawalAction, rejectWithdrawalAction } from '@/lib/finance/actions';
import type { QueuedWithdrawal } from '@/lib/finance/narrow';
import { withdrawalTone } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { WaitedSince } from '@/components/clips/time-left';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { FreeText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { StatusChip } from '@/components/ui/status-chip';
import { Mark, TwoSteps, type Step } from './queue-parts';
import { ReferenceForm } from './reference-form';

/** The columns of the queue on wide screens; below them a row is a block of two columns. */
export const withdrawalGrid = 'desk:grid-cols-[minmax(0,1fr)_minmax(136px,max-content)_minmax(0,1fr)_126px_146px_minmax(0,272px)] desk:gap-x-5';

/** One request for finance: who asked, why it may not go out, and the next step — approving, then paying by somebody else. */
export async function WithdrawalItem({ item, locale }: { item: QueuedWithdrawal; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.item');
  const ts = await getTranslations('clipperWithdrawals.status');
  const tk = await getTranslations('clipperWithdrawals.method.kind');
  const tp = await getTranslations('campaignParts');
  const open = item.status === 'requested' || item.status === 'approved';
  const sameName = item.holder_name.trim() === item.full_name.trim();
  // The second pair of hands (BR-6.9): whoever approved does not pay.
  const second = item.status === 'approved' && item.dual_control && item.approved_by_me;
  const stopped = item.blocked !== null || item.conflict;
  const step = (label: string, name: string | null, at: string | null): Step => ({ label, by: at === null ? null : (name ?? '—'), when: at === null ? undefined : formatDateTime(at, locale) });
  const steps = [step(t(item.approved_at === null ? 'notApproved' : 'approved'), item.approved_by_name, item.approved_at), step(t(item.paid_at === null ? 'notPaid' : 'paid'), item.paid_by_name, item.paid_at)];

  return (
    <li className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 border-b border-line-soft px-4 py-4 last:border-0 md:px-5 ${withdrawalGrid}`}>
      <div className="min-w-0">
        <p className="text-body leading-snug font-semibold [overflow-wrap:anywhere]">
          <bdi>{item.clipper_name}</bdi>
        </p>
        {item.full_name.trim() !== item.clipper_name.trim() ? (
          <p className="text-label text-muted [overflow-wrap:anywhere]">
            <bdi>{item.full_name}</bdi>
          </p>
        ) : null}
      </div>
      {/* In its column the mark stands under the figure, so that every row keeps the same columns. */}
      <p className="text-[18px] leading-snug max-desk:text-end desk:[&>span:not(.sr-only)]:flex-col desk:[&>span:not(.sr-only)]:items-start">
        <span className="sr-only">{t('amount')} </span>
        <Amount halalas={item.amount} simulated={item.is_simulated} locale={locale} />
      </p>
      <div className="text-small min-w-0 max-md:col-span-2">
        <p className="[overflow-wrap:anywhere]">
          <span className="text-muted">{t('to')}</span> <bdi className="font-medium">{item.holder_name}</bdi>
        </p>
        <p className="text-label text-muted">{tk(item.method_kind)}</p>
        {sameName ? null : (
          <Mark tone="wait" icon="alert">
            {t('otherName', { name: item.full_name })}
          </Mark>
        )}
      </div>
      <div className="text-small max-md:col-span-2 max-md:-mt-2 max-md:flex max-md:flex-wrap max-md:gap-x-2 md:max-desk:text-end">
        <p>
          <span className="sr-only">{t('asked')} </span>
          <time dateTime={item.created_at}>{formatDateTime(item.created_at, locale)}</time>
        </p>
        {open ? (
          <p className="text-label text-muted">
            <WaitedSince since={item.created_at} locale={locale} />
          </p>
        ) : null}
      </div>
      <div className={`col-span-2 desk:col-span-1 ${item.status === 'requested' ? 'max-md:hidden' : ''}`}>
        {item.status === 'rejected' || item.status === 'cancelled' ? (
          <div className="flex min-w-0 flex-col items-start gap-2">
            <StatusChip tone={withdrawalTone[item.status]}>{ts(item.status)}</StatusChip>
            {item.approved_at !== null ? <TwoSteps steps={steps.slice(0, 1)} named /> : null}
          </div>
        ) : (
          <TwoSteps steps={steps} />
        )}
      </div>
      <div className="col-span-2 flex min-w-0 flex-col gap-3 desk:col-span-1">
        {item.reference !== null ? (
          <p className="text-small [overflow-wrap:anywhere]">
            <span className="text-label block text-muted desk:sr-only">{t('reference')}</span>
            <bdi className="font-medium">{item.reference}</bdi>
          </p>
        ) : null}
        {item.note !== null ? (
          <div className="text-small">
            <p className="text-label text-muted desk:sr-only">{t('note')}</p>
            <FreeText text={item.note} />
          </div>
        ) : null}
        {open ? (
          <>
            {item.blocked !== null ? (
              <Mark tone="wait" icon={item.blocked === 'flag' ? 'flag' : 'pause'}>
                {t(`blocked.${item.blocked}`)}
              </Mark>
            ) : null}
            {item.conflict ? (
              <Mark tone="wait" icon="users">
                {t('conflict')}
              </Mark>
            ) : null}
            {second ? (
              <Mark tone="quiet" icon="users">
                {t('second')}
              </Mark>
            ) : null}
            {stopped || second || item.status === 'requested' ? null : (
              <ReferenceForm
                action={payWithdrawalAction}
                hidden={{ withdrawal_id: item.withdrawal_id }}
                texts={{ label: t('reference'), hint: t(item.is_simulated ? 'referenceSimulated' : 'referenceHint'), submit: t('pay'), pending: t('paying') }}
              />
            )}
            {/* On phones the two choices share a line; the question that follows the first takes the whole of it. */}
            <div className="flex min-w-0 flex-wrap items-start gap-2 *:max-sm:flex-1 max-sm:[&_button]:w-full max-sm:[&>form]:basis-full max-sm:[&>form_button]:w-auto max-sm:[&>form_button]:flex-1">
              {stopped || second || item.status !== 'requested' ? null : (
                <CommandButton
                  action={approveWithdrawalAction}
                  hidden={{ withdrawal_id: item.withdrawal_id }}
                  label={t('approve')}
                  pending={t('approving')}
                  confirm={{ question: t('approveQuestion'), yes: t('approve'), no: tp('goBack') }}
                />
              )}
              <ReasonDialog
                trigger={t('refuse')}
                tone="danger"
                title={t('refuseTitle')}
                body={<p>{t('refuseBody')}</p>}
                reasonLabel={t('reason')}
                reasonHint={t('reasonHint')}
                confirm={t('refuse')}
                pending={t('refusing')}
                cancel={tp('goBack')}
                action={rejectWithdrawalAction}
                hidden={{ withdrawal_id: item.withdrawal_id }}
              />
            </div>
          </>
        ) : null}
      </div>
    </li>
  );
}
