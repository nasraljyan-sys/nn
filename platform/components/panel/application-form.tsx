'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import type { FormState } from '@/lib/errors';
import { submitClipperApplicationAction } from '@/lib/site/actions';
import { platforms } from '@/lib/validation/site';
import { ActionBar } from '@/components/ui/action-bar';
import { Alert } from '@/components/ui/alert';
import { surfaceClass } from '@/components/ui/card';
import { Check, Field, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { textLinkClass } from '@/components/auth/auth-shell';
import { useFormMessages } from '@/components/auth/use-form-messages';
import { useFirstError } from '@/components/campaigns/use-answer';

export interface ApplicationDefaults {
  display_name: string;
  country: string;
  city: string;
  bio: string;
  accounts: Array<{ platform: string; handle: string }>;
  sample_links: string[];
}

const rows = [1, 2, 3] as const;
const part = 'flex min-w-0 flex-col gap-4 border-t border-line p-4 first:border-0 md:p-6';

/** The clipper's application. Sending it again while it is pending corrects it. */
export function ApplicationForm({ defaults, minAge, editing }: { defaults: ApplicationDefaults; minAge: number; editing: boolean }) {
  const t = useTranslations('application');
  const tc = useTranslations('common');
  const tp = useTranslations('platforms');
  const [state, action] = useActionState<FormState, FormData>(submitClipperApplicationAction, null);
  const { formError, fieldError, failure } = useFormMessages(state);
  const form = useFirstError(state);

  // After an error the form shows what was typed; otherwise what is saved.
  const value = (name: string, saved: string) => failure?.values?.[name] ?? saved;
  const k = (name: string, saved: string) => `${name}:${value(name, saved)}`;
  const legal = {
    terms: (chunks: React.ReactNode) => (
      <Link href="/terms" className={textLinkClass}>
        {chunks}
      </Link>
    ),
    privacy: (chunks: React.ReactNode) => (
      <Link href="/privacy" className={textLinkClass}>
        {chunks}
      </Link>
    ),
  };

  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4 md:gap-5">
      <div className={surfaceClass}>
        <fieldset className={part}>
          {/* A legend draws itself on the border of its fieldset; floated, it is a line of its own. */}
          <legend className="t-h4 float-start w-full">{t('about')}</legend>
          <div className="grid gap-4 md:grid-cols-2">
            <Field key={k('display_name', defaults.display_name)} name="display_name" label={t('display_name')} hint={t('displayHint')} required maxLength={80} className="md:col-span-2" defaultValue={value('display_name', defaults.display_name)} error={fieldError('display_name')} />
            <Field key={k('country', defaults.country)} name="country" label={t('country')} optionalLabel={tc('optional')} autoComplete="country-name" maxLength={60} defaultValue={value('country', defaults.country)} error={fieldError('country')} />
            <Field key={k('city', defaults.city)} name="city" label={t('city')} optionalLabel={tc('optional')} autoComplete="address-level2" maxLength={60} defaultValue={value('city', defaults.city)} error={fieldError('city')} />
          </div>
          <TextAreaField key={k('bio', defaults.bio)} name="bio" rows={3} label={t('bio')} optionalLabel={tc('optional')} hint={t('bioHint')} maxLength={600} defaultValue={value('bio', defaults.bio)} error={fieldError('bio')} />
        </fieldset>

        <fieldset className={part}>
          <legend className="t-h4 float-start w-full">{t('accounts')}</legend>
          <p className="text-small -mt-3 text-muted">{t('accountsLead')}</p>
          {fieldError('accounts') ? <Alert tone="no">{fieldError('accounts')}</Alert> : null}
          {rows.map((n) => {
            const saved = defaults.accounts[n - 1];
            return (
              <div key={n} className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <SelectField
                  key={k(`platform_${n}`, saved?.platform ?? '')}
                  name={`platform_${n}`}
                  label={`${t('account', { n })} — ${t('platform')}`}
                  optionalLabel={n > 1 ? tc('optional') : undefined}
                  placeholder={t('choosePlatform')}
                  options={platforms.map((platform) => ({ value: platform, label: tp(platform) }))}
                  defaultValue={value(`platform_${n}`, saved?.platform ?? '')}
                  required={n === 1}
                />
                <Field
                  key={k(`handle_${n}`, saved?.handle ?? '')}
                  name={`handle_${n}`}
                  label={`${t('account', { n })} — ${t('handle')}`}
                  optionalLabel={n > 1 ? tc('optional') : undefined}
                  hint={n === 1 ? t('handleHint') : undefined}
                  dir="ltr"
                  className="rtl:[&_input]:text-end"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={61}
                  defaultValue={value(`handle_${n}`, saved?.handle ?? '')}
                  required={n === 1}
                />
              </div>
            );
          })}
        </fieldset>

        <fieldset className={part}>
          <legend className="t-h4 float-start w-full">{t('samples')}</legend>
          <p className="text-small -mt-3 text-muted">{t('samplesLead')}</p>
          {fieldError('sample_links') ? <Alert tone="no">{fieldError('sample_links')}</Alert> : null}
          {rows.map((n) => (
            <Field
              key={k(`sample_${n}`, defaults.sample_links[n - 1] ?? '')}
              name={`sample_${n}`}
              type="url"
              label={t('sample', { n })}
              optionalLabel={n > 1 ? tc('optional') : undefined}
              placeholder="https://"
              defaultValue={value(`sample_${n}`, defaults.sample_links[n - 1] ?? '')}
              required={n === 1}
            />
          ))}
        </fieldset>

        <fieldset className={`${part} gap-1`}>
          <legend className="t-h4 float-start mb-1 w-full">{t('declarations')}</legend>
          <Check key={k('age', '')} name="age" required defaultChecked={value('age', '') === 'on'} label={t('age', { age: minAge })} error={fieldError('age')} />
          <Check key={k('terms', '')} name="terms" required defaultChecked={value('terms', '') === 'on'} label={t.rich('terms', legal)} error={fieldError('terms')} />
        </fieldset>
      </div>

      {/* The answer stands by the button that was pressed, not above the whole form. */}
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
      <ActionBar>
        <SubmitButton pendingLabel={tc('sending')}>{editing ? t('update') : t('submit')}</SubmitButton>
      </ActionBar>
    </form>
  );
}
