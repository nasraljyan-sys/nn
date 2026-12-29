import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import type { Inquiry } from '@/lib/panel/data';
import { updateInquiryAction } from '@/lib/site/actions';
import { surfaceClass } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { TextAreaField } from '@/components/ui/field';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { SubmitButton } from '@/components/ui/submit-button';

const statusTone: Record<Inquiry['status'], ChipTone> = {
  new: 'wait',
  in_progress: 'info',
  closed: 'mute',
};

/**
 * What came from the public site, one after the other: who wrote and how to reach them, what
 * they want, and where it stands with what can be done. One drawing for every width: a table
 * to whoever listens to it, an inbox to whoever looks.
 */
export async function RequestInbox({ rows, locale }: { rows: Inquiry[]; locale: Locale }) {
  const t = await getTranslations('requests');
  const ts = await getTranslations('status');
  const tc = await getTranslations('common');
  const tPlatforms = (await getTranslations('platforms')) as unknown as (key: string) => string;
  const tBudgets = (await getTranslations('site.joinBrand.budgets')) as unknown as (key: string) => string;
  const list = new Intl.ListFormat(locale, { style: 'short', type: 'unit' });

  /** What was sent beside the words themselves: a label and its value, one after the other in a line. */
  const detail = (label: string, value: ReactNode) => (
    <div className="flex min-w-0 gap-x-1.5">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 font-medium [overflow-wrap:anywhere]">{typeof value === 'string' ? <bdi>{value}</bdi> : value}</dd>
    </div>
  );

  return (
    <div role="table" aria-label={t('caption')} className={`flex flex-col divide-y divide-line-soft ${surfaceClass}`}>
      <div role="row" className="sr-only">
        {(['from', 'details', 'actions'] as const).map((name) => (
          <span key={name} role="columnheader">
            {t(name)}
          </span>
        ))}
      </div>
      {rows.map((row) => {
        const { goal, subject, message, platforms, budget_range: budget, content_url: url } = row.details;
        return (
          <div
            key={row.id}
            role="row"
            className="grid min-w-0 gap-x-6 gap-y-3 px-4 py-4 md:grid-cols-[15.5rem_minmax(0,1fr)] md:px-5 desk:grid-cols-[15.5rem_minmax(0,1fr)_11rem]"
          >
            <div role="rowheader" className="flex min-w-0 flex-col items-start">
              <bdi className="text-body font-bold [overflow-wrap:anywhere]">{row.full_name}</bdi>
              {row.org_name ? <bdi className="text-small [overflow-wrap:anywhere] text-muted">{row.org_name}</bdi> : null}
              <a
                href={`mailto:${row.email}`}
                className="text-label inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 [overflow-wrap:anywhere] hover:underline md:min-h-6"
              >
                <bdi dir="ltr">{row.email}</bdi>
              </a>
              {row.phone ? (
                <bdi dir="ltr" className="num text-label text-muted">
                  {row.phone}
                </bdi>
              ) : null}
            </div>
            <div role="cell" className="flex min-w-0 flex-col gap-1.5">
              <p className="text-micro font-semibold text-muted">{t(`kinds.${row.kind}`)}</p>
              {subject || goal || message ? (
                <dl className="flex min-w-0 flex-col gap-1.5">
                  {subject ? (
                    <div>
                      <dt className="sr-only">{t('subject')}</dt>
                      <dd className="text-body font-semibold [overflow-wrap:anywhere]">
                        <bdi>{subject}</bdi>
                      </dd>
                    </div>
                  ) : null}
                  {goal ? (
                    <div>
                      <dt className="sr-only">{t('goal')}</dt>
                      <dd className="text-body font-medium [overflow-wrap:anywhere] whitespace-pre-line">
                        <bdi>{goal}</bdi>
                      </dd>
                    </div>
                  ) : null}
                  {message ? (
                    <div>
                      <dt className="sr-only">{t('message')}</dt>
                      <dd className="text-small max-w-[75ch] [overflow-wrap:anywhere] whitespace-pre-line">
                        <bdi>{message}</bdi>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
              {platforms?.length || budget || url ? (
                <dl className="text-label flex min-w-0 flex-wrap gap-x-5 gap-y-1">
                  {platforms?.length ? detail(t('platforms'), list.format(platforms.map((p) => tPlatforms(p)))) : null}
                  {budget ? detail(t('budget'), tBudgets(budget)) : null}
                  {url
                    ? detail(
                        t('link'),
                        <a href={url} rel="noopener noreferrer nofollow" target="_blank" className="font-semibold text-blue-700 underline underline-offset-4">
                          <bdi dir="ltr">{url}</bdi>
                        </a>,
                      )
                    : null}
                </dl>
              ) : null}
              {row.note ? (
                <dl className="text-small flex min-w-0 flex-wrap gap-x-1.5 border-s-2 border-line ps-3">
                  <dt className="text-muted">{t('note')}:</dt>
                  <dd className="min-w-0 [overflow-wrap:anywhere] whitespace-pre-line">
                    <bdi>{row.note}</bdi>
                  </dd>
                </dl>
              ) : null}
            </div>
            <div role="cell" className="flex min-w-0 flex-wrap items-center justify-between gap-3 md:col-start-2 desk:col-start-3 desk:flex-col desk:items-end desk:justify-start">
              <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 desk:flex-col desk:items-end">
                <StatusChip tone={statusTone[row.status]}>{ts(row.status)}</StatusChip>
                <span className="text-micro whitespace-nowrap text-muted">
                  {t('received')} {formatDate(row.created_at, locale)}
                </span>
              </span>
              <span className="flex flex-wrap gap-2 desk:justify-end">
                {row.status === 'new' ? (
                  <form action={updateInquiryAction}>
                    <input type="hidden" name="id" value={row.id} />
                    <input type="hidden" name="status" value="in_progress" />
                    <SubmitButton pendingLabel={tc('saving')}>{t('start')}</SubmitButton>
                  </form>
                ) : null}
                {row.status === 'closed' ? (
                  <form action={updateInquiryAction}>
                    <input type="hidden" name="id" value={row.id} />
                    <input type="hidden" name="status" value="new" />
                    <SubmitButton variant="secondary" pendingLabel={tc('saving')}>
                      {t('reopen')}
                    </SubmitButton>
                  </form>
                ) : (
                  <ConfirmDialog
                    trigger={t('closeIt')}
                    title={t('closeTitle', { name: row.full_name })}
                    confirm={t('closeIt')}
                    pending={tc('saving')}
                    cancel={tc('cancel')}
                    action={updateInquiryAction}
                    fields={{ id: row.id, status: 'closed' }}
                  >
                    <p>{t('closeBody')}</p>
                    <TextAreaField id={`note-${row.id}`} name="note" label={t('noteLabel')} optionalLabel={tc('optional')} maxLength={2000} rows={3} />
                  </ConfirmDialog>
                )}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
