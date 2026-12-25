'use client';

import { useActionState, useId } from 'react';
import { useTranslations } from 'next-intl';
import { addLinkAction } from '@/lib/campaigns/content-actions';
import { assetKinds } from '@/lib/campaigns/vocabulary';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { Field, SelectField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { useAnswer, useFirstError } from './use-answer';

/**
 * Adds a link to a campaign's content: footage that lives elsewhere, or is too long to
 * upload. It empties itself once the link was added and keeps what was typed otherwise.
 */
export function LinkForm({ campaignId, action = addLinkAction }: { campaignId: string; /** The gallery gives its own. */ action?: (state: FormState, form: FormData) => Promise<FormState> }) {
  const t = useTranslations('campaignParts');
  const tk = useTranslations('campaigns.kind');
  const tc = useTranslations('common');
  const [state, formAction] = useActionState(action, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['asset_url', 'asset_kind', 'asset_title']);
  const form = useFirstError(state);
  // The uploader beside it has fields of the same names.
  const id = useId();
  const field = (name: string) => ({ id: `${id}-${name}`, name, defaultValue: valueOf(name), error: fieldError(name) });

  return (
    <form ref={form} action={formAction} noValidate className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-body font-bold">{t('link.heading')}</h3>
        <p className="text-small text-muted">{t('link.lead')}</p>
      </div>
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok ? <Alert tone="ok">{t('link.added')}</Alert> : null}
      <input type="hidden" name="campaign_id" value={campaignId} />
      <Field key={`url:${valueOf('asset_url')}`} {...field('asset_url')} type="url" label={t('link.url')} placeholder="https://" maxLength={500} required />
      <div className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
        <SelectField
          key={`kind:${valueOf('asset_kind')}`}
          {...field('asset_kind')}
          label={t('upload.kind')}
          placeholder={t('upload.kindChoose')}
          options={assetKinds.map((kind) => ({ value: kind, label: tk(kind) }))}
          required
        />
        <Field key={`title:${valueOf('asset_title')}`} {...field('asset_title')} label={t('upload.title')} optionalLabel={tc('optional')} hint={t('link.titleHint')} maxLength={160} />
      </div>
      <div>
        <SubmitButton variant="secondary" pendingLabel={t('link.pending')}>
          {t('link.submit')}
        </SubmitButton>
      </div>
    </form>
  );
}
