import { getTranslations } from 'next-intl/server';
import { checkAccountAction } from '@/lib/clips/account-actions';
import type { QueuedAccount } from '@/lib/clips/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Waited } from '@/components/admin-ops/waited';
import { Handle } from '@/components/clips/handle';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { AccountCode } from './account-code';

/** One account waiting for a check: the profile to open, the code to look for, and the two answers. */
export async function CheckRow({ account, locale }: { account: QueuedAccount; locale: Locale }) {
  const t = await getTranslations('accounts.queue.row');
  const tn = await getTranslations('platforms');
  const tp = await getTranslations('campaignParts');
  const id = account.account_id;
  return (
    <li className="grid min-w-0 items-start gap-x-5 gap-y-3 px-4 py-4 desk:items-center md:grid-cols-[minmax(0,1fr)_auto] md:px-5 desk:grid-cols-[minmax(0,1fr)_auto_minmax(auto,19rem)]">
      <div className="flex min-w-0 items-start gap-3">
        <PlatformIcon platform={account.platform} className="mt-0.5 size-5 shrink-0 text-muted" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-body leading-snug font-bold [overflow-wrap:anywhere]">
            <bdi>{account.clipper_name}</bdi>
          </h3>
          <p className="text-small">
            {tn(account.platform)} · <Handle handle={account.handle} profileUrl={account.profile_url} />
          </p>
          <p className="text-label text-muted">
            <Waited since={account.check_requested_at} locale={locale} sentence /> · {t('others', { count: account.clipper_accounts, shown: formatCount(account.clipper_accounts) })}
          </p>
        </div>
      </div>
      {account.verification_code !== null ? <AccountCode label={t('code')} code={account.verification_code} /> : <span className="max-desk:hidden" />}
      <div className="flex flex-wrap items-start gap-2 md:max-desk:col-span-2 desk:justify-end">
        <CommandButton
          action={checkAccountAction}
          variant="ok"
          hidden={{ account_id: id, verdict: 'verified' }}
          label={t('verify')}
          pending={t('sending')}
          confirm={{ question: t('verifyAsk'), yes: t('verify'), no: tp('goBack') }}
        />
        <ReasonDialog
          trigger={t('refuse')}
          title={t('refuseTitle')}
          body={<p>{t('refuseBody')}</p>}
          reasonLabel={t('note')}
          reasonHint={t('noteHint')}
          confirm={t('refuse')}
          pending={t('sending')}
          cancel={tp('goBack')}
          action={checkAccountAction}
          hidden={{ account_id: id, verdict: 'refused' }}
        />
      </div>
    </li>
  );
}
