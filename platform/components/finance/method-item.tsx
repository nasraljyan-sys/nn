import { getTranslations } from 'next-intl/server';
import { refuseMethodAction, verifyMethodAction } from '@/lib/finance/actions';
import type { QueuedMethod } from '@/lib/finance/narrow';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { WaitedSince } from '@/components/clips/time-left';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { StatusChip } from '@/components/ui/status-chip';
import { Mark } from './queue-parts';

export const methodGrid = 'desk:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_130px_160px_minmax(0,300px)] desk:gap-x-5';

/** A clipper's new payout method: the name on it beside the name on their account. */
export async function MethodItem({ method, locale }: { method: QueuedMethod; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.methods');
  const tk = await getTranslations('clipperWithdrawals.method.kind');
  const tp = await getTranslations('campaignParts');
  const same = method.holder_name.trim() === method.full_name.trim();
  return (
    <li className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 border-b border-line-soft px-4 py-4 last:border-0 md:px-5 ${methodGrid}`}>
      <div className="min-w-0">
        <p className="text-body leading-snug font-semibold [overflow-wrap:anywhere]">
          <bdi>{method.clipper_name}</bdi>
        </p>
        <p className="text-label text-muted [overflow-wrap:anywhere]">
          <span className="sr-only">{t('account')} </span>
          <bdi>{method.full_name}</bdi>
        </p>
      </div>
      <div className="min-w-0 max-desk:order-3 max-desk:col-span-2">
        <p className="text-body leading-snug font-semibold [overflow-wrap:anywhere]">
          <span className="text-label font-normal text-muted desk:sr-only">{t('holder')} </span>
          <bdi>{method.holder_name}</bdi>
        </p>
        <Mark tone={same ? 'ok' : 'no'} icon={same ? 'check' : 'alert'}>
          {t(same ? 'same' : 'different')}
        </Mark>
      </div>
      <p className="text-small max-desk:text-end">
        <span className="sr-only">{t('kind')} </span>
        {tk(method.kind)}
      </p>
      <div className="text-small max-desk:order-3 max-desk:col-span-2">
        <p>
          <span className="sr-only">{t('added')} </span>
          <time dateTime={method.created_at}>{formatDateTime(method.created_at, locale)}</time>
        </p>
        <p className="text-label text-muted">
          <WaitedSince since={method.created_at} locale={locale} />
        </p>
        {method.replaces ? (
          <span className="mt-1 inline-flex">
            <StatusChip tone="info">{t('replaces')}</StatusChip>
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-wrap items-start gap-2 *:max-sm:flex-1 max-desk:order-4 max-desk:col-span-2 max-sm:[&_button]:w-full">
        <CommandButton action={verifyMethodAction} hidden={{ method_id: method.method_id }} label={t('verify')} pending={t('saving')} />
        <ReasonDialog
          trigger={t('refuse')}
          tone="danger"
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
    </li>
  );
}
