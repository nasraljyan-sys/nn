import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { accountsQueue } from '@/lib/clips/account-data';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { CheckRow } from '@/components/accounts/check-row';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

/** The database gives this many waiting accounts at most, the oldest first. */
const MOST_ACCOUNTS = 200;

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'accounts' }, ({ t }) => t('accounts.queue.title'));

/**
 * Accounts whose owner says the code is in their bio. A person opens the profile and looks:
 * the server never does (SECURITY-PLAN §3.4).
 */
export default async function AccountChecksPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/accounts', ['reviewer', 'community']);
  const accounts = await accountsQueue();
  const cut = accounts.length >= MOST_ACCOUNTS;
  const t = await getTranslations('accounts.queue');
  const tp = await getTranslations('panel');
  return (
    <PanelShell context={context} panel="admin" current="accounts">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={cut ? t('stage.many', { shown: formatCount(MOST_ACCOUNTS) }) : t('stage.waiting', { count: accounts.length, shown: formatCount(accounts.length) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(accounts.length > 0 ? 'stage.lead' : 'stage.none')}</p>
      </Stage>
      {accounts.length > 0 ? (
        <>
          <Card title={t('how.title')}>
            <ol className="text-body flex list-decimal flex-col gap-1 ps-5">
              <li>{t('how.open')}</li>
              <li>{t('how.look')}</li>
              <li>{t('how.decide')}</li>
            </ol>
          </Card>
          <Card title={t('list')}>
            <ul className="flex min-w-0 flex-col">
              {accounts.map((account) => (
                <CheckRow key={account.account_id} account={account} locale={locale} />
              ))}
            </ul>
          </Card>
        </>
      ) : (
        <EmptyState icon="link" title={t('empty.title')} body={t('empty.body')} />
      )}
    </PanelShell>
  );
}
