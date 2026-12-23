import { getTranslations } from 'next-intl/server';
import { closeLoginAction, eraseAccountAction } from '@/lib/account/actions';
import { erasureRequests } from '@/lib/account/data';
import type { ErasureRequest } from '@/lib/account/narrow';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { textLinkClass } from '@/components/auth/auth-shell';
import { CommandButton } from '@/components/campaigns/command-button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'deletions' }, ({ t }) => t('deletions.title'));

/** The people who asked to be erased (BR §10). The owner's alone: what is done here cannot be undone. */
export default async function DeletionsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/deletions', []);
  const rows = await erasureRequests();
  const waiting = rows.filter((row) => row.status === 'waiting');
  const done = rows.filter((row) => row.status === 'done');
  const t = await getTranslations('deletions');
  const tp = await getTranslations('panel');
  const tt = await getTranslations('team');
  const list = new Intl.ListFormat(locale, { style: 'short', type: 'unit' });

  const who = (row: ErasureRequest) => (
    <p className="text-label flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
      {row.clipper ? <StatusChip tone="info">{t('clipper')}</StatusChip> : null}
      {row.clients.length > 0 ? <StatusChip tone="info">{t('client', { names: list.format(row.clients) })}</StatusChip> : null}
      <time dateTime={row.requested_at}>{t('askedOn', { when: formatDateTime(row.requested_at, locale) })}</time>
    </p>
  );

  return (
    <PanelShell context={context} panel="admin" current="deletions">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage', { count: waiting.length })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <p className="text-small text-muted">
        {t('reauth')}{' '}
        <Link href={{ pathname: '/mfa', query: { next: '/admin/deletions' } }} className={textLinkClass}>
          {tt('reauthLink')}
        </Link>
      </p>
      <Card title={t('waiting')}>
        {waiting.length > 0 ? (
          <ul className="flex min-w-0 flex-col">
            {waiting.map((row) => (
              <li key={row.request_id} className="flex min-w-0 flex-col items-start gap-3 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0">
                <div className="flex min-w-0 flex-col gap-1">
                  <bdi className="font-semibold [overflow-wrap:anywhere]">{row.full_name}</bdi>
                  {row.email !== null ? (
                    <bdi dir="ltr" className="text-label text-muted [overflow-wrap:anywhere]">
                      {row.email}
                    </bdi>
                  ) : null}
                </div>
                {who(row)}
                {row.blocks.length > 0 ? (
                  <div className="text-small flex flex-col gap-1">
                    <p className="font-semibold">{t('first')}</p>
                    <ul className="list-disc ps-5">
                      {row.blocks.map((block) => (
                        <li key={block}>{t(`block.${block}`)}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <CommandButton
                    action={eraseAccountAction}
                    hidden={{ request_id: row.request_id }}
                    label={t('erase')}
                    pending={t('erasing')}
                    variant="danger"
                    confirm={{ question: t('eraseAsk', { name: row.full_name }), yes: t('erase'), no: t('cancel') }}
                  />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={t('emptyTitle')} body={t('emptyBody')} />
        )}
      </Card>
      {done.length > 0 ? (
        <Card title={t('done')}>
          <ul className="flex min-w-0 flex-col">
            {done.map((row) => (
              <li key={row.request_id} className="flex min-w-0 flex-col items-start gap-2 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0">
                <p className="text-small flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{t('account')}</span>
                  <StatusChip tone={row.login_closed ? 'ok' : 'wait'}>{t(row.login_closed ? 'loginClosed' : 'loginOpen')}</StatusChip>
                  {row.closed_at !== null ? (
                    <time dateTime={row.closed_at} className="text-label text-muted">
                      {t('erasedOn', { when: formatDateTime(row.closed_at, locale) })}
                    </time>
                  ) : null}
                </p>
                {row.login_closed ? null : (
                  <>
                    <p className="text-small max-w-[60ch] text-muted">{t('loginBody')}</p>
                    <CommandButton action={closeLoginAction} hidden={{ request_id: row.request_id }} label={t('closeLogin')} pending={t('closing')} variant="secondary" />
                  </>
                )}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </PanelShell>
  );
}
