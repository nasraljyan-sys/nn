import { getTranslations } from 'next-intl/server';
import { refuseMethodAction, verifyMethodAction } from '@/lib/finance/actions';
import type { QueuedMethod } from '@/lib/finance/narrow';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { CommandButton } from '@/components/campaigns/command-button';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { FreeText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';

/** A clipper's new payout method: the name on it beside the name on their account. */
export async function MethodItem({ method, locale }: { method: QueuedMethod; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.methods');
  const tk = await getTranslations('clipperWithdrawals.method.kind');
  const tp = await getTranslations('campaignParts');
  const same = method.holder_name.trim() === method.full_name.trim();
  return (
    <li>
      <Card title={method.clipper_name} action={method.replaces ? <StatusChip tone="info">{t('replaces')}</StatusChip> : undefined}>
        <DefinitionList
          columns={2}
          items={[
            { label: t('holder'), value: <FreeText text={method.holder_name} />, note: t(same ? 'same' : 'different') },
            { label: t('account'), value: <FreeText text={method.full_name} /> },
            { label: t('kind'), value: tk(method.kind) },
            { label: t('added'), value: formatDateTime(method.created_at, locale) },
          ]}
        />
        <div className="flex flex-wrap items-start gap-2 border-t border-line-soft pt-4">
          <CommandButton action={verifyMethodAction} hidden={{ method_id: method.method_id }} label={t('verify')} pending={t('saving')} />
          <ReasonDialog
            trigger={t('refuse')}
            title={t('refuseTitle')}
            reasonLabel={t('reason')}
            reasonHint={t('reasonHint')}
            confirm={t('refuse')}
            pending={t('saving')}
            cancel={tp('goBack')}
            action={refuseMethodAction}
            hidden={{ method_id: method.method_id }}
          />
        </div>
      </Card>
    </li>
  );
}
