'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { resetTemplateAction, saveTemplateAction } from '@/lib/notices/actions';
import type { Channel, EventKind, OwnText } from '@/lib/notices/vocabulary';
import { CommandButton } from '@/components/campaigns/command-button';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Check, Field, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

const shown = ['subject_ar', 'subject_en', 'body_ar', 'body_en'] as const;
type Name = (typeof shown)[number];

/** The owner's own words for one event on one channel; without them the built-in words stand. */
export function TemplateForm({ kind, channel, hasCode, own }: { kind: EventKind; channel: Channel; hasCode: boolean; own: OwnText | null }) {
  const t = useTranslations('noticeTexts.form');
  const [state, action] = useActionState(saveTemplateAction, null);
  const { formError, fieldError, valueOf, failure } = useAnswer(state, shown);
  const form = useFirstError(state);
  const value = (name: Name) => valueOf(name, own?.[name] ?? '');
  const field = (name: Name) => ({
    id: `${channel}-${name}`,
    name,
    label: t(name),
    defaultValue: value(name),
    error: fieldError(name) ? t(name.startsWith('subject') ? 'subjectError' : 'bodyError') : undefined,
  });
  const email = channel === 'email';
  const active = failure?.values ? failure.values.active === 'on' : (own?.active ?? true);
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
        {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
        {formError ? <Alert tone="no">{formError}</Alert> : null}
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="channel" value={channel} />
        {hasCode ? <p className="text-small text-muted">{t('code', { mark: '{code}' })}</p> : null}
        <div className="grid gap-4 md:grid-cols-2">
          <Field key={`sa${value('subject_ar')}`} {...field('subject_ar')} dir="rtl" lang="ar" maxLength={160} required />
          <Field key={`se${value('subject_en')}`} {...field('subject_en')} optionalLabel={t('optional')} dir="ltr" lang="en" maxLength={160} />
          <TextAreaField key={`ba${value('body_ar')}`} {...field('body_ar')} optionalLabel={email ? undefined : t('optional')} dir="rtl" lang="ar" maxLength={1000} rows={3} required={email} />
          <TextAreaField key={`be${value('body_en')}`} {...field('body_en')} optionalLabel={t('optional')} dir="ltr" lang="en" maxLength={1000} rows={3} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line-soft pt-3">
          <Check key={String(active)} name="active" label={t('active')} hint={t(email ? 'activeEmail' : 'activeInApp')} defaultChecked={active} />
          <SubmitButton pendingLabel={t('saving')} className="max-sm:w-full">
            {t('save')}
          </SubmitButton>
        </div>
      </form>
      {own ? (
        <CommandButton
          action={resetTemplateAction}
          hidden={{ kind, channel }}
          label={t(email ? 'removeEmail' : 'reset')}
          pending={t('saving')}
          variant="text"
          confirm={{ question: t(email ? 'removeEmailAsk' : 'resetAsk'), yes: t('resetYes'), no: t('resetNo') }}
        />
      ) : null}
    </div>
  );
}
