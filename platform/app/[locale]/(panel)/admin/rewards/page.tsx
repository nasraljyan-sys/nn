import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignName } from '@/lib/campaigns/data';
import { upkeep } from '@/lib/campaigns/upkeep';
import { panelMetadata } from '@/lib/panel/metadata';
import { holdsList, rewardTotals } from '@/lib/rewards/data';
import { holdShows } from '@/lib/rewards/vocabulary';
import { choiceParam, isUuid, pageParam } from '@/lib/validation/campaigns';
import { Amount } from '@/components/campaigns/amount';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { CampaignLine } from '@/components/clips/campaign-line';
import { HoldRow, holdGrid } from '@/components/finance/hold-row';
import { QueueHead } from '@/components/finance/queue-parts';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Facts } from '@/components/ui/facts';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'rewards' }, ({ t }) => t('adminRewards.title'));

const figures = ['reserved', 'released', 'reversed', 'uncovered'] as const;

/** What clips have earned, for finance: on hold, available and taken back. Nothing here moves money. */
export default async function RewardsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/rewards', ['finance']);
  await upkeep();
  const show = choiceParam(query('show') ?? undefined, holdShows) ?? 'held';
  const shown = show === 'held' ? undefined : show;
  const wanted = query('campaign');
  const campaignId = wanted && isUuid(wanted) ? wanted : undefined;
  const page = pageParam(query('page') ?? undefined);
  const [holds, totals, campaign] = await Promise.all([holdsList({ show, campaignId, page }), rewardTotals(), campaignId ? campaignName(campaignId) : null]);
  const t = await getTranslations('adminRewards');
  const tr = await getTranslations('rewards');

  return (
    <PanelShell context={context} panel="admin" current="rewards">
      <PageHeader title={t('title')} lead={t('lead')} />
      <section aria-label={t('totals')} className={`${surfaceClass} grid gap-x-8 gap-y-5 p-4 md:p-5 desk:grid-cols-[minmax(0,300px)_minmax(0,1fr)] desk:items-center`}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-label font-medium text-muted">{tr('money.held')}</p>
          <Amount halalas={totals?.held ?? 0} size="stat" simulated={totals?.is_simulated ?? true} locale={locale} />
          <p className="text-micro text-muted">{t('heldNote')}</p>
        </div>
        <div className="border-t border-line-soft pt-4 desk:border-s desk:border-t-0 desk:ps-8 desk:pt-0">
          <Facts columns={4} items={figures.map((name) => ({ label: tr(`money.${name}`), value: <Amount halalas={totals?.[name] ?? 0} locale={locale} /> }))} />
        </div>
      </section>
      <FilterLinks
        label={t('filter')}
        pathname="/admin/rewards"
        param="show"
        current={shown}
        keep={{ campaign: campaignId }}
        options={holdShows.map((value) => ({ value: value === 'held' ? undefined : value, label: t(`show.${value}`) }))}
      />
      {campaign ? <CampaignLine name={campaign} allHref={shown ? `/admin/rewards?show=${shown}` : '/admin/rewards'} locale={locale} /> : null}
      {show === 'due' ? <p className="text-small text-muted">{t('dueNote')}</p> : null}
      <div className={`${surfaceClass} overflow-hidden`}>
        {holds.rows.length > 0 ? (
          <>
            <QueueHead className={holdGrid} names={['', t('columns.clip'), t('columns.for'), t('columns.amount'), t('columns.state')]} />
            <ul aria-label={t(`show.${show}`)} className="flex min-w-0 flex-col">
              {holds.rows.map((hold) => (
                <HoldRow key={hold.hold_id} hold={hold} locale={locale} />
              ))}
            </ul>
          </>
        ) : (
          <EmptyState icon="gift" title={t('empty.title')} body={t('empty.body')} />
        )}
      </div>
      <Pager pathname="/admin/rewards" query={{ show: shown, campaign: campaignId }} page={page} hasPrevious={holds.hasPrevious} hasNext={holds.hasNext} />
      <p className="text-small text-muted">{t('closing')}</p>
    </PanelShell>
  );
}
