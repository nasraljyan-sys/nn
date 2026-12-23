'use client';

import { useActionState, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { Platform } from '@/lib/campaigns/types';
import { submitClipAction } from '@/lib/clips/actions';
import { readClipLink } from '@/lib/clips/link';
import { fieldOfCode } from '@/lib/clips/vocabulary';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Alert } from '@/components/ui/alert';
import { Check, ChoiceGroup, Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** Before this many characters an address is still being typed, and there is nothing to say about it. */
const WORTH_READING = 12;

/**
 * What the pasted address says is only a hint, and it narrows the accounts to choose from;
 * it never stops the form. The database reads the address again and decides.
 */
export function SubmitForm({
  campaigns,
  accounts,
  preselected,
  locale,
}: {
  campaigns: { id: string; label: ReactNode; platforms: Platform[] }[];
  accounts: { id: string; platform: Platform; handle: string }[];
  /** From the address of the page, so anybody's to write: it counts only when it is one of `campaigns`. */
  preselected?: string | null;
  locale: Locale;
}) {
  const t = useTranslations('clipperClips.submit.form');
  const te = useTranslations('errors');
  const tp = useTranslations('platforms');
  const [state, action] = useActionState(submitClipAction, null);
  const { formError, fieldError, failure } = useAnswer(state, ['campaign_id', 'url', 'social_account_id']);
  const form = useFirstError(state);
  const [campaignId, setCampaignId] = useState(campaigns.find(({ id }) => id === preselected)?.id ?? (campaigns.length === 1 ? campaigns[0]!.id : ''));
  const [url, setUrl] = useState('');
  const [chosen, setChosen] = useState('');

  const typed = url.trim();
  const reading = typed.length >= WORTH_READING ? readClipLink(typed) : null;
  const campaign = campaigns.find(({ id }) => id === campaignId);
  const fitting = accounts.filter(({ platform }) => (reading?.ok ? platform === reading.platform : !campaign || campaign.platforms.includes(platform)));
  const accountId = fitting.some(({ id }) => id === chosen) ? chosen : fitting.length === 1 ? fitting[0]!.id : '';

  // A refusal about one field is said at the field, where it can be put right.
  const at = failure ? fieldOfCode(failure.code) : null;
  const errorAt = (name: 'campaign_id' | 'url' | 'social_account_id') => fieldError(name) ?? (at === name ? (formError ?? undefined) : undefined);
  const hint = reading === null ? t('urlHint') : reading.ok ? t('recognised', { platform: tp(reading.platform) }) : te(reading.problem);

  return (
    <form ref={form} action={action} noValidate className="flex flex-col gap-6">
      {formError && at === null ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="locale" value={locale} />
      <ChoiceGroup legend={t('campaign')} name="campaign_id" error={errorAt('campaign_id')}>
        {campaigns.map(({ id, label }) => (
          <Check key={id} type="radio" name="campaign_id" value={id} checked={campaignId === id} onChange={() => setCampaignId(id)} label={label} />
        ))}
      </ChoiceGroup>
      {failure?.code === 'TERMS_OUTDATED' && campaignId ? (
        <Link href={`/clipper/campaigns/${campaignId}#join`} className={`text-small inline-flex min-h-11 items-center self-start ${textLinkClass}`}>
          {t('readTerms')}
        </Link>
      ) : null}
      <Field
        type="text"
        dir="ltr"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={500}
        name="url"
        required
        label={t('url')}
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        error={errorAt('url')}
        hint={<span aria-live="polite">{hint}</span>}
      />
      {fitting.length > 0 ? (
        <ChoiceGroup legend={t('account')} hint={t('accountHint')} name="social_account_id" error={errorAt('social_account_id')}>
          {fitting.map(({ id, platform, handle }) => (
            <Check
              key={id}
              type="radio"
              name="social_account_id"
              value={id}
              checked={accountId === id}
              onChange={() => setChosen(id)}
              label={
                <span className="[overflow-wrap:anywhere]">
                  <bdi dir="ltr">@{handle}</bdi> · {tp(platform)}
                </span>
              }
            />
          ))}
        </ChoiceGroup>
      ) : (
        <div className="flex flex-col">
          <p className="text-small font-semibold">{reading?.ok ? t('noAccountOn', { platform: tp(reading.platform) }) : t('noAccount')}</p>
          <Link href="/clipper/accounts" className={`text-small inline-flex min-h-11 items-center self-start ${textLinkClass}`}>
            {t('toAccounts')}
          </Link>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <div>
          <SubmitButton pendingLabel={t('pending')}>{t('submit')}</SubmitButton>
        </div>
        <p className="text-small max-w-[60ch] text-muted">{t('after')}</p>
      </div>
    </form>
  );
}
