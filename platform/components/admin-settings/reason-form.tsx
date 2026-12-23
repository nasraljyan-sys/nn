'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { saveReasonAction } from '@/lib/administration/actions';
import type { ReasonCode } from '@/lib/clips/types';
import { reasonKinds } from '@/lib/clips/vocabulary';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Check, Field, SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** A reason a review may give: changing one, or adding one when `reason` is missing. */
export function ReasonForm({ reason, nextSort }: { reason?: ReasonCode; nextSort: number }) {
  const t = useTranslations('adminSettings.reasons');
  const [state, action] = useActionState(saveReasonAction, null);
  const { formError, fieldError, failure } = useAnswer(state, ['code', 'label_ar', 'label_en']);
  const form = useFirstError(state);
  const id = `reason-${reason?.code ?? 'new'}`;
  const field = (name: 'code' | 'kind' | 'label_ar' | 'label_en', saved: string) => {
    const value = failure?.values?.[name] ?? saved;
    return { id: `${id}-${name}`, name, label: t(name), defaultValue: value, error: fieldError(name), key: `${name}:${value}` };
  };
  const { key: codeKey, ...code } = field('code', '');
  const { key: kindKey, ...kind } = field('kind', reason?.kind ?? 'reject');
  const { key: arKey, ...ar } = field('label_ar', reason?.label_ar ?? '');
  const { key: enKey, ...en } = field('label_en', reason?.label_en ?? '');
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {reason ? <input type="hidden" name="code" value={reason.code} /> : null}
      <input type="hidden" name="sort" value={reason?.sort ?? nextSort} />
      <div className="grid gap-4 md:grid-cols-2">
        {reason ? null : <Field key={codeKey} {...code} hint={t('codeHint')} dir="ltr" maxLength={3} required />}
        <SelectField key={kindKey} {...kind} options={reasonKinds.map((value) => ({ value, label: t(`kinds.${value}`) }))} />
        <Field key={arKey} {...ar} dir="rtl" lang="ar" maxLength={120} required />
        <Field key={enKey} {...en} dir="ltr" lang="en" maxLength={120} required />
      </div>
      <Check name="active" label={t('active')} hint={t('activeHint')} defaultChecked={reason?.active ?? true} />
      <div>
        <SubmitButton variant="secondary" pendingLabel={t('saving')}>
          {t(reason ? 'save' : 'add')}
        </SubmitButton>
      </div>
    </form>
  );
}
