'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { removeMemberAction, updateMemberAction } from '@/lib/auth/actions';
import { useFormMessages } from '@/components/auth/use-form-messages';
import { ActionButton } from '@/components/ui/action-button';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Check } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import type { Option } from './invite-form';

/** Changes a member's roles and permissions, or removes them from the team. */
export function MemberEditor({
  membershipId,
  name,
  roles,
  permissions,
  currentRoles,
  currentPermissions,
  multipleRoles,
}: {
  membershipId: string;
  name: string;
  roles: Option[];
  permissions: Option[];
  currentRoles: string[];
  currentPermissions: string[];
  multipleRoles: boolean;
}) {
  const t = useTranslations('team');
  const tc = useTranslations('auth.common');
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateMemberAction, null);
  const { formError, fieldError } = useFormMessages(state);

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)} aria-label={t('editLabel', { name })}>
        {t('edit')}
      </Button>
    );
  }

  return (
    <div className="order-last flex w-full flex-col gap-4 rounded-control bg-paper p-4">
      <form action={action} className="flex flex-col gap-3">
        {formError ? <Alert tone="no">{formError}</Alert> : null}
        {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
        <input type="hidden" name="membership_id" value={membershipId} />
        <div className="grid min-w-0 gap-x-8 gap-y-4 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          <fieldset className="flex flex-col">
            <legend className="text-small font-semibold">{t('roleLegend')}</legend>
            {fieldError('roles') ? <p className="text-small font-semibold text-no-fg">{fieldError('roles')}</p> : null}
            {roles.map((role) => (
              <Check
                key={role.value}
                type={multipleRoles ? 'checkbox' : 'radio'}
                name="roles"
                value={role.value}
                label={role.label}
                hint={role.hint}
                defaultChecked={currentRoles.includes(role.value)}
              />
            ))}
          </fieldset>
          {permissions.length > 0 ? (
            <fieldset className="flex flex-col">
              <legend className="text-small font-semibold">{t('permissionLegend')}</legend>
              {permissions.map((permission) => (
                <Check
                  key={permission.value}
                  name="permissions"
                  value={permission.value}
                  label={permission.label}
                  hint={permission.hint}
                  defaultChecked={currentPermissions.includes(permission.value)}
                />
              ))}
            </fieldset>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <SubmitButton pendingLabel={tc('pending')}>{t('save')}</SubmitButton>
          <Button variant="text" onClick={() => setOpen(false)}>
            {t('close')}
          </Button>
        </div>
      </form>
      <div className="border-t border-line pt-4">
        <ActionButton
          action={removeMemberAction}
          hidden={{ membership_id: membershipId }}
          label={t('remove')}
          pending={tc('pending')}
          variant="danger"
          confirm={{ question: t('removeQuestion', { name }), yes: t('removeYes', { name }), no: t('cancel') }}
        />
      </div>
    </div>
  );
}
