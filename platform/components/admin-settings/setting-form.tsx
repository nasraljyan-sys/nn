'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { saveSettingAction } from '@/lib/administration/actions';
import type { SettingKey } from '@/lib/administration/vocabulary';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Field, SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/**
 * One setting, saved on its own: a refusal is about it alone, and the audit log has one entry
 * for each change. `part` names the figure inside a setting that holds several. The row that
 * opens onto the form shows its name, so the label here is for screen readers.
 */
export function SettingForm({
  setting,
  part = '',
  label,
  hint,
  value,
  options,
  limit,
}: {
  setting: SettingKey;
  part?: string;
  label: string;
  hint?: string;
  value: string;
  /** A choice between named values; without it, a figure. */
  options?: { value: string; label: string }[];
  /** A request limit: so many in so many minutes, in place of the one value. */
  limit?: { max: string; window: string };
}) {
  const t = useTranslations('adminSettings.form');
  const [state, action] = useActionState(saveSettingAction, null);
  const { formError, fieldError, failure } = useAnswer(state, ['value']);
  const form = useFirstError(state);
  const id = `setting-${setting}${part ? `-${part}` : ''}`;
  const kept = (name: string, saved: string) => failure?.values?.[name] ?? saved;
  const field = { id, name: 'value', label, hint, error: fieldError('value'), className: 'min-w-0 w-full max-w-80 [&>label]:sr-only' };
  const text = { type: 'text', inputMode: 'decimal' as const, autoComplete: 'off', dir: 'ltr' };

  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-2">
      <input type="hidden" name="key" value={setting} />
      <input type="hidden" name="part" value={part} />
      <div className="flex min-w-0 items-start gap-2">
        {limit ? (
          <fieldset className="min-w-0 flex-1 sm:max-w-96">
            <legend className="sr-only">{label}</legend>
            <div className="grid grid-cols-2 gap-2">
              <Field {...text} key={`max:${kept('max', limit.max)}`} id={`${id}-max`} name="max" label={t('max')} defaultValue={kept('max', limit.max)} error={fieldError('value')} />
              <Field {...text} key={`window:${kept('window', limit.window)}`} id={`${id}-window`} name="window" label={t('window')} defaultValue={kept('window', limit.window)} />
            </div>
          </fieldset>
        ) : options ? (
          <SelectField {...field} key={kept('value', value)} options={options} defaultValue={kept('value', value)} />
        ) : (
          <Field {...field} {...text} key={kept('value', value)} defaultValue={kept('value', value)} />
        )}
        {/* Beside a field with a visible label the button stands on the line of the box. */}
        <SubmitButton pendingLabel={t('saving')} className={`shrink-0 ${limit ? 'mt-7' : ''}`}>
          {t('save')}
          <span className="sr-only"> {label}</span>
        </SubmitButton>
      </div>
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
    </form>
  );
}
