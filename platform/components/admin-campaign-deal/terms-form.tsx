'use client';

import { useActionState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { DayField } from '@/components/campaigns/day-field';
import { Fold } from '@/components/campaigns/fold';
import { PercentField, WholeNumberField } from '@/components/campaigns/number-fields';
import { Alert } from '@/components/ui/alert';
import { AmountField, Check, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { setTermsAction } from '@/lib/campaigns/actions';
import type { TermsDefaults } from '@/lib/campaigns/types';
import { feeTypes, pricingModels } from '@/lib/campaigns/vocabulary';
import { formatAmount } from '@/lib/money';
import type { TermsField } from './deal-values';
import { useDealForm } from './use-deal-form';

const shown = [
  'pricing_model',
  'rate_per_1000',
  'fixed_reward',
  'rewards_budget',
  'fee_type',
  'fee_percent',
  'fee_fixed',
  'fee_minimum',
  'min_views',
  'clip_cap',
  'clipper_cap',
  'starts_on',
  'ends_on',
  'review_reserve_pct',
  'close_submissions_pct',
  'earning_window_days',
  'hold_days',
  'client_can_review',
  'audience_rule',
] as const satisfies readonly TermsField[];

/**
 * A figure the chosen model or fee does not use is hidden by the choice itself, in the style
 * sheet: it stays right when the browser resets the form, and works before any script runs.
 * Until something is chosen every figure is there, and its hint says which choice uses it.
 * What a hidden field holds is not read by the server (`termsInput`). The names are matched by
 * their beginning because an underscore in such a class stands for a space.
 */
const hiddenWhen = {
  rate_per_1000: 'group-has-[select[name^=pricing]_option[value=fixed]:checked]/terms:hidden',
  fixed_reward: 'group-has-[select[name^=pricing]_option[value=cpm]:checked]/terms:hidden',
  fee_percent: 'group-has-[select[name^=fee]_option[value=fixed]:checked]/terms:hidden',
  fee_fixed: 'group-has-[select[name^=fee]_option[value^=percent]:checked]/terms:hidden',
  fee_minimum:
    'group-has-[select[name^=fee]_option[value=percent]:checked]/terms:hidden group-has-[select[name^=fee]_option[value=fixed]:checked]/terms:hidden',
} as const;

function Group({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="text-body mb-3 font-bold">{title}</legend>
      {lead ? <p className="text-small -mt-2 max-w-[75ch] text-muted">{lead}</p> : null}
      <div className="grid items-start gap-5 md:grid-cols-2">{children}</div>
    </fieldset>
  );
}

/**
 * The commercial terms, set as a whole: every field is sent every time. The first time it is
 * empty; once terms were saved it holds them and starts closed under the list of what was
 * agreed (`children`).
 */
export function TermsForm({
  campaignId,
  saved,
  defaults,
  today,
  children,
}: {
  campaignId: string;
  /** `termsValuesOf(campaign)`: null until terms were set. */
  saved: Record<TermsField, string> | null;
  /** The agency's current settings, shown as hints and never filled in. */
  defaults: TermsDefaults | null;
  today: string;
  children?: ReactNode;
}) {
  const t = useTranslations('adminCampaignDeal.terms');
  const tc = useTranslations('campaigns');
  const tw = useTranslations('common');
  const [state, formAction] = useActionState(setTermsAction, null);
  const { formError, form, answer, field, keyOf, ticked, refused } = useDealForm(state, saved, shown);
  const currency = tw('currency');
  const optionalLabel = tw('optional');
  const model = (name: (typeof pricingModels)[number]) => tc(`pricing.${name}`);
  const feeType = (name: (typeof feeTypes)[number]) => tc(`fee.${name}`);
  const withDefault = (hint: string, value: string | undefined) => (value === undefined ? hint : `${hint} ${t('defaultNow', { value })}`);

  const body = (
    <form ref={form} action={formAction} noValidate className="group/terms flex min-w-0 flex-col gap-8">
      <input type="hidden" name="campaign_id" value={campaignId} />
      <Group title={t('groups.pricing')}>
        <SelectField
          key={keyOf('pricing_model')}
          {...field('pricing_model')}
          label={tc('terms.pricing_model')}
          placeholder={t('choosePricing')}
          options={pricingModels.map((value) => ({ value, label: model(value) }))}
          className="md:col-span-2 md:max-w-[calc(50%-10px)]"
          required
        />
        <AmountField
          key={keyOf('rate_per_1000')}
          {...field('rate_per_1000')}
          label={tc('terms.rate_per_1000')}
          hint={t('usedWith', { first: model('cpm'), second: model('hybrid') })}
          currency={currency}
          className={hiddenWhen.rate_per_1000}
        />
        <AmountField
          key={keyOf('fixed_reward')}
          {...field('fixed_reward')}
          label={tc('terms.fixed_reward')}
          hint={t('usedWith', { first: model('fixed'), second: model('hybrid') })}
          currency={currency}
          className={hiddenWhen.fixed_reward}
        />
      </Group>

      <Group title={t('groups.budget')}>
        <AmountField key={keyOf('rewards_budget')} {...field('rewards_budget')} label={tc('terms.rewards_budget')} hint={t('budgetHint')} currency={currency} required />
        <SelectField
          key={keyOf('fee_type')}
          {...field('fee_type')}
          label={tc('terms.fee_model')}
          placeholder={t('chooseFee')}
          options={feeTypes.map((value) => ({ value, label: feeType(value) }))}
          required
        />
        <PercentField
          key={keyOf('fee_percent')}
          {...field('fee_percent')}
          label={t('feePercent')}
          hint={t('usedWith', { first: feeType('percent'), second: feeType('percent_min') })}
          className={hiddenWhen.fee_percent}
        />
        <AmountField key={keyOf('fee_fixed')} {...field('fee_fixed')} label={t('feeFixed')} hint={t('usedWithOne', { only: feeType('fixed') })} currency={currency} className={hiddenWhen.fee_fixed} />
        <AmountField
          key={keyOf('fee_minimum')}
          {...field('fee_minimum')}
          label={t('feeMinimum')}
          hint={t('usedWithOne', { only: feeType('percent_min') })}
          currency={currency}
          className={hiddenWhen.fee_minimum}
        />
      </Group>

      <Group title={t('groups.limits')} lead={t('limitsLead')}>
        <WholeNumberField key={keyOf('min_views')} {...field('min_views')} label={tc('terms.min_views')} hint={t('minViewsHint')} required className="md:col-span-2 md:max-w-[calc(50%-10px)]" />
        <AmountField key={keyOf('clip_cap')} {...field('clip_cap')} label={tc('terms.clip_cap')} optionalLabel={optionalLabel} hint={t('clipCapHint')} currency={currency} />
        <AmountField key={keyOf('clipper_cap')} {...field('clipper_cap')} label={tc('terms.clipper_cap')} optionalLabel={optionalLabel} hint={t('clipperCapHint')} currency={currency} />
      </Group>

      <Group title={t('groups.days')}>
        <DayField key={keyOf('starts_on')} {...field('starts_on')} label={tc('terms.starts_at')} required />
        <DayField key={keyOf('ends_on')} {...field('ends_on')} label={tc('terms.ends_at')} min={today} required />
      </Group>

      <Group title={t('groups.review')}>
        <PercentField key={keyOf('review_reserve_pct')} {...field('review_reserve_pct')} label={tc('terms.review_reserve_pct')} hint={t('reserveHint')} required />
        <PercentField
          key={keyOf('close_submissions_pct')}
          {...field('close_submissions_pct')}
          label={tc('terms.close_submissions_pct')}
          hint={withDefault(t('closeHint'), defaults ? `${defaults.close_submissions_pct}%` : undefined)}
          required
        />
        <WholeNumberField
          key={keyOf('earning_window_days')}
          {...field('earning_window_days')}
          label={t('earningWindow')}
          hint={withDefault(t('earningWindowHint'), defaults ? tc('terms.days', { count: defaults.earning_window_days }) : undefined)}
          required
        />
        <WholeNumberField
          key={keyOf('hold_days')}
          {...field('hold_days')}
          label={t('holdDays')}
          hint={withDefault(t('holdHint'), defaults ? tc('terms.days', { count: defaults.hold_days }) : undefined)}
          required
        />
        <div className="md:col-span-2">
          <Check key={`client_can_review:${ticked('client_can_review')}`} name="client_can_review" value="1" label={t('clientCanReview')} hint={t('clientCanReviewHint')} defaultChecked={ticked('client_can_review')} />
        </div>
        <TextAreaField
          key={keyOf('audience_rule')}
          {...field('audience_rule')}
          label={tc('terms.audience_rule')}
          optionalLabel={optionalLabel}
          hint={t('audienceHint')}
          rows={3}
          maxLength={500}
          className="md:col-span-2"
        />
      </Group>

      <div className="flex flex-col items-start gap-3">
        <p className="text-small max-w-[75ch] text-muted">{t('beforeApproval')}</p>
        <SubmitButton pendingLabel={tw('saving')}>{t('save')}</SubmitButton>
      </div>
    </form>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {formError || state?.ok ? (
        <div ref={answer} tabIndex={-1} className="scroll-mt-24">
          {formError ? (
            <Alert tone="no">{formError}</Alert>
          ) : (
            <Alert tone="ok">
              {t.rich('saved', {
                amount: () => (
                  <span className="whitespace-nowrap">
                    <span dir="ltr" className="num">
                      {formatAmount((state?.ok && state.data?.fee_amount) || 0)}
                    </span>{' '}
                    {currency}
                  </span>
                ),
              })}
            </Alert>
          )}
        </div>
      ) : null}
      {children}
      {saved ? (
        // Closed again once a save changed what it holds.
        <Fold key={Object.values(saved).join('|')} summary={t('change')} open={refused}>
          {body}
        </Fold>
      ) : (
        body
      )}
    </div>
  );
}
