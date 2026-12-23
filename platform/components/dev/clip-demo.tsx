'use client';

import { useTranslations } from 'next-intl';
import type { FormState } from '@/lib/errors';
import { DecisionDialog } from '@/components/clips/decision-dialog';

/**
 * The decision dialog with stand-in actions: refused the first time, done the second, so that
 * both answers can be seen. Nothing here reaches the server.
 */
const once =
  (fields: Record<string, string>) =>
  (previous: FormState, form: FormData): Promise<FormState> => {
    const values: Record<string, string> = {};
    for (const [name, value] of form) if (typeof value === 'string') values[name] = value;
    const answer: FormState = previous && !previous.ok ? { ok: true } : { ok: false, code: 'VALIDATION_FAILED', fields, values };
    return new Promise((resolve) => setTimeout(resolve, 700, answer));
  };

const refuseBoth = once({ reason_code: 'REQUIRED', review_note: 'TOO_SHORT' });
const refuseNote = once({ review_note: 'TOO_LONG' });
/** Somebody else decided first. */
const refuseState = (previous: FormState, form: FormData): Promise<FormState> =>
  refuseNote(previous, form).then((answer) => (answer && !answer.ok ? { ok: false, code: 'INVALID_STATE', values: answer.values } : answer));

export function DemoDecisionDialogs() {
  const t = useTranslations('gallery.clips');
  const tp = useTranslations('campaignParts');
  const shared = { reasonLabel: t('reason'), reasonPlaceholder: t('reasonChoose'), noteLabel: t('note'), noteHint: t('noteHint'), cancel: tp('goBack'), hidden: { clip_id: 'demo' } };
  return (
    <div className="flex flex-wrap gap-3">
      <DecisionDialog {...shared} trigger={t('noteOpen')} triggerVariant="primary" title={t('noteTitle')} reasons={[]} noteRequired={false} confirm={t('noteOpen')} pending={t('notePending')} action={refuseNote} />
      <DecisionDialog
        {...shared}
        trigger={t('changeOpen')}
        title={t('changeTitle')}
        body={<p>{t('changeBody')}</p>}
        reasons={[
          { code: 'F1', label: t('reasonFixA') },
          { code: 'F2', label: t('reasonFixB') },
        ]}
        confirm={t('changeOpen')}
        pending={t('changePending')}
        action={refuseBoth}
      />
      <DecisionDialog
        {...shared}
        trigger={t('rejectOpen')}
        tone="danger"
        title={t('rejectTitle')}
        body={<p>{t('rejectBody')}</p>}
        reasons={[
          { code: 'R1', label: t('reasonNoA') },
          { code: 'R7', label: t('reasonNoB') },
        ]}
        confirm={t('rejectOpen')}
        pending={t('rejectPending')}
        action={refuseState}
      />
    </div>
  );
}
