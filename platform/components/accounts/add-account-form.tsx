'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { platforms } from '@/lib/campaigns/vocabulary';
import { addAccountAction } from '@/lib/clips/account-actions';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Check, Field, SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** Adding an account. Nothing is verified by it: the card that appears says how. */
export function AddAccountForm() {
  const t = useTranslations('accounts.mine.add');
  const tc = useTranslations('clips.consent');
  const tn = useTranslations('platforms');
  const [state, action] = useActionState(addAccountAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['platform', 'handle', 'account_consent']);
  const form = useFirstError(state);
  const platform = valueOf('platform');
  const handle = valueOf('handle');
  const agreed = valueOf('account_consent') !== '';
  return (
    <form ref={form} action={action} noValidate className="flex flex-col gap-4">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok ? <Alert tone="ok">{t('done')}</Alert> : null}
      <div className="grid gap-4 md:max-desk:grid-cols-2">
        <SelectField
          key={`platform:${platform}`}
          name="platform"
          label={t('platform')}
          placeholder={t('platformChoose')}
          options={platforms.map((value) => ({ value, label: tn(value) }))}
          required
          defaultValue={platform}
          error={fieldError('platform')}
        />
        <Field
          key={`handle:${handle}`}
          type="text"
          dir="ltr"
          className="rtl:[&_input]:text-end"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          name="handle"
          label={t('handle')}
          hint={t('handleHint')}
          required
          defaultValue={handle}
          error={fieldError('handle')}
        />
      </div>
      <Check key={`consent:${agreed}`} name="account_consent" value="on" required defaultChecked={agreed} label={tc('label')} hint={tc('draft')} error={fieldError('account_consent')} />
      <div>
        <SubmitButton pendingLabel={t('pending')}>{t('submit')}</SubmitButton>
      </div>
    </form>
  );
}
