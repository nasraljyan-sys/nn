'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import type { FormState } from '@/lib/errors';
import { submitClipperApplicationAction } from '@/lib/site/actions';
import { platforms } from '@/lib/validation/site';
import { Alert } from '@/components/ui/alert';
import { Check, Field, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { textLinkClass } from '@/components/auth/auth-shell';
import { useFormMessages } from '@/components/auth/use-form-messages';

export interface ApplicationDefaults {
  display_name: string;
  country: string;
  city: string;
  bio: string;
  accounts: Array<{ platform: string; handle: string }>;
  sample_links: string[];
}

const rows = [1, 2, 3] as const;

/** The clipper's application. Sending it again while it is pending corrects it. */
export function ApplicationForm({ defaults, minAge, editing }: { defaults: ApplicationDefaults; minAge: number; editing: boolean }) {
  const t = useTranslations('application');
  const tc = useTranslations('common');
  const tp = useTranslations('platforms');
  const [state, action] = useActionState<FormState, FormData>(submitClipperApplicationAction, null);
  const { formError, fieldError, failure } = useFormMessages(state);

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
    <form action={action} noValidate className="flex flex-col gap-8">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}

      <fieldset className="flex flex-col gap-5">
        <legend className="t-h3 mb-4">{t('about')}</legend>
        <div className="grid gap-5 md:grid-cols-2">
          <Field key={k('display_name', defaults.display_name)} name="display_name" label={t('display_name')} hint={t('displayHint')} required maxLength={80} defaultValue={value('display_name', defaults.display_name)} error={fieldError('display_name')} />
          <Field key={k('country', defaults.country)} name="country" label={t('country')} optionalLabel={tc('optional')} autoComplete="country-name" maxLength={60} defaultValue={value('country', defaults.country)} error={fieldError('country')} />
          <Field key={k('city', defaults.city)} name="city" label={t('city')} optionalLabel={tc('optional')} autoComplete="address-level2" maxLength={60} defaultValue={value('city', defaults.city)} error={fieldError('city')} />
        </div>
        <TextAreaField key={k('bio', defaults.bio)} name="bio" label={t('bio')} optionalLabel={tc('optional')} hint={t('bioHint')} maxLength={600} defaultValue={value('bio', defaults.bio)} error={fieldError('bio')} />
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="t-h3 mb-1">{t('accounts')}</legend>
        <p className="text-small text-muted">{t('accountsLead')}</p>
        {fieldError('accounts') ? <Alert tone="no">{fieldError('accounts')}</Alert> : null}
        {rows.map((n) => {
          const saved = defaults.accounts[n - 1];
          return (
            <div key={n} className="grid gap-5 md:grid-cols-2">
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

      <fieldset className="flex flex-col gap-5">
        <legend className="t-h3 mb-1">{t('samples')}</legend>
        <p className="text-small text-muted">{t('samplesLead')}</p>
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

      <fieldset className="flex flex-col gap-1">
        <legend className="t-h3 mb-2">{t('declarations')}</legend>
        <Check key={k('age', '')} name="age" required defaultChecked={value('age', '') === 'on'} label={t('age', { age: minAge })} error={fieldError('age')} />
        <Check key={k('terms', '')} name="terms" required defaultChecked={value('terms', '') === 'on'} label={t.rich('terms', legal)} error={fieldError('terms')} />
      </fieldset>

      <div>
        <SubmitButton pendingLabel={tc('sending')}>{editing ? t('update') : t('submit')}</SubmitButton>
      </div>
    </form>
  );
}
