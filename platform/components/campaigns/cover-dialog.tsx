'use client';

import { useTranslations } from 'next-intl';
import { setCoverAction } from '@/lib/campaigns/content-actions';
import { Field } from '@/components/ui/field';
import { AnswerDialog } from './answer-dialog';

/** Makes a picture of the campaign's content its cover in public. It asks who allowed that, because no picture stands there without a name. */
export function CoverDialog({ campaignId, assetId, allowedBy }: { campaignId: string; assetId: string; /** Who allowed the cover the campaign has now. */ allowedBy: string | null }) {
  const t = useTranslations('campaignParts.cover');
  const tc = useTranslations('common');
  return (
    <AnswerDialog
      trigger={t('set')}
      title={t('title')}
      body={<p>{t('body')}</p>}
      confirm={t('confirm')}
      pending={tc('saving')}
      cancel={tc('cancel')}
      action={setCoverAction}
      hidden={{ campaign_id: campaignId, asset_id: assetId }}
      fields={['cover_allowed_by']}
    >
      {({ id, typed, fieldError }) => (
        <Field
          key={typed('cover_allowed_by')}
          id={`${id}-allowed-by`}
          name="cover_allowed_by"
          label={t('allowedBy')}
          hint={t('allowedByHint')}
          required
          maxLength={120}
          defaultValue={typed('cover_allowed_by') || (allowedBy ?? '')}
          error={fieldError('cover_allowed_by')}
        />
      )}
    </AnswerDialog>
  );
}
