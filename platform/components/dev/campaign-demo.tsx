'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ActionFailure, FormState } from '@/lib/errors';
import { formatFileSize, formatPercent } from '@/lib/format';
import { CommandButton } from '@/components/campaigns/command-button';
import { DraftForm, type DraftValues } from '@/components/campaigns/draft-form';
import { LinkForm } from '@/components/campaigns/link-form';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { UploadRow } from '@/components/campaigns/upload-row';

/**
 * The campaign components that act, with stand-in actions: refused the first time, done the
 * second, so that both answers can be seen. Nothing here reaches the server.
 */

const answerOf = (answer: FormState): Promise<FormState> => new Promise((resolve) => setTimeout(resolve, 700, answer));

/** Refuses once, as the server would: with what was typed, so that nothing is lost. */
const once =
  (refusal: Omit<ActionFailure, 'ok' | 'values'>) =>
  (previous: FormState, form: FormData): Promise<FormState> => {
    const values: Record<string, string> = {};
    for (const name of new Set(form.keys())) values[name] = form.getAll(name).join(',');
    return answerOf(previous && !previous.ok ? { ok: true } : { ok: false, ...refusal, values });
  };

const refuseReason = once({ code: 'VALIDATION_FAILED', fields: { reason: 'TOO_SHORT' } });
const refuseBlocked = once({ code: 'SETTLE_BLOCKED', detail: 'clips_in_review,open_appeals' });
const refuseIncomplete = once({ code: 'CAMPAIGN_INCOMPLETE', detail: 'objective,requested_budget,raw_content' });
const refuseLink = once({ code: 'VALIDATION_FAILED', fields: { asset_url: 'INVALID' } });
const refuseDraft = once({ code: 'VALIDATION_FAILED', fields: { title_ar: 'TOO_SHORT', platforms: 'REQUIRED' } });

export function DemoReasonDialogs() {
  const t = useTranslations('gallery.campaigns');
  const tc = useTranslations('common');
  return (
    <div className="flex flex-wrap gap-3">
      <ReasonDialog
        trigger={t('reasonOpen')}
        title={t('reasonTitle')}
        body={<p>{t('reasonBody')}</p>}
        reasonLabel={t('reasonLabel')}
        reasonHint={t('reasonHint')}
        confirm={t('reasonConfirm')}
        pending={t('reasonPending')}
        cancel={tc('cancel')}
        action={refuseReason}
        hidden={{ g_campaign_id: 'demo' }}
      />
      <ReasonDialog
        trigger={t('dangerOpen')}
        tone="danger"
        title={t('dangerTitle')}
        body={<p>{t('dangerBody')}</p>}
        reasonLabel={t('dangerLabel')}
        confirm={t('dangerConfirm')}
        pending={t('dangerPending')}
        cancel={t('dangerCancel')}
        action={refuseBlocked}
        hidden={{ g_campaign_id: 'demo' }}
      />
    </div>
  );
}

export function DemoCommands() {
  const t = useTranslations('gallery.campaigns');
  return (
    <div className="flex flex-wrap items-start gap-3">
      <CommandButton action={refuseIncomplete} hidden={{ g_campaign_id: 'demo' }} label={t('cmdSend')} pending={t('cmdSending')} done={() => t('doneDemo')} />
      <CommandButton
        action={refuseBlocked}
        hidden={{ g_campaign_id: 'demo' }}
        label={t('cmdSettle')}
        pending={t('cmdSettling')}
        variant="secondary"
        confirm={{ question: t('cmdSettleAsk'), yes: t('cmdSettleYes'), no: t('cmdSettleNo') }}
        done={() => t('doneDemo')}
      />
    </div>
  );
}

export function DemoLinkForm() {
  return <LinkForm campaignId="demo" action={refuseLink} />;
}

export function DemoDraftForm({ clients, campaign }: { clients?: { id: string; name: string }[]; campaign?: DraftValues }) {
  const locale = useLocale();
  return <DraftForm mode={campaign ? 'edit' : 'create'} panel="admin" locale={locale} clients={clients} selectedClient={clients?.[0]?.id} campaign={campaign} action={refuseDraft} />;
}

const MB = 1024 * 1024;
const nothing = () => {};

export function DemoUploadRows() {
  const t = useTranslations('errors');
  const locale = useLocale();
  const size = (megabytes: number) => formatFileSize(megabytes * MB, locale);
  return (
    <ul className="flex flex-col">
      <UploadRow name="episode-12.mp4" size={size(1)} state="waiting" onDrop={nothing} />
      <UploadRow name="episode-12-part-2.mov" size={size(412)} state="sending" percent={37} percentText={formatPercent(37, locale)} onCancel={nothing} />
      <UploadRow name="logo.png" size={size(0.4)} state="checking" />
      <UploadRow name="brief.pdf" size={size(1.2)} state="added" />
      <UploadRow name="a-long-name-that-somebody-gave-to-a-file-without-a-single-space-in-it.webp" size={size(3)} state="refused" reason={t('UPLOAD_NOT_FOUND')} onRetry={nothing} onDrop={nothing} />
      <UploadRow name="notes.docx" size={size(0.1)} state="refused" reason={t('FILE_TYPE_NOT_ALLOWED')} onDrop={nothing} />
      <UploadRow name="cover.jpg" size={size(2)} state="cancelled" />
    </ul>
  );
}
