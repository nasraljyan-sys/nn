'use client';

import { useActionState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { openTicketAction } from '@/lib/support/actions';
import { brandCategories, clipperCategories } from '@/lib/support/vocabulary';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Field, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** Writing to the agency: a clipper for themselves, or a client's team member for the client. */
export function TicketForm({ orgId, compact = false }: { orgId: string | null; /** Stands in a side column on wide screens: one field a line there. */ compact?: boolean }) {
  const t = useTranslations('support.form');
  const tc = useTranslations('support.categories');
  const locale = useLocale();
  const [state, action] = useActionState(openTicketAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['category', 'subject', 'words']);
  const form = useFirstError(state);
  const [category, subject, words] = [valueOf('category'), valueOf('subject'), valueOf('words')];
  const wrong = (name: 'category' | 'subject') => (fieldError(name) ? t(`${name}Error`) : undefined);
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="org_id" value={orgId ?? ''} />
      <div className={`grid gap-4 ${compact ? 'md:max-desk:grid-cols-2' : 'md:grid-cols-2'}`}>
        <SelectField
          key={`c${category}`}
          name="category"
          label={t('category')}
          placeholder={t('choose')}
          defaultValue={category}
          error={wrong('category')}
          required
          options={(orgId === null ? clipperCategories : brandCategories).map((value) => ({ value, label: tc(value) }))}
        />
        <Field key={`s${subject}`} name="subject" label={t('subject')} defaultValue={subject} error={wrong('subject')} maxLength={160} required />
      </div>
      <TextAreaField key={`w${words}`} name="words" label={t('words')} hint={t('wordsHint')} defaultValue={words} error={fieldError('words')} maxLength={4000} rows={5} required />
      <div>
        <SubmitButton pendingLabel={t('sending')}>{t('send')}</SubmitButton>
      </div>
    </form>
  );
}
