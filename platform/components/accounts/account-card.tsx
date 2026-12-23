import { getTranslations } from 'next-intl/server';
import type { ClipperStatus } from '@/lib/campaigns/types';
import { removeAccountAction, requestCheckAction } from '@/lib/clips/account-actions';
import { accountOffers } from '@/lib/clips/offers';
import type { MyAccount } from '@/lib/clips/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Handle } from '@/components/clips/handle';
import { AccountStateChip } from '@/components/clips/status-chips';
import { WaitedSince } from '@/components/clips/time-left';
import { CommandButton } from '@/components/campaigns/command-button';
import { FreeText } from '@/components/campaigns/long-text';
import { Alert } from '@/components/ui/alert';
import { AccountCode } from './account-code';

/** One of the clipper's accounts: its state, what to do next to have it verified, and taking it away. */
export async function AccountCard({ account, standing, locale }: { account: MyAccount; standing: ClipperStatus; locale: Locale }) {
  const t = await getTranslations('accounts.mine.card');
  const tn = await getTranslations('platforms');
  const tp = await getTranslations('campaignParts');
  const offers = accountOffers(account, standing);
  const { state, verification_code: code } = account;
  const name = { handle: account.handle, platform: tn(account.platform) };
  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,24px)] shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-label font-semibold text-muted">{name.platform}</span>
          <h2 className="text-body">
            <Handle handle={account.handle} profileUrl={account.profile_url} />
          </h2>
        </div>
        <AccountStateChip state={state} />
      </div>
      {state === 'refused' ? (
        <Alert tone="no">
          <span className="flex flex-col gap-1">
            <strong>{t('refused')}</strong>
            {account.check_note?.trim() ? <FreeText text={account.check_note} /> : null}
          </span>
        </Alert>
      ) : null}
      {state === 'unverified' || state === 'refused' ? (
        <ol className="text-body flex list-decimal flex-col gap-1 ps-5">
          <li>{t('step1', name)}</li>
          <li>{t('step2')}</li>
          <li>{t('step3')}</li>
        </ol>
      ) : null}
      {state === 'waiting' ? (
        <p className="text-body">
          {t('waiting')}
          {account.check_requested_at !== null ? (
            <>
              {' '}
              <span className="text-small text-muted">
                <WaitedSince since={account.check_requested_at} locale={locale} />
              </span>
            </>
          ) : null}
        </p>
      ) : null}
      {code !== null && state !== 'verified' ? <AccountCode label={t('code')} code={code} /> : null}
      {state === 'verified' ? <p className="text-body">{account.verified_at !== null ? t('verified', { date: formatDate(account.verified_at, locale) }) : t('verifiedOnly')}</p> : null}
      <div className="flex flex-wrap items-start gap-3">
        {offers.includes('request_check') ? (
          <CommandButton action={requestCheckAction} hidden={{ account_id: account.account_id }} label={t(state === 'refused' ? 'askAgain' : 'ask')} pending={t('asking')} />
        ) : null}
        {offers.includes('remove') ? (
          <CommandButton
            action={removeAccountAction}
            hidden={{ account_id: account.account_id }}
            label={t('remove')}
            pending={t('removing')}
            variant="danger"
            confirm={{ question: t('removeAsk'), yes: t('removeYes'), no: tp('goBack') }}
          />
        ) : null}
      </div>
      {account.in_use ? <p className="text-small text-muted">{t('inUse')}</p> : null}
    </li>
  );
}
