import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDate } from '@/lib/format';
import { listInquiries, type Inquiry } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { updateInquiryAction } from '@/lib/site/actions';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { TextAreaField } from '@/components/ui/field';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { SubmitButton } from '@/components/ui/submit-button';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

const statusTone: Record<Inquiry['status'], ChipTone> = {
  new: 'wait',
  in_progress: 'info',
  closed: 'mute',
};

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'requests' }, ({ t }) => t('requests.title'));

/**
 * Campaign requests and messages sent from the public site. The people who follow them
 * up — the owner, campaign managers and community — see them here and record the outcome.
 */
export default async function AdminRequestsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/requests', ['campaign_manager', 'community']);
  const t = await getTranslations('requests');
  const tp = await getTranslations('panel');
  const ts = await getTranslations('status');
  const tc = await getTranslations('common');
  const tPlatforms = (await getTranslations('platforms')) as unknown as (key: string) => string;
  const tBudgets = (await getTranslations('site.joinBrand.budgets')) as unknown as (key: string) => string;
  const list = new Intl.ListFormat(locale, { style: 'short', type: 'unit' });
  const rows = await listInquiries();
  const waiting = rows.filter((row) => row.status === 'new').length;

  const detail = (label: string, value: React.ReactNode) => (
    <div className="flex flex-wrap gap-x-2">
      <dt className="text-label font-semibold text-muted">{label}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere]">{typeof value === 'string' ? <bdi>{value}</bdi> : value}</dd>
    </div>
  );

  return (
    <PanelShell context={context} panel="admin" current="requests">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stageTitle', { count: waiting })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <Card>
        <DataTable
          caption={t('caption')}
          rows={rows}
          rowKey={(row) => row.id}
          tableFrom="desk"
          empty={
            <EmptyState
              title={t('emptyTitle')}
              body={t('emptyBody')}
              action={
                <Link href="/join/advertiser" className={buttonClass('secondary')}>
                  {t('emptyAction')}
                </Link>
              }
            />
          }
          columns={[
            {
              key: 'from',
              header: t('from'),
              cell: (row) => (
                <span className="flex min-w-[12rem] flex-col items-start gap-0.5 text-start">
                  <bdi className="font-semibold">{row.full_name}</bdi>
                  {row.org_name ? <bdi className="text-label text-muted">{row.org_name}</bdi> : null}
                  <a href={`mailto:${row.email}`} dir="ltr" className="text-label font-semibold text-blue-700 underline underline-offset-4 [overflow-wrap:anywhere]">
                    {row.email}
                  </a>
                  {row.phone ? (
                    <bdi dir="ltr" className="num text-label text-muted">
                      {row.phone}
                    </bdi>
                  ) : null}
                </span>
              ),
            },
            {
              key: 'details',
              header: t('details'),
              cell: (row) => (
                <dl className="flex max-w-[44ch] flex-col items-start gap-1 text-start">
                  <div>
                    <dt className="sr-only">{t('kind')}</dt>
                    <dd>
                      <StatusChip tone="info">{t(`kinds.${row.kind}`)}</StatusChip>
                    </dd>
                  </div>
                  {row.details.goal ? detail(t('goal'), row.details.goal) : null}
                  {row.details.subject ? detail(t('subject'), row.details.subject) : null}
                  {row.details.message ? detail(t('message'), row.details.message) : null}
                  {row.details.platforms?.length ? detail(t('platforms'), list.format(row.details.platforms.map((p) => tPlatforms(p)))) : null}
                  {row.details.budget_range ? detail(t('budget'), tBudgets(row.details.budget_range)) : null}
                  {row.details.content_url
                    ? detail(
                        t('link'),
                        <a
                          href={row.details.content_url}
                          rel="noopener noreferrer nofollow"
                          target="_blank"
                          dir="ltr"
                          className="font-semibold text-blue-700 underline underline-offset-4"
                        >
                          {row.details.content_url}
                        </a>,
                      )
                    : null}
                  {row.note ? detail(t('note'), row.note) : null}
                </dl>
              ),
            },
            {
              key: 'status',
              header: t('status'),
              cell: (row) => (
                <span className="flex flex-col items-end gap-1 desk:items-start">
                  <StatusChip tone={statusTone[row.status]}>{ts(row.status)}</StatusChip>
                  <span className="text-label whitespace-nowrap text-muted">
                    {t('received')} {formatDate(row.created_at, locale)}
                  </span>
                </span>
              ),
            },
            {
              key: 'actions',
              header: t('actions'),
              cell: (row, view) => (
                <span className="flex flex-wrap justify-end gap-2 desk:justify-start">
                  {row.status === 'new' ? (
                    <form action={updateInquiryAction}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="status" value="in_progress" />
                      <SubmitButton variant="secondary" pendingLabel={tc('saving')}>
                        {t('start')}
                      </SubmitButton>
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
                      <TextAreaField id={`note-${view}-${row.id}`} name="note" label={t('noteLabel')} optionalLabel={tc('optional')} maxLength={2000} rows={3} />
                    </ConfirmDialog>
                  )}
                </span>
              ),
            },
          ]}
        />
      </Card>
    </PanelShell>
  );
}
