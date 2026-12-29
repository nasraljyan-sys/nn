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
import { PlatformIcon } from '@/components/ui/platform-icon';
import { AccountCode } from './account-code';

/** One of the clipper's accounts, as a line of the list: its state, what to do next to have it verified, and taking it away. */
export async function AccountCard({ account, standing, locale }: { account: MyAccount; standing: ClipperStatus; locale: Locale }) {
  const t = await getTranslations('accounts.mine.card');
  const tn = await getTranslations('platforms');
  const tp = await getTranslations('campaignParts');
  const offers = accountOffers(account, standing);
  const { state, verification_code: code } = account;
  const name = { handle: account.handle, platform: tn(account.platform) };
  return (
    <li className="flex min-w-0 gap-3 px-4 py-4 md:gap-4 md:px-5">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-control ${state === 'verified' ? 'bg-ink text-surface' : 'bg-line-soft text-muted'}`}>
        <PlatformIcon platform={account.platform} className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
          <div className="flex min-w-0 flex-col">
            <h2 className="text-body leading-snug">
              <Handle handle={account.handle} profileUrl={account.profile_url} />
            </h2>
            <span className="text-label text-muted">{name.platform}</span>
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
        {state !== 'verified' ? (
          <div className="grid items-center gap-x-6 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto]">
            {state === 'waiting' ? null : (
              <ol className="text-small flex list-decimal flex-col gap-1 ps-5">
                <li>{t('step1', name)}</li>
                <li>{t('step2')}</li>
                <li>{t('step3')}</li>
              </ol>
            )}
            {code !== null ? <AccountCode label={t('code')} code={code} /> : null}
            {state === 'waiting' ? (
              <p className="text-small md:order-first">
                {t('waiting')}
                {account.check_requested_at !== null ? (
                  <>
                    {' '}
                    <span className="text-muted">
                      <WaitedSince since={account.check_requested_at} locale={locale} />
                    </span>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
        ) : null}
        {state === 'verified' ? <p className="text-small text-muted">{account.verified_at !== null ? t('verified', { date: formatDate(account.verified_at, locale) }) : t('verifiedOnly')}</p> : null}
        {account.in_use ? <p className="text-small -mt-2 text-muted">{t('inUse')}</p> : null}
        {offers.includes('request_check') || offers.includes('remove') ? (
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
        ) : null}
      </div>
    </li>
  );
}
