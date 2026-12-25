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
import { ActionBar } from '@/components/ui/action-bar';
import { Alert } from '@/components/ui/alert';
import { surfaceClass } from '@/components/ui/card';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { Field } from '@/components/ui/field';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { SubmitButton } from '@/components/ui/submit-button';

/** Before this many characters an address is still being typed, and there is nothing to say about it. */
const WORTH_READING = 12;
const FIELDS = ['campaign_id', 'url', 'social_account_id'] as const;
type FieldName = (typeof FIELDS)[number];

const choice =
  'relative flex cursor-pointer items-stretch gap-3 rounded-card bg-surface ring-1 ring-line hover:ring-muted/45 has-checked:bg-blue-100/60 has-checked:ring-2 has-checked:ring-blue-600';

/** Radios that answer one question, each as a surface of its own. The error is linked to the group, which is where the form takes a person after a refusal. */
function Choices({ name, legend, legendClass, error, hint, className, children }: { name: FieldName; legend: string; legendClass: string; error?: string; hint?: ReactNode; className: string; children: ReactNode }) {
  const id = `group-${name}`;
  return (
    <fieldset aria-describedby={[error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined} className="flex min-w-0 flex-col">
      <legend className={legendClass}>{legend}</legend>
      <div className={className}>{children}</div>
      {error ? (
        <p id={`${id}-error`} className="text-label mt-2 font-semibold text-no-fg">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className="text-label mt-2 text-muted">
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
}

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
  const { formError, fieldError, failure } = useAnswer(state, FIELDS);
  const form = useFirstError(state);
  const [campaignId, setCampaignId] = useState(campaigns.find(({ id }) => id === preselected)?.id ?? (campaigns.length === 1 ? campaigns[0]!.id : ''));
  const [url, setUrl] = useState('');
  const [chosen, setChosen] = useState('');

  const typed = url.trim();
  const reading = typed.length >= WORTH_READING ? readClipLink(typed) : null;
  const campaign = campaigns.find(({ id }) => id === campaignId);
  const fitting = accounts.filter(({ platform }) => (reading?.ok ? platform === reading.platform : !campaign || campaign.platforms.includes(platform)));
  const named = reading?.ok && reading.handle !== null ? reading.handle : null;
  const isNamed = ({ handle }: { handle: string }) => handle.toLowerCase() === named;
  // What the person chose, then the account the address names, then the only one there is.
  const account = fitting.find(({ id }) => id === chosen) ?? fitting.find(isNamed) ?? (fitting.length === 1 ? fitting[0] : undefined);

  // A refusal about one field is said at the field, where it can be put right.
  const at = failure ? fieldOfCode(failure.code) : null;
  const errorAt = (name: FieldName) => fieldError(name) ?? (at === name ? (formError ?? undefined) : undefined);
  const hint = reading === null ? t('urlHint') : reading.ok ? t('recognised', { platform: tp(reading.platform) }) : te(reading.problem);

  return (
    <form ref={form} action={action} noValidate className="flex flex-col gap-6">
      {formError && at === null ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="locale" value={locale} />

      <div className="flex flex-col gap-2">
        <Choices name="campaign_id" legend={t('campaign')} legendClass="t-h4 mb-3" error={errorAt('campaign_id')} className={`grid gap-3 ${campaigns.length > 2 ? 'sm:grid-cols-2 desk:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {campaigns.map(({ id, label }) => (
            <label key={id} className={`${choice} p-2.5`}>
              {label}
              <input type="radio" name="campaign_id" value={id} checked={campaignId === id} onChange={() => setCampaignId(id)} className="m-1.5 size-5 shrink-0 accent-blue-600" />
            </label>
          ))}
        </Choices>
        {failure?.code === 'TERMS_OUTDATED' && campaignId ? (
          <Link href={`/clipper/campaigns/${campaignId}#join`} className={`text-small inline-flex min-h-11 items-center self-start ${textLinkClass}`}>
            {t('readTerms')}
          </Link>
        ) : campaignId ? (
          <p className="text-small flex flex-wrap items-center gap-x-1.5 text-muted">
            {t('check')}
            <Link href={`/clipper/campaigns/${campaignId}#instructions`} className={`inline-flex min-h-11 items-center ${textLinkClass}`}>
              {t('instructions')}
            </Link>
          </p>
        ) : null}
      </div>

      <div className={`${surfaceClass} grid desk:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]`}>
        <div className="flex min-w-0 items-start gap-4 p-4 md:p-5">
          {reading?.ok ? <ClipThumb label={tp(reading.platform)} size="lg" platform={reading.platform} seed={typed} /> : null}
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
            className="min-w-0 flex-1 rtl:[&_input]:text-end"
            label={t('url')}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            error={errorAt('url')}
            hint={
              <span aria-live="polite" className={reading?.ok ? 'font-semibold text-ok-fg' : ''}>
                {hint}
              </span>
            }
          />
        </div>
        <div className="min-w-0 border-t border-line p-4 md:p-5 desk:border-s desk:border-t-0">
          {fitting.length > 0 ? (
            <Choices
              name="social_account_id"
              legend={t('account')}
              legendClass="text-small mb-1.5 font-semibold"
              error={errorAt('social_account_id')}
              hint={account && named !== null && !isNamed(account) ? <span className="font-semibold text-wait-fg">{te('ACCOUNT_MISMATCH_handle')}</span> : t('accountHint')}
              className="grid gap-2"
            >
              {fitting.map(({ id, platform, handle }) => (
                <label key={id} className={`${choice} min-h-12 px-3.5 py-2`}>
                  <PlatformIcon platform={platform} className="size-[18px] shrink-0 self-center" />
                  <span className="text-small flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 self-center [overflow-wrap:anywhere]">
                    <bdi dir="ltr" className="font-semibold">
                      @{handle}
                    </bdi>
                    <span className="text-label text-muted">{tp(platform)}</span>
                  </span>
                  <input type="radio" name="social_account_id" value={id} checked={account?.id === id} onChange={() => setChosen(id)} className="size-5 shrink-0 self-center accent-blue-600" />
                </label>
              ))}
            </Choices>
          ) : (
            <div className="flex flex-col">
              <p className="text-small font-semibold">{reading?.ok ? t('noAccountOn', { platform: tp(reading.platform) }) : t('noAccount')}</p>
              <Link href="/clipper/accounts" className={`text-small inline-flex min-h-11 items-center self-start ${textLinkClass}`}>
                {t('toAccounts')}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* No box of its own on phones: the bar sticks for as long as the form is on the screen. */}
      <div className="contents lg:flex lg:flex-row-reverse lg:items-center lg:justify-end lg:gap-5">
        <p className="text-small max-w-[64ch] text-muted">{t('after')}</p>
        <ActionBar>
          <SubmitButton pendingLabel={t('pending')}>{t('submit')}</SubmitButton>
        </ActionBar>
      </div>
    </form>
  );
}
