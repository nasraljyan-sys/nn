'use client';

import { useActionState, useId } from 'react';
import { useTranslations } from 'next-intl';
import { createDraftAction, updateDraftAction } from '@/lib/campaigns/actions';
import type { CampaignRow } from '@/lib/campaigns/types';
import { platforms } from '@/lib/campaigns/vocabulary';
import type { FormState } from '@/lib/errors';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount } from '@/lib/money';
import type { MarketField } from '@/lib/site/market';
import { Alert } from '@/components/ui/alert';
import { AmountField, Check, ChoiceGroup, Field, SelectField, TextAreaField } from '@/components/ui/field';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { SubmitButton } from '@/components/ui/submit-button';
import { useAnswer, useFirstError } from './use-answer';

/** What the form needs of a saved draft. Pass these keys and no others: they travel to the browser. */
export type DraftValues = Pick<CampaignRow, 'id' | 'title_ar' | 'title_en' | 'objective' | 'audience_note' | 'category' | 'platforms' | 'requested_budget'>;

const shown = ['org_id', 'title_ar', 'title_en', 'objective', 'audience_note', 'category', 'platforms', 'requested_budget'] as const;

/** The fields offered by name. Another may be typed, but the site's filter knows a campaign only by one of these. */
const fields = ['streaming', 'gaming', 'entertainment', 'challenges', 'food', 'sports', 'cars', 'tech', 'travel', 'fashion', 'business', 'podcast', 'brands', 'lifestyle'] as const satisfies readonly MarketField[];

/**
 * A campaign's draft: the client's request, written by the client or by the agency for it.
 * Creating leads to the new campaign's page; editing stays and says that it was saved.
 */
export function DraftForm({
  mode,
  panel,
  locale,
  orgId,
  clients,
  selectedClient,
  campaign,
  action = mode === 'create' ? createDraftAction : updateDraftAction,
}: {
  mode: 'create' | 'edit';
  panel: 'brand' | 'admin';
  locale: Locale;
  /** The client the draft is for. Not needed with `clients`. */
  orgId?: string;
  /** Lets the agency choose the client. */
  clients?: { id: string; name: string }[];
  selectedClient?: string;
  /** The saved draft, in `edit`. */
  campaign?: DraftValues;
  /** The gallery gives its own. */
  action?: (state: FormState, form: FormData) => Promise<FormState>;
}) {
  const t = useTranslations('campaignParts.draft');
  const tt = useTranslations('campaigns.terms');
  const tc = useTranslations('common');
  const tp = useTranslations('platforms');
  const tf = useTranslations('home.fields');
  const [state, formAction] = useActionState(action, null);
  const { formError, fieldError, valueOf, failure } = useAnswer(state, shown);
  const form = useFirstError(state);
  const id = useId();

  const saved: Record<string, string> = {
    org_id: selectedClient ?? '',
    title_ar: campaign?.title_ar ?? '',
    title_en: campaign?.title_en ?? '',
    objective: campaign?.objective ?? '',
    audience_note: campaign?.audience_note ?? '',
    category: campaign?.category ?? '',
    requested_budget: campaign?.requested_budget ? formatAmount(campaign.requested_budget) : '',
  };
  /** The key makes a field take the typed value back after an error, and the saved one after a save. */
  const keyOf = (name: string) => `${name}:${valueOf(name, saved[name])}`;
  const field = (name: string) => ({ id: `${id}-${name}`, name, defaultValue: valueOf(name, saved[name]), error: fieldError(name) });
  // Boxes that were all unticked are not posted at all: after a refusal that means "none",
  // not "as saved".
  const chosen: readonly string[] = failure?.values ? (failure.values.platforms ?? '').split(',') : (campaign?.platforms ?? []);

  return (
    <form ref={form} action={formAction} noValidate className="flex min-w-0 flex-col gap-5">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="panel" value={panel} />
      <input type="hidden" name="locale" value={locale} />
      {mode === 'edit' && campaign ? <input type="hidden" name="campaign_id" value={campaign.id} /> : null}
      {mode === 'create' && !clients ? <input type="hidden" name="org_id" value={orgId ?? ''} /> : null}
      {mode === 'create' && clients ? (
        <SelectField key={keyOf('org_id')} {...field('org_id')} label={t('client')} placeholder={t('clientChoose')} options={clients.map((client) => ({ value: client.id, label: client.name }))} required />
      ) : null}
      <div className="grid gap-5 md:grid-cols-2">
        <Field key={keyOf('title_ar')} {...field('title_ar')} label={t('titleAr')} dir="rtl" lang="ar" maxLength={160} required />
        <Field key={keyOf('title_en')} {...field('title_en')} label={t('titleEn')} optionalLabel={tc('optional')} dir="ltr" lang="en" maxLength={160} />
      </div>
      <TextAreaField key={keyOf('objective')} {...field('objective')} label={tt('objective')} hint={t('objectiveHint')} rows={3} maxLength={2000} />
      <TextAreaField key={keyOf('audience_note')} {...field('audience_note')} label={tt('audience_note')} optionalLabel={tc('optional')} hint={t('audienceHint')} rows={2} maxLength={1000} />
      <ChoiceGroup name={`${id}-platforms`} legend={t('platforms')} error={fieldError('platforms')}>
        <div className="flex flex-wrap gap-2">
          {platforms.map((platform) => (
            <div key={`${platform}:${chosen.includes(platform)}`} className="rounded-control bg-surface px-3.5 ring-1 ring-line transition-colors duration-150 ring-inset hover:ring-muted/45 has-checked:bg-blue-100 has-checked:ring-blue-600">
              <Check
                name="platforms"
                value={platform}
                label={
                  <span className="flex min-h-7 items-center gap-2">
                    <PlatformIcon platform={platform} className="size-4" />
                    {tp(platform)}
                  </span>
                }
                defaultChecked={chosen.includes(platform)}
              />
            </div>
          ))}
        </div>
      </ChoiceGroup>
      <div className="grid gap-5 md:grid-cols-2">
        <Field key={keyOf('category')} {...field('category')} list={`${id}-fields`} label={tt('category')} optionalLabel={tc('optional')} hint={t('categoryHint')} maxLength={60} />
        <datalist id={`${id}-fields`}>{fields.map((one) => <option key={one} value={tf(one)} />)}</datalist>
        <AmountField key={keyOf('requested_budget')} {...field('requested_budget')} label={tt('requested_budget')} hint={t('budgetHint')} currency={tc('currency')} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-4">
        <SubmitButton pendingLabel={tc('saving')}>{t(mode === 'create' ? 'create' : 'save')}</SubmitButton>
        <p className="text-label max-w-[72ch] min-w-0 flex-1 basis-72 text-muted">{t('needs')}</p>
        {mode === 'edit' ? (
          <p role="status" className="text-small font-semibold text-ok-fg">
            {state?.ok ? t('saved') : null}
          </p>
        ) : null}
      </div>
    </form>
  );
}
