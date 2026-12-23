import { getTranslations } from 'next-intl/server';
import { checkAccountAction } from '@/lib/clips/account-actions';
import type { QueuedAccount } from '@/lib/clips/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Handle } from '@/components/clips/handle';
import { WaitedSince } from '@/components/clips/time-left';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { AccountCode } from './account-code';

/** One account waiting for a check: the profile to open, the code to look for, and the two answers. */
export async function CheckRow({ account, locale }: { account: QueuedAccount; locale: Locale }) {
  const t = await getTranslations('accounts.queue.row');
  const tn = await getTranslations('platforms');
  const tp = await getTranslations('campaignParts');
  const id = account.account_id;
  return (
    <li className="flex min-w-0 flex-col gap-4 border-b border-line-soft py-5 first:pt-0 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="text-body font-bold [overflow-wrap:anywhere]">
            <bdi>{account.clipper_name}</bdi>
          </h3>
          <p className="text-body">
            {tn(account.platform)} · <Handle handle={account.handle} profileUrl={account.profile_url} />
          </p>
          <p className="text-small text-muted">
            <WaitedSince since={account.check_requested_at} locale={locale} /> · {t('others', { count: account.clipper_accounts, shown: formatCount(account.clipper_accounts) })}
          </p>
        </div>
        {account.verification_code !== null ? <AccountCode label={t('code')} code={account.verification_code} /> : null}
      </div>
      <div className="flex flex-wrap items-start gap-3">
        <CommandButton
          action={checkAccountAction}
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
