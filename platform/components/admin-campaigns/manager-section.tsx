'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { assignManagerAction } from '@/lib/administration/actions';
import { useAnswer } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** Who looks after the campaign, and handing it to another campaign manager. */
export function ManagerSection({ campaignId, current, managers }: { campaignId: string; current: string | null; managers: { user_id: string; full_name: string }[] }) {
  const t = useTranslations('adminCampaigns.page.manager');
  const [state, action] = useActionState(assignManagerAction, null);
  const { formError, fieldError } = useAnswer(state, ['manager']);
  // Somebody who has left the team is no longer among those to choose from.
  const chosen = managers.some((manager) => manager.user_id === current) ? (current ?? '') : '';
  return (
    <Card title={t('title')} lead={t('lead')}>
      <form action={action} noValidate className="flex min-w-0 flex-col gap-4">
        {state?.ok ? <Alert tone="ok">{t('saved')}</Alert> : null}
        {formError ? <Alert tone="no">{formError}</Alert> : null}
        <input type="hidden" name="campaign_id" value={campaignId} />
        <SelectField
          key={chosen}
          name="manager"
          label={t('label')}
          placeholder={chosen === '' ? t('none') : undefined}
          defaultValue={chosen}
          error={fieldError('manager')}
          options={managers.map(({ user_id, full_name }) => ({ value: user_id, label: full_name }))}
        />
        <div>
          <SubmitButton variant="secondary" pendingLabel={t('saving')}>
            {t('save')}
          </SubmitButton>
        </div>
      </form>
    </Card>
  );
}
