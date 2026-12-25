import { getTranslations } from 'next-intl/server';
import { closeLoginAction, eraseAccountAction } from '@/lib/account/actions';
import { erasureRequests } from '@/lib/account/data';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { panelMetadata } from '@/lib/panel/metadata';
import { textLinkClass } from '@/components/auth/auth-shell';
import { CommandButton } from '@/components/campaigns/command-button';
import { Mark } from '@/components/finance/queue-parts';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { surfaceClass } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'deletions' }, ({ t }) => t('deletions.title'));

const grid = 'desk:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)]';

/** The people who asked to be erased (BR §10). The owner's alone: what is done here cannot be undone. */
export default async function DeletionsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/deletions', []);
  const rows = await erasureRequests();
  const waiting = rows.filter((row) => row.status === 'waiting');
  const done = rows.filter((row) => row.status === 'done');
  const t = await getTranslations('deletions');
  const tt = await getTranslations('team');
  const list = new Intl.ListFormat(locale, { style: 'short', type: 'unit' });

  return (
    <PanelShell context={context} panel="admin" current="deletions">
      <PageHeader title={t('title')} lead={`${t('lead')} ${t('stageLead')}`} />
      <Mark tone="quiet" icon="lock">
        {t('reauth')}{' '}
        <Link href={{ pathname: '/mfa', query: { next: '/admin/deletions' } }} className={textLinkClass}>
          {tt('reauthLink')}
        </Link>
      </Mark>
      <section aria-labelledby="waiting" className={`${surfaceClass} overflow-hidden`}>
        <div className="border-b border-line-soft px-4 py-3 md:px-5">
          <h2 id="waiting" className="t-h4">
            {t('stage', { count: waiting.length })}
          </h2>
        </div>
        {waiting.length > 0 ? (
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {waiting.map((row) => (
              <li key={row.request_id} className={`grid min-w-0 gap-x-6 gap-y-3 px-4 py-4 md:px-5 ${grid}`}>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-body font-semibold [overflow-wrap:anywhere]">
                    <bdi>{row.full_name}</bdi>
                  </span>
                  {row.email !== null ? (
                    <span className="text-label [overflow-wrap:anywhere] text-muted">
                      <bdi dir="ltr">{row.email}</bdi>
                    </span>
                  ) : null}
                </div>
                <div className="text-label flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-muted desk:flex-col desk:items-start">
                  {row.clipper ? <StatusChip tone="mute">{t('clipper')}</StatusChip> : null}
                  {row.clients.length > 0 ? <StatusChip tone="mute">{t('client', { names: list.format(row.clients) })}</StatusChip> : null}
                  <time dateTime={row.requested_at}>{t('askedOn', { when: formatDateTime(row.requested_at, locale) })}</time>
                </div>
                {row.blocks.length > 0 ? (
                  <div className="text-small flex min-w-0 flex-col gap-1">
                    <Mark tone="wait" icon="clock">
                      {t('first')}
                    </Mark>
                    <ul className="list-disc ps-9">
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
          <p className="text-small px-4 py-5 text-muted md:px-5">{t('emptyBody')}</p>
        )}
      </section>
      {done.length > 0 ? (
        <section aria-labelledby="done" className={`${surfaceClass} overflow-hidden`}>
          <div className="border-b border-line-soft px-4 py-3 md:px-5">
            <h2 id="done" className="t-h4">
              {t('done')}
            </h2>
          </div>
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {done.map((row) => (
              <li key={row.request_id} className={`text-small grid min-w-0 gap-x-6 gap-y-2 px-4 py-3 md:px-5 ${grid}`}>
                <p className="font-semibold">{t('account')}</p>
                <p className="text-label text-muted">{row.closed_at !== null ? <time dateTime={row.closed_at}>{t('erasedOn', { when: formatDateTime(row.closed_at, locale) })}</time> : null}</p>
                <div className="flex min-w-0 flex-col items-start gap-2">
                  <StatusChip tone={row.login_closed ? 'ok' : 'wait'}>{t(row.login_closed ? 'loginClosed' : 'loginOpen')}</StatusChip>
                  {row.login_closed ? null : (
                    <>
                      <p className="max-w-[60ch] text-muted">{t('loginBody')}</p>
                      <CommandButton action={closeLoginAction} hidden={{ request_id: row.request_id }} label={t('closeLogin')} pending={t('closing')} variant="secondary" />
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PanelShell>
  );
}
