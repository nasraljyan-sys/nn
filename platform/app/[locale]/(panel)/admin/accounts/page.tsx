import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { accountsQueue } from '@/lib/clips/account-data';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { SideHead } from '@/components/admin-ops/side-head';
import { CheckRow } from '@/components/accounts/check-row';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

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
  return (
    <PanelShell context={context} panel="admin" current="accounts">
      <PageHeader
        title={t('title')}
        lead={
          accounts.length > 0 ? (
            <>
              {t('lead')} {cut ? t('many', { shown: formatCount(MOST_ACCOUNTS) }) : t('waiting', { count: accounts.length, shown: formatCount(accounts.length) })}
            </>
          ) : (
            t('lead')
          )
        }
      />
      {accounts.length > 0 ? (
        <div className="grid min-w-0 gap-5 desk:grid-cols-[minmax(0,1fr)_260px] desk:items-start">
          <section aria-label={t('list')} className="min-w-0 desk:order-first">
            <h2 className="sr-only">{t('list')}</h2>
            <ul className={`${surfaceClass} flex flex-col divide-y divide-line-soft`}>
              {accounts.map((account) => (
                <CheckRow key={account.account_id} account={account} locale={locale} />
              ))}
            </ul>
          </section>
          <section className="flex min-w-0 flex-col max-desk:order-first">
            <SideHead title={t('how.title')} />
            <ol className="text-small flex flex-col divide-y divide-line-soft border-t border-line">
              {(['open', 'look', 'decide'] as const).map((step, index) => (
                <li key={step} className="flex gap-3 py-2.5">
                  <span aria-hidden="true" className="num font-extrabold text-muted">
                    {index + 1}
                  </span>
                  {t(`how.${step}`)}
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : (
        <EmptyState icon="link" title={t('empty.title')} body={t('empty.body')} />
      )}
    </PanelShell>
  );
}
