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
 * for each change. `part` names the figure inside a setting that holds several.
 */
export function SettingForm({
  setting,
  part = '',
  label,
  hint,
  value,
  options,
  limit,
  last,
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
  /** Who changed it last, and when. */
  last?: string;
}) {
  const t = useTranslations('adminSettings.form');
  const [state, action] = useActionState(saveSettingAction, null);
  const { formError, fieldError, failure } = useAnswer(state, ['value']);
  const form = useFirstError(state);
  const id = `setting-${setting}${part ? `-${part}` : ''}`;
  const kept = (name: string, saved: string) => failure?.values?.[name] ?? saved;
  const note = [hint, last].filter(Boolean).join(' ');
  const field = { id, name: 'value', label, hint: note || undefined, error: fieldError('value'), className: 'min-w-0 flex-1 basis-60' };
  const text = { type: 'text', inputMode: 'decimal' as const, autoComplete: 'off', dir: 'ltr' };

  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-2 border-t border-line-soft pt-4 first:border-0 first:pt-0">
      <input type="hidden" name="key" value={setting} />
      <input type="hidden" name="part" value={part} />
      <div className="flex min-w-0 flex-wrap items-start gap-3">
        {limit ? (
          <fieldset className="flex min-w-0 flex-1 basis-60 flex-col gap-2">
            <legend className="text-small mb-2 font-semibold">{label}</legend>
            <div className="grid gap-3 md:grid-cols-2">
              <Field {...text} key={`max:${kept('max', limit.max)}`} id={`${id}-max`} name="max" label={t('max')} defaultValue={kept('max', limit.max)} error={fieldError('value')} />
              <Field {...text} key={`window:${kept('window', limit.window)}`} id={`${id}-window`} name="window" label={t('window')} defaultValue={kept('window', limit.window)} />
            </div>
          </fieldset>
        ) : options ? (
          <SelectField {...field} key={kept('value', value)} options={options} defaultValue={kept('value', value)} />
        ) : (
          <Field {...field} {...text} key={kept('value', value)} defaultValue={kept('value', value)} />
        )}
        <div className={limit ? 'self-end' : 'pt-[1.9rem]'}>
          <SubmitButton variant="secondary" pendingLabel={t('saving')}>
            {t('save')}
            <span className="sr-only"> {label}</span>
          </SubmitButton>
        </div>
      </div>
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
    </form>
  );
}
