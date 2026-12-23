'use client';

import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { UploadRules } from '@/lib/campaigns/types';
import type { ErrorCode } from '@/lib/errors';
import { formatFileSize, formatPercent } from '@/lib/format';
import { prepareProofAction } from '@/lib/rewards/actions';
import { UploadRow, type UploadState } from '@/components/campaigns/upload-row';
import { answered, objectionTo, sendFile } from '@/components/campaigns/upload-steps';
import { useRefusalText } from '@/components/campaigns/use-refusal-text';
import { FileField } from '@/components/ui/field';

const MB = 1024 * 1024;

/**
 * A proof (of a reading, or of a clip's audience): one picture or recording, sent to private storage as soon as it is
 * chosen. What the form then posts is where it was put (`name="proof"`), never the file; the
 * server looks inside it before the reading is recorded.
 */
export function ProofField({ clipId, rules, error, label, hint }: { clipId: string; rules: UploadRules; error?: string; label?: string; hint?: string }) {
  const t = useTranslations('adminViews.proof');
  const locale = useLocale();
  const reasonOf = useRefusalText();
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<UploadState>('waiting');
  const [percent, setPercent] = useState(0);
  const [reason, setReason] = useState<string>();
  const [path, setPath] = useState('');
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    abort.current?.abort();
    const chosen = event.currentTarget.files?.[0] ?? null;
    setFile(chosen);
    setPath('');
    setPercent(0);
    setReason(undefined);
    if (!chosen) return;
    const refused = (failure: { ok: false; code: ErrorCode; retryAfterSeconds?: number }) => {
      setState('refused');
      setReason(reasonOf(failure));
    };
    const objection = objectionTo(chosen, rules);
    if (objection) return refused({ ok: false, code: objection });
    // A later choice takes over: what this one still answers is then nobody's.
    const control = new AbortController();
    abort.current = control;
    setState('sending');
    const place = await answered(prepareProofAction({ clipId, mime: chosen.type, size: chosen.size }));
    if (control.signal.aborted) return;
    if (!place.ok) return refused(place);
    const sent = await sendFile(place.data.uploadUrl, chosen, { onPercent: setPercent, signal: control.signal });
    if (control.signal.aborted) return;
    if (sent === 'cancelled') return setState('cancelled');
    if (sent !== 'sent') return refused({ ok: false, code: sent });
    setState('added');
    setPath(place.data.path);
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <FileField
        id={`${id}-proof`}
        name="proof_file"
        label={label ?? t('label')}
        hint={hint ?? t('hint', { image: formatFileSize(rules.limits_mb.image * MB, locale), video: formatFileSize(rules.limits_mb.video * MB, locale) })}
        accept={rules.types.join(',')}
        error={path === '' ? error : undefined}
        required
        onChange={(event) => void choose(event)}
      />
      <input type="hidden" name="proof" value={path} />
      <p role="status" className="sr-only">
        {file ? t(state === 'added' ? 'say.sent' : state === 'refused' ? 'say.refused' : 'say.sending') : ''}
      </p>
      {file ? (
        <ul>
          <UploadRow name={file.name} size={formatFileSize(file.size, locale)} state={state} percent={percent} percentText={formatPercent(percent, locale)} reason={reason} />
        </ul>
      ) : null}
    </div>
  );
}
