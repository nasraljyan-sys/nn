'use client';

import { useActionState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Fold } from '@/components/campaigns/fold';
import { WholeNumberField } from '@/components/campaigns/number-fields';
import { Alert } from '@/components/ui/alert';
import { AmountField, Check, Field, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { publishInstructionsAction } from '@/lib/campaigns/actions';
import type { InstructionsField } from './deal-values';
import { useDealForm } from './use-deal-form';

const textFields = ['body_ar', 'body_en', 'hashtags', 'disclosure', 'change_note'] as const satisfies readonly InstructionsField[];

/**
 * Publishing a version of the instructions. While the campaign is in review it is the text
 * only, as often as needed; after approval (`prices` given) it is also the one way to change
 * prices and limits, and says what changed (BR-2.12). Versions already published are shown
 * above it (`children`) and are never edited.
 */
export function InstructionsForm({
  campaignId,
  saved,
  versionCount,
  prices,
  joined = false,
  children,
}: {
  campaignId: string;
  /** `instructionsValuesOf(campaign, versions)`: the newest version, to start from. */
  saved: Record<InstructionsField, string>;
  versionCount: number;
  /** After approval: the prices the campaign's pricing model uses. */
  prices?: readonly ('rate_per_1000' | 'fixed_reward')[];
  /** The campaign runs, so clippers may have joined it. */
  joined?: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations('adminCampaignDeal.instructions');
  const tt = useTranslations('campaigns.terms');
  const tc = useTranslations('common');
  const [state, formAction] = useActionState(publishInstructionsAction, null);
  const shown: readonly InstructionsField[] = prices ? [...textFields, ...prices, 'min_views', 'clip_cap', 'clipper_cap'] : textFields;
  const { formError, form, answer, field, keyOf, ticked, refused } = useDealForm(state, saved, shown);
  const currency = tc('currency');
  const optionalLabel = tc('optional');

  const body = (
    <form ref={form} action={formAction} noValidate className="flex min-w-0 flex-col gap-5">
      <input type="hidden" name="campaign_id" value={campaignId} />
      <TextAreaField key={keyOf('body_ar')} {...field('body_ar')} label={t('bodyAr')} hint={t('bodyArHint')} rows={8} dir="rtl" lang="ar" maxLength={8000} required />
      <TextAreaField key={keyOf('body_en')} {...field('body_en')} label={t('bodyEn')} optionalLabel={optionalLabel} hint={t('bodyEnHint')} rows={6} dir="ltr" lang="en" maxLength={8000} />
      <Field key={keyOf('hashtags')} {...field('hashtags')} label={t('hashtags')} optionalLabel={optionalLabel} hint={t('hashtagsHint')} dir="auto" autoComplete="off" />
      <Check key={`disclosure:${ticked('disclosure')}`} name="disclosure" value="1" label={t('disclosure')} hint={t('disclosureHint')} defaultChecked={ticked('disclosure')} />
      {prices ? (
        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="text-body mb-3 font-bold">{t('pricesTitle')}</legend>
          <p className="text-small -mt-2 max-w-[75ch] text-muted">{t('pricesLead')}</p>
          <div className="grid items-start gap-5 md:grid-cols-2">
            {prices.map((name) => (
              <AmountField key={keyOf(name)} {...field(name)} label={tt(name)} currency={currency} required />
            ))}
            <WholeNumberField key={keyOf('min_views')} {...field('min_views')} label={tt('min_views')} required />
            <AmountField key={keyOf('clip_cap')} {...field('clip_cap')} label={tt('clip_cap')} optionalLabel={optionalLabel} hint={t('capHint')} currency={currency} />
            <AmountField key={keyOf('clipper_cap')} {...field('clipper_cap')} label={tt('clipper_cap')} optionalLabel={optionalLabel} hint={t('capHint')} currency={currency} />
          </div>
        </fieldset>
      ) : null}
      {prices || versionCount > 0 ? (
        <TextAreaField
          key={keyOf('change_note')}
          {...field('change_note')}
          label={t('changeNote')}
          {...(prices ? { required: true } : { optionalLabel })}
          hint={t('changeNoteHint')}
          rows={3}
          maxLength={1000}
        />
      ) : null}
      {prices ? (
        <div className="text-small flex max-w-[75ch] flex-col gap-1 rounded-control bg-wait-bg px-4 py-3 text-wait-fg">
          <p className="font-semibold">{t(joined ? 'nextJoined' : 'nextNobody')}</p>
          <p>{t('nextFixed')}</p>
        </div>
      ) : (
        <p className="text-small max-w-[75ch] text-muted">{t('firstNote')}</p>
      )}
      <div>
        <SubmitButton pendingLabel={t('publishing')}>{t('publish', { version: versionCount + 1 })}</SubmitButton>
      </div>
    </form>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {formError || state?.ok ? (
        <div ref={answer} tabIndex={-1} className="scroll-mt-24">
          <Alert tone={formError ? 'no' : 'ok'}>{formError ?? t('published', { version: (state?.ok && state.data?.version) || versionCount })}</Alert>
        </div>
      ) : null}
      {children}
      {versionCount > 0 || prices ? (
        // A new version closes it again.
        <Fold key={versionCount} summary={t('another')} open={refused}>
          {body}
        </Fold>
      ) : (
        body
      )}
    </div>
  );
}
