'use client';

import { useActionState, useId } from 'react';
import { useTranslations } from 'next-intl';
import { createClientAction, updateClientAction } from '@/lib/campaigns/people-actions';
import type { ClientRow } from '@/lib/campaigns/types';
import type { FormState } from '@/lib/errors';
import type { Locale } from '@/lib/i18n/routing';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** What the form needs of a saved client. Pass these keys and no others: they travel to the browser. */
export type ClientValues = Pick<ClientRow, 'id' | 'name_ar' | 'name_en' | 'commercial_reg' | 'vat_number' | 'billing_email'>;

const shown = ['name_ar', 'name_en', 'commercial_reg', 'vat_number', 'billing_email'] as const;

/** Figures read left to right, and in Arabic they start where the page's text starts, as the email field does. */
const figure = { dir: 'ltr', autoComplete: 'off', maxLength: 40, className: 'rtl:[&_input]:text-end' } as const;

/**
 * A client's details. Without `client` it creates one and leads to its page; with it, it
 * saves the changes, stays and says so.
 */
export function ClientForm({ locale, client, narrow = false }: { locale: Locale; client?: ClientValues; /** One field a line, for the column beside a list. */ narrow?: boolean }) {
  const t = useTranslations('adminClients.form');
  const tc = useTranslations('common');
  const [state, formAction] = useActionState<FormState, FormData>(client ? updateClientAction : createClientAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, shown);
  const form = useFirstError(state);
  const id = useId();

  /** The key makes a field take the typed value back after an error, and the saved one after a save. */
  const keyOf = (name: (typeof shown)[number]) => `${name}:${valueOf(name, client?.[name] ?? '')}`;
  const field = (name: (typeof shown)[number]) => ({ id: `${id}-${name}`, name, label: t(name), defaultValue: valueOf(name, client?.[name] ?? ''), error: fieldError(name) });
  const optional = { optionalLabel: tc('optional') };

  return (
    <form ref={form} action={formAction} noValidate className="flex min-w-0 flex-col gap-5">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {client ? <input type="hidden" name="org_id" value={client.id} /> : <input type="hidden" name="locale" value={locale} />}
      <div className={`grid gap-5 md:grid-cols-2 ${narrow ? 'desk:grid-cols-1' : ''}`}>
        <Field key={keyOf('name_ar')} {...field('name_ar')} dir="rtl" lang="ar" autoComplete="off" maxLength={160} required />
        <Field key={keyOf('name_en')} {...field('name_en')} {...optional} dir="ltr" lang="en" autoComplete="off" maxLength={160} />
        <Field key={keyOf('commercial_reg')} {...field('commercial_reg')} {...optional} {...figure} />
        <Field key={keyOf('vat_number')} {...field('vat_number')} {...optional} {...figure} />
        <Field key={keyOf('billing_email')} {...field('billing_email')} {...optional} type="email" autoComplete="off" maxLength={254} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton variant={client && narrow ? 'secondary' : 'primary'} pendingLabel={tc('saving')}>{t(client ? 'save' : 'create')}</SubmitButton>
        {client ? (
          <p role="status" className="text-small font-semibold text-ok-fg">
            {state?.ok ? t('saved') : null}
          </p>
        ) : null}
      </div>
    </form>
  );
}
