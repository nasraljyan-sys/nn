'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { updateProfileAction } from '@/lib/auth/actions';
import { Alert } from '@/components/ui/alert';
import { Field, SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { useFormMessages } from './use-form-messages';

export function ProfileForm({ fullName, locale, phone, saved }: { fullName: string; locale: 'ar' | 'en'; phone: string; saved: boolean }) {
  const t = useTranslations('account');
  const tc = useTranslations('auth.common');
  const [state, action] = useActionState(updateProfileAction, null);
  const { formError, fieldError, valueOf } = useFormMessages(state);
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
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
      <SelectField
        name="locale"
        label={t('language')}
        defaultValue={valueOf('locale', locale)}
        options={[
          { value: 'ar', label: t('languageAr') },
          { value: 'en', label: t('languageEn') },
        ]}
      />
      <div>
        <SubmitButton pendingLabel={tc('pending')}>{t('save')}</SubmitButton>
      </div>
    </form>
  );
}
