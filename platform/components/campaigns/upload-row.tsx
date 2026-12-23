'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { progressClass } from './percent-bar';

export type UploadState = 'waiting' | 'sending' | 'checking' | 'added' | 'refused' | 'cancelled';

const tones: Record<UploadState, ChipTone> = { waiting: 'mute', sending: 'info', checking: 'info', added: 'ok', refused: 'no', cancelled: 'mute' };

/**
 * One file on its way: its name and size, one state, and what can still be done about it.
 * It only shows; ContentUploader does the work. Its parent is a list.
 */
export function UploadRow({
  name,
  size,
  state,
  percent = 0,
  percentText,
  reason,
  onCancel,
  onRetry,
  onDrop,
}: {
  name: string;
  /** Already written for the reader: "1.2 MB". */
  size: string;
  state: UploadState;
  /** 0 to 100, while `sending`. */
  percent?: number;
  percentText?: string;
  /** The sentence of a refusal. */
  reason?: string;
  onCancel?: () => void;
  onRetry?: () => void;
  onDrop?: () => void;
}) {
  const t = useTranslations('campaignParts.upload');
  // The file's name is part of each button's name: several rows have the same buttons.
  const act = (label: string, run: () => void) => (
    <Button variant="text" onClick={run}>
      {label} <bdi className="sr-only">{name}</bdi>
    </Button>
  );
  return (
    <li className="flex min-w-0 flex-col gap-2 border-b border-line-soft py-3 first:pt-0 last:border-0 last:pb-0">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          <Icon name="file" className="size-5 text-muted" />
          <p className="text-small min-w-0 [overflow-wrap:anywhere]">
            <bdi className="font-semibold">{name}</bdi> <span className="text-label whitespace-nowrap text-muted">{size}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {state === 'sending' && percentText ? <span className="num text-small font-bold">{percentText}</span> : null}
          <StatusChip tone={tones[state]}>{t(`state.${state}`)}</StatusChip>
        </div>
      </div>
      {state === 'sending' ? <progress max={100} value={percent} aria-label={t('progress', { name })} className={progressClass} /> : null}
      {reason ? <p className="text-small font-semibold text-no-fg">{reason}</p> : null}
      {onCancel || onRetry || onDrop ? (
        <div className="-ms-4 flex flex-wrap gap-1">
          {onCancel ? act(t('cancel'), onCancel) : null}
          {onRetry ? act(t('retry'), onRetry) : null}
          {onDrop ? act(t('drop'), onDrop) : null}
        </div>
      ) : null}
    </li>
  );
}
