'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { assignTicketAction } from '@/lib/support/actions';
import { useAnswer } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** Who on the team answers this ticket. */
export function AssignForm({ ticketId, current, staff }: { ticketId: string; current: string | null; staff: { user_id: string; full_name: string }[] }) {
  const t = useTranslations('support.assign');
  const [state, action] = useActionState(assignTicketAction, null);
  const { formError, fieldError } = useAnswer(state, ['member']);
  const chosen = staff.some((member) => member.user_id === current) ? (current ?? '') : '';
  return (
    <form action={action} noValidate className="flex min-w-0 flex-col gap-3">
      {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="ticket_id" value={ticketId} />
      <div className="flex min-w-0 items-end gap-2">
        <SelectField
          key={chosen}
          name="member"
          label={t('label')}
          placeholder={chosen === '' ? t('nobody') : undefined}
          defaultValue={chosen}
          error={fieldError('member')}
          options={staff.map(({ user_id, full_name }) => ({ value: user_id, label: full_name }))}
          className="min-w-0 flex-1"
        />
        <SubmitButton variant="secondary" pendingLabel={t('saving')} className="shrink-0">
          {t('save')}
        </SubmitButton>
      </div>
    </form>
  );
}
