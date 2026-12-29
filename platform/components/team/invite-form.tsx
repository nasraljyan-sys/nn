'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { inviteMemberAction } from '@/lib/auth/actions';
import type { FormState } from '@/lib/errors';
import { useFormMessages } from '@/components/auth/use-form-messages';
import { Alert } from '@/components/ui/alert';
import { Check, Field, inputClass } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

/**
 * Invites a person by email. The result is a one-time link, shown once: until emails are
 * sent by the system (the notifications module), the inviter passes it on themselves.
 */
export function InviteForm({
  orgId,
  roles,
  permissions,
  multipleRoles,
}: {
  orgId: string;
  roles: Option[];
  permissions: Option[];
  multipleRoles: boolean;
}) {
  const t = useTranslations('team');
  const tc = useTranslations('auth.common');
  const [state, action] = useActionState<FormState<{ link: string; email: string }>, FormData>(inviteMemberAction, null);
  const { formError, fieldError, valueOf } = useFormMessages(state);

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok ? (
        <div className="flex flex-col gap-3 rounded-control bg-ok-bg p-4" role="status">
          <p className="text-small font-semibold text-ok-fg">{t.rich('inviteReady', { email: state.data.email, address: (chunks) => <bdi>{chunks}</bdi> })}</p>
          <label htmlFor="invite-link" className="text-label font-semibold text-ok-fg">
            {t('inviteLinkLabel')}
          </label>
          <input
            id="invite-link"
            readOnly
            dir="ltr"
            value={state.data.link}
            onFocus={(event) => event.currentTarget.select()}
            className={inputClass}
          />
          <p className="text-label text-ok-fg">{t('inviteLinkHint')}</p>
        </div>
      ) : null}
      <input type="hidden" name="org_id" value={orgId} />
      <Field
        key={valueOf('email')}
        name="email"
        type="email"
        dir="ltr"
        label={tc('email')}
        autoComplete="off"
        defaultValue={valueOf('email')}
        error={fieldError('email')}
        required
      />
      <div className="grid min-w-0 gap-x-8 gap-y-5 md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
        <fieldset className="flex flex-col">
          <legend className="text-small font-semibold">{t('roleLegend')}</legend>
          {fieldError('roles') ? <p className="text-small font-semibold text-no-fg">{fieldError('roles')}</p> : null}
          {roles.map((role, index) => (
            <Check
              key={role.value}
              type={multipleRoles ? 'checkbox' : 'radio'}
              name="roles"
              value={role.value}
              label={role.label}
              hint={role.hint}
              defaultChecked={!multipleRoles && index === 0}
            />
          ))}
        </fieldset>
        {permissions.length > 0 ? (
          <fieldset className="flex flex-col">
            <legend className="text-small font-semibold">{t('permissionLegend')}</legend>
            {permissions.map((permission) => (
              <Check key={permission.value} name="permissions" value={permission.value} label={permission.label} hint={permission.hint} />
            ))}
          </fieldset>
        ) : null}
      </div>
      <div>
        <SubmitButton pendingLabel={tc('pending')}>{t('inviteSubmit')}</SubmitButton>
      </div>
    </form>
  );
}
