import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { myClipperProfile } from '@/lib/campaigns/people-data';
import { myAccounts } from '@/lib/clips/account-data';
import { formatCount } from '@/lib/money';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { AccountCard } from '@/components/accounts/account-card';
import { AddAccountForm } from '@/components/accounts/add-account-form';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { Card, surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'accounts' }, ({ t }) => t('accounts.mine.title'));

/** The clipper's social accounts and proving that they are theirs. Somebody on hold reads them and may still take an unused one away. */
export default async function ClipperAccountsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper/accounts');
  const standing = context.clipper?.status ?? 'applied';
  const [accounts, applicant, profile] = await Promise.all([
    standing === 'applied' ? [] : myAccounts(),
    standing === 'applied' ? myClipperApplication(context.user_id) : null,
    standing === 'suspended' ? myClipperProfile() : null,
  ]);
  const verified = accounts.filter(({ state }) => state === 'verified').length;
  const stage = verified > 0 ? 'verified' : accounts.some(({ state }) => state === 'waiting') ? 'waiting' : 'none';
  const t = await getTranslations('accounts.mine');

  return (
    <PanelShell context={context} panel="clipper" current="accounts">
      <PageHeader title={t('title')} lead={standing === 'approved' && accounts.length > 0 ? `${t(`stage.${stage}`, { count: verified, shown: formatCount(verified) })}. ${t(`stage.${stage}Lead`)}` : undefined} />
      {standing === 'approved' ? null : <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} reason={profile?.suspension_reason} />}
      <div className={`grid min-w-0 gap-4 md:gap-5 ${standing === 'approved' ? 'desk:grid-cols-[minmax(0,1fr)_360px] desk:items-start' : ''}`}>
        {accounts.length > 0 ? (
          <ul aria-label={t('title')} className={`${surfaceClass} flex flex-col divide-y divide-line-soft`}>
            {accounts.map((account) => (
              <AccountCard key={account.account_id} account={account} standing={standing} locale={locale} />
            ))}
          </ul>
        ) : standing === 'approved' ? (
          <EmptyState icon="link" title={t('empty.title')} body={t('empty.body')} />
        ) : null}
        {standing === 'approved' ? (
          <Card title={t('add.title')} lead={t('add.lead')}>
            <AddAccountForm />
          </Card>
        ) : null}
      </div>
    </PanelShell>
  );
}
