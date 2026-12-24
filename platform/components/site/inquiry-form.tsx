'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import type { FormState } from '@/lib/errors';
import { contactAction, requestCampaignAction } from '@/lib/site/actions';
import { budgetRanges, platforms } from '@/lib/validation/site';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { Check, ChoiceGroup, Field, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { textLinkClass } from '@/components/auth/auth-shell';
import { useFormMessages } from '@/components/auth/use-form-messages';

/**
 * The two public forms: a campaign request and a message. Errors appear under the field
 * they belong to and what was typed is kept. After sending, the form is replaced by a
 * confirmation that says what happens next, and focus moves to it.
 */
export function InquiryForm({ kind, budget }: { kind: 'campaign' | 'contact'; /** The range chosen before the form opened. */ budget?: string }) {
  const t = useTranslations('site');
  const tc = useTranslations('common');
  const tp = useTranslations('platforms');
  const copy = kind === 'campaign' ? 'joinBrand' : 'contact';
  const [state, action] = useActionState<FormState, FormData>(kind === 'campaign' ? requestCampaignAction : contactAction, null);
  const { formError, fieldError, valueOf } = useFormMessages(state);
  const done = useRef<HTMLDivElement>(null);
  const sent = state?.ok === true;

  useEffect(() => {
    if (sent) done.current?.focus();
  }, [sent]);

  if (sent) {
    return (
      <div ref={done} tabIndex={-1} role="status" className="flex flex-col items-start gap-3 rounded-control">
        <h2 className="t-h2">{t(`${copy}.doneTitle`)}</h2>
        <p className="text-body text-muted">{t(`${copy}.doneBody`)}</p>
        <Link href="/" className={buttonClass('secondary')}>
          {t('joinBrand.doneHome')}
        </Link>
      </div>
    );
  }

  const chosen = valueOf('platforms').split(',');
  // The key makes a field take the typed value back after an error.
  const k = (name: string) => `${name}:${valueOf(name)}`;

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <div className="grid gap-5 md:grid-cols-2">
        <Field key={k('full_name')} name="full_name" label={t('form.full_name')} autoComplete="name" required defaultValue={valueOf('full_name')} error={fieldError('full_name')} />
        <Field key={k('email')} name="email" type="email" label={t('form.email')} autoComplete="email" required defaultValue={valueOf('email')} error={fieldError('email')} />
        <Field key={k('phone')} name="phone" type="tel" label={t('form.phone')} optionalLabel={tc('optional')} hint={t('form.phoneHint')} autoComplete="tel" defaultValue={valueOf('phone')} error={fieldError('phone')} />
        {kind === 'campaign' ? (
          <Field key={k('org_name')} name="org_name" label={t('form.org_name')} autoComplete="organization" required defaultValue={valueOf('org_name')} error={fieldError('org_name')} />
        ) : (
          <Field key={k('subject')} name="subject" label={t('contact.subject')} optionalLabel={tc('optional')} defaultValue={valueOf('subject')} error={fieldError('subject')} />
        )}
      </div>

      {kind === 'campaign' ? (
        <>
          <TextAreaField key={k('goal')} name="goal" label={t('joinBrand.goal')} hint={t('joinBrand.goalHint')} required maxLength={1000} defaultValue={valueOf('goal')} error={fieldError('goal')} />
          <ChoiceGroup name="platforms" legend={t('joinBrand.platforms')} error={fieldError('platforms')}>
            {platforms.map((platform) => (
              <Check key={`${platform}:${chosen.includes(platform)}`} name="platforms" value={platform} label={tp(platform)} defaultChecked={chosen.includes(platform)} />
            ))}
          </ChoiceGroup>
          <div className="grid gap-5 md:grid-cols-2">
            <SelectField
              key={k('budget_range')}
              name="budget_range"
              label={t('joinBrand.budget')}
              optionalLabel={tc('optional')}
              hint={t('joinBrand.budgetHint')}
              placeholder={t('joinBrand.budgetChoose')}
              options={budgetRanges.map((range) => ({ value: range, label: t(`joinBrand.budgets.${range}`) }))}
              defaultValue={valueOf('budget_range', budget)}
              error={fieldError('budget_range')}
            />
            <Field key={k('content_url')} name="content_url" type="url" label={t('joinBrand.content_url')} optionalLabel={tc('optional')} hint={t('joinBrand.contentHint')} placeholder="https://" defaultValue={valueOf('content_url')} error={fieldError('content_url')} />
          </div>
        </>
      ) : (
        <TextAreaField key={k('message')} name="message" label={t('contact.message')} required rows={6} maxLength={2000} defaultValue={valueOf('message')} error={fieldError('message')} />
      )}

      {/* Not for people: see `isTrap` in lib/site/actions.ts. */}
      <div aria-hidden="true" className="sr-only">
        <label>
          {t('form.trap')}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Check
        key={k('consent')}
        name="consent"
        required
        defaultChecked={valueOf('consent') === 'on'}
        error={fieldError('consent')}
        label={t.rich('form.consent', {
          privacy: (chunks) => (
            <Link href="/privacy" className={textLinkClass}>
              {chunks}
            </Link>
          ),
        })}
      />
      <div>
        <SubmitButton pendingLabel={tc('sending')}>{t(`${copy}.submit`)}</SubmitButton>
      </div>
    </form>
  );
}
