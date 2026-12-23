'use client';

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { attachUploadAction, prepareUploadAction } from '@/lib/campaigns/content-actions';
import { classOfMime } from '@/lib/campaigns/file-type';
import type { UploadRules } from '@/lib/campaigns/types';
import { assetKinds } from '@/lib/campaigns/vocabulary';
import type { ActionFailure, ErrorCode } from '@/lib/errors';
import { formatFileSize, formatPercent } from '@/lib/format';
import { useRouter } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { useFormMessages } from '@/components/auth/use-form-messages';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FileField, SelectField } from '@/components/ui/field';
import { typeNameOf } from './type-names';
import { UploadRow, type UploadState } from './upload-row';
import { objectionTo, sendFile, titleOf } from './upload-steps';

interface Row {
  id: number;
  file: File;
  kind: string;
  title: string;
  state: UploadState;
  percent: number;
  /** Why it was refused; its sentence is made where it is shown. */
  failure?: ActionFailure;
}

const refusal = (code: ErrorCode): ActionFailure => ({ ok: false, code });

/** Refusals of the attempt rather than of the file: the same file may well go through the next time. */
const worthRetrying: readonly ErrorCode[] = ['UPLOAD_NOT_FOUND', 'INTERNAL', 'UNAUTHENTICATED', 'TOO_MANY_FILES'];

/** A server action does not answer at all when the connection is lost. */
async function answered<T>(call: Promise<T>): Promise<T | ActionFailure> {
  try {
    return await call;
  } catch {
    return refusal('UPLOAD_NOT_FOUND');
  }
}

/** One sentence for a refusal without a form: the field's own when the server names one. */
function useReason() {
  const tErrors = useTranslations('errors');
  const tFields = useTranslations('fieldErrors');
  return useCallback(
    (failure: ActionFailure): string => {
      const named = failure.code === 'VALIDATION_FAILED' ? Object.keys(failure.fields ?? {})[0] : undefined;
      if (named !== undefined && tFields.has(named as Parameters<typeof tFields.has>[0])) return tFields(named as Parameters<typeof tFields>[0]);
      if (failure.code === 'RATE_LIMITED') return tErrors('RATE_LIMITED', { minutes: Math.max(1, Math.ceil((failure.retryAfterSeconds ?? 900) / 60)) });
      return tErrors(failure.code);
    },
    [tErrors, tFields],
  );
}

/**
 * Adds files to a campaign's content. Each file goes straight from the browser to private
 * storage, at an address the server signs for that one file; the server then looks inside
 * it, and only then is it part of the content. One file at a time.
 *
 * `rules` come from `uploadRules()`; `itemsLeft` is `rules.max_items` less what the campaign
 * already holds.
 */
export function ContentUploader({ campaignId, rules, itemsLeft }: { campaignId: string; rules: UploadRules; itemsLeft: number }) {
  const t = useTranslations('campaignParts.upload');
  const tk = useTranslations('campaigns.kind');
  const tc = useTranslations('common');
  const tFields = useTranslations('fieldErrors');
  const locale = useLocale();
  const router = useRouter();
  const reasonOf = useReason();
  const id = useId();

  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState<ActionFailure | null>(null);
  const [wrong, setWrong] = useState<{ kind?: string; files?: string }>({});
  const [said, setSaid] = useState('');
  // Empties the file box and the title once their files are on the list.
  const [round, setRound] = useState(0);
  const { formError: limitText } = useFormMessages(limit);

  // The queue outlives a render, so it reads the rows from here; the state only draws them.
  const queue = useRef<Row[]>([]);
  const running = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const form = useRef<HTMLFormElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const show = useCallback((next: Row[]) => {
    queue.current = next;
    setRows(next);
  }, []);
  const change = useCallback((rowId: number, part: Partial<Row>) => show(queue.current.map((row) => (row.id === rowId ? { ...row, ...part } : row))), [show]);

  // Leaving the page stops what is still being sent: nobody would be left to register it.
  useEffect(() => () => abort.current?.abort(), []);
  // Closing the window in the middle asks first, in the browser's own words.
  useEffect(() => {
    if (!busy) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [busy]);

  /** One file, from its place to the content. False stops the queue. */
  async function upload(row: Row): Promise<boolean> {
    const { file, kind, title } = row;
    const name = file.name;
    const refused = (failure: ActionFailure) => {
      change(row.id, { state: 'refused', failure });
      setSaid(t('say.refused', { name, reason: reasonOf(failure) }));
    };
    const control = new AbortController();
    abort.current = control;
    change(row.id, { state: 'sending', percent: 0, failure: undefined });
    setSaid(t('say.sending', { name }));

    const place = await answered(prepareUploadAction({ campaignId, mime: file.type, size: file.size, kind, title }));
    if (!place.ok) {
      if (place.code === 'RATE_LIMITED') {
        // Not this file's fault: it keeps its turn, and so do the ones after it.
        change(row.id, { state: 'waiting' });
        setLimit(place);
        return false;
      }
      refused(place);
      return true;
    }
    const sent = await sendFile(place.data.uploadUrl, file, { onPercent: (percent) => change(row.id, { percent }), signal: control.signal });
    if (sent === 'cancelled') {
      change(row.id, { state: 'cancelled' });
      setSaid(t('say.cancelled', { name }));
      return true;
    }
    if (sent !== 'sent') {
      refused(refusal(sent));
      return true;
    }
    change(row.id, { state: 'checking' });
    setSaid(t('say.checking', { name }));
    const added = await answered(attachUploadAction({ campaignId, path: place.data.path, kind, title }));
    if (!added.ok) {
      refused(added);
      return true;
    }
    change(row.id, { state: 'added' });
    setSaid(t('say.added', { name }));
    router.refresh();
    return true;
  }

  async function run() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setLimit(null);
    for (let row = queue.current.find((one) => one.state === 'waiting'); row; row = queue.current.find((one) => one.state === 'waiting')) {
      if (!(await upload(row))) break;
    }
    abort.current = null;
    running.current = false;
    setBusy(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const kind = String(data.get('kind') ?? '');
    const typed = String(data.get('title') ?? '');
    const files = data.getAll('files').filter((file): file is File => file instanceof File && file.name !== '');
    const missing = { kind: kind === '' ? tFields('asset_kind') : undefined, files: files.length === 0 ? t('noFile') : undefined };
    setWrong(missing);
    if (missing.kind || missing.files) {
      form.current?.querySelector<HTMLElement>(missing.kind ? 'select' : 'input[type="file"]')?.focus();
      return;
    }
    // What the page counted, less what is already on its way from here.
    let room = itemsLeft - queue.current.filter((row) => ['waiting', 'sending', 'checking'].includes(row.state)).length;
    // The numbers of a shared title count only the files that can go, so none is skipped.
    const count = files.filter((file) => objectionTo(file, rules) === null).length;
    let number = 0;
    const chosen = files.map((file): Row => {
      const own = objectionTo(file, rules);
      const objection = own ?? (room > 0 ? null : 'TOO_MANY_FILES');
      if (objection === null) room -= 1;
      const index = own === null ? number++ : 0;
      return {
        id: nextId.current++,
        file,
        kind,
        title: titleOf(typed, file.name, index, count),
        state: objection === null ? 'waiting' : 'refused',
        percent: 0,
        failure: objection === null ? undefined : refusal(objection),
      };
    });
    const last = chosen.findLast((row) => row.failure);
    if (last?.failure) setSaid(t('say.refused', { name: last.file.name, reason: reasonOf(last.failure) }));
    show([...queue.current.filter((row) => row.state !== 'added' && row.state !== 'cancelled'), ...chosen]);
    setRound((count) => count + 1);
    void run();
  }

  // The pressed button leaves with its row; the list keeps the place of a keyboard user.
  const drop = (rowId: number) => {
    show(queue.current.filter((row) => row.id !== rowId));
    list.current?.focus();
  };
  const retry = (rowId: number) => {
    change(rowId, { state: 'waiting', failure: undefined });
    list.current?.focus();
    void run();
  };

  const accepted = (['video', 'image', 'document'] as const)
    .map((group) => ({ group, types: rules.types.filter((type) => classOfMime(type) === group).map((type) => typeNameOf(type)) }))
    .filter(({ types }) => types.length > 0);
  const waiting = rows.some((row) => row.state === 'waiting');

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h3 className="text-body font-bold">{t('heading')}</h3>
        <div id={`${id}-rules`} className="text-small flex flex-col gap-1 text-muted">
          <p className="font-semibold">{t('accepted')}</p>
          <ul className="flex list-disc flex-col gap-0.5 ps-5">
            {accepted.map(({ group, types }) => (
              <li key={group}>{t(`limits.${group}`, { types: types.join(t('separator')), size: formatFileSize(rules.limits_mb[group] * 1024 * 1024, locale) })}</li>
            ))}
          </ul>
          <p>{itemsLeft > 0 ? t('left', { count: itemsLeft, shown: formatCount(itemsLeft) }) : reasonOf(refusal('TOO_MANY_FILES'))}</p>
          <p>{t('linkAdvice')}</p>
        </div>
      </div>

      {itemsLeft > 0 ? (
        <form ref={form} onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SelectField
              id={`${id}-kind`}
              name="kind"
              label={t('kind')}
              placeholder={t('kindChoose')}
              options={assetKinds.map((kind) => ({ value: kind, label: tk(kind) }))}
              error={wrong.kind}
              required
            />
            <Field key={`title:${round}`} id={`${id}-title`} name="title" label={t('title')} optionalLabel={tc('optional')} hint={t('titleHint')} maxLength={160} />
          </div>
          <FileField key={`files:${round}`} id={`${id}-files`} name="files" label={t('files')} accept={rules.types.join(',')} error={wrong.files} multiple required />
          <div>
            <Button type="submit" variant="secondary">
              {t('submit')}
            </Button>
          </div>
        </form>
      ) : null}

      {limitText ? (
        <div className="flex flex-col items-start gap-2">
          <Alert tone="wait">{limitText}</Alert>
          {waiting ? (
            <Button variant="secondary" onClick={() => void run()}>
              {t('resume')}
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Always on the page, so that what changes in it is read out: each step once, no percentages. */}
      <p role="status" className="sr-only">
        {said}
      </p>

      {rows.length > 0 ? (
        <div ref={list} tabIndex={-1} role="group" aria-label={t('list')} className="flex min-w-0 flex-col gap-3 rounded-control border border-line p-4">
          {busy ? <p className="text-small text-muted">{t('stay')}</p> : null}
          <ul className="flex min-w-0 flex-col">
            {rows.map((row) => {
              const again = row.state === 'refused' && row.failure !== undefined && worthRetrying.includes(row.failure.code);
              return (
                <UploadRow
                  key={row.id}
                  name={row.file.name}
                  size={formatFileSize(row.file.size, locale)}
                  state={row.state}
                  percent={row.percent}
                  percentText={formatPercent(row.percent, locale)}
                  reason={row.failure ? reasonOf(row.failure) : undefined}
                  onCancel={row.state === 'sending' ? () => abort.current?.abort() : undefined}
                  onRetry={again ? () => retry(row.id) : undefined}
                  onDrop={row.state === 'waiting' || row.state === 'refused' ? () => drop(row.id) : undefined}
                />
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
