import { getTranslations } from 'next-intl/server';
import { approveWithdrawalAction, payWithdrawalAction, rejectWithdrawalAction } from '@/lib/finance/actions';
import type { QueuedWithdrawal } from '@/lib/finance/narrow';
import { withdrawalTone } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { FreeText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';
import { ReferenceForm } from './reference-form';

/** One request for finance: who asked, why it may not go out, and the next step — approving, then paying by somebody else. */
export async function WithdrawalItem({ item, locale }: { item: QueuedWithdrawal; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.item');
  const ts = await getTranslations('clipperWithdrawals.status');
  const tp = await getTranslations('campaignParts');
  const open = item.status === 'requested' || item.status === 'approved';
  const by = (name: string | null, at: string | null) => (at === null ? undefined : t('by', { name: name ?? '—', when: formatDateTime(at, locale) }));
  const facts: Definition[] = [
    { label: t('amount'), value: <Amount halalas={item.amount} simulated={item.is_simulated} locale={locale} /> },
    { label: t('asked'), value: formatDateTime(item.created_at, locale) },
    { label: t('to'), value: <FreeText text={item.holder_name} />, note: item.holder_name.trim() === item.full_name.trim() ? undefined : t('otherName', { name: item.full_name }) },
  ];
  if (item.approved_at !== null) facts.push({ label: t('approved'), value: by(item.approved_by_name, item.approved_at) });
  if (item.paid_at !== null) facts.push({ label: t('paid'), value: by(item.paid_by_name, item.paid_at), note: item.reference !== null ? <bdi>{item.reference}</bdi> : undefined });
  if (item.note !== null) facts.push({ label: t('note'), value: <FreeText text={item.note} />, wide: true });
  // The second pair of hands (BR-6.9): whoever approved does not pay.
  const second = item.status === 'approved' && item.dual_control && item.approved_by_me;
  const stopped = item.blocked !== null || item.conflict;
  return (
    <li>
      <Card title={item.clipper_name} action={<StatusChip tone={withdrawalTone[item.status]}>{ts(item.status)}</StatusChip>}>
        <DefinitionList columns={2} items={facts} />
        {open ? (
          <div className="flex min-w-0 flex-col gap-4 border-t border-line-soft pt-4">
            {item.blocked !== null ? <Alert tone="wait">{t(`blocked.${item.blocked}`)}</Alert> : null}
            {item.conflict ? <Alert tone="wait">{t('conflict')}</Alert> : null}
            {second ? <p className="text-small text-muted">{t('second')}</p> : null}
            {stopped || second ? null : item.status === 'requested' ? (
              <CommandButton
                action={approveWithdrawalAction}
                hidden={{ withdrawal_id: item.withdrawal_id }}
                label={t('approve')}
                pending={t('approving')}
                confirm={{ question: t('approveQuestion'), yes: t('approve'), no: tp('goBack') }}
              />
            ) : (
              <ReferenceForm
                action={payWithdrawalAction}
                hidden={{ withdrawal_id: item.withdrawal_id }}
                texts={{ label: t('reference'), hint: t(item.is_simulated ? 'referenceSimulated' : 'referenceHint'), submit: t('pay'), pending: t('paying') }}
              />
            )}
            <div>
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
          </div>
        ) : null}
      </Card>
    </li>
  );
}
