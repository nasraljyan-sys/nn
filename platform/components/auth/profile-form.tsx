'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { updateProfileAction } from '@/lib/auth/actions';
import { Alert } from '@/components/ui/alert';
import { Field, inputClass } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { useFormMessages } from './use-form-messages';

export function ProfileForm({ fullName, locale, phone, saved }: { fullName: string; locale: 'ar' | 'en'; phone: string; saved: boolean }) {
  const t = useTranslations('account');
  const tc = useTranslations('auth.common');
  const [state, action] = useActionState(updateProfileAction, null);
  const { formError, fieldError, valueOf } = useFormMessages(state);
  return (
    <form action={action} noValidate className="flex max-w-[480px] flex-col gap-5">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {saved && !state ? <Alert tone="ok">{t('saved')}</Alert> : null}
      <Field
        key={`n:${valueOf('full_name', fullName)}`}
        name="full_name"
        label={tc('fullName')}
        autoComplete="name"
        defaultValue={valueOf('full_name', fullName)}
        error={fieldError('full_name')}
        required
      />
      <Field
        key={`p:${valueOf('phone', phone)}`}
        name="phone"
        type="tel"
        dir="ltr"
        label={t('phone')}
        hint={t('phoneHint')}
        autoComplete="tel"
        defaultValue={valueOf('phone', phone)}
        error={fieldError('phone')}
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-locale" className="text-small font-semibold">
          {t('language')}
        </label>
        <select id="field-locale" name="locale" defaultValue={valueOf('locale', locale)} className={inputClass}>
          <option value="ar" lang="ar">
            {t('languageAr')}
          </option>
          <option value="en" lang="en">
            {t('languageEn')}
          </option>
        </select>
      </div>
      <div>
        <SubmitButton pendingLabel={tc('pending')}>{t('save')}</SubmitButton>
      </div>
    </form>
  );
}
