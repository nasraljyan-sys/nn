import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignName } from '@/lib/campaigns/data';
import { upkeep } from '@/lib/campaigns/upkeep';
import { formatDate } from '@/lib/format';
import { formatAmount, formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { holdsList, rewardTotals } from '@/lib/rewards/data';
import { holdShows } from '@/lib/rewards/vocabulary';
import { choiceParam, isUuid, pageParam } from '@/lib/validation/campaigns';
import { Amount } from '@/components/campaigns/amount';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { CampaignLine } from '@/components/clips/campaign-line';
import { HoldChip } from '@/components/rewards/chips';
import { ListedClipRow } from '@/components/rewards/listed-clip-row';
import { Card, StatCard } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'rewards' }, ({ t }) => t('adminRewards.title'));

const cards = ['reserved', 'released', 'reversed', 'uncovered'] as const;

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
  const tp = await getTranslations('panel');
  const tc = await getTranslations('common');

  return (
    <PanelShell context={context} panel="admin" current="rewards">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage.held')}>
        <Amount halalas={totals?.held ?? 0} size="stage" simulated={totals?.is_simulated ?? true} locale={locale} />
        <p className="text-body max-w-[60ch] text-blue-on">{t('stage.lead')}</p>
      </Stage>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 desk:grid-cols-4">
        {cards.map((name) => (
          <StatCard key={name} label={tr(`money.${name}`)} value={formatAmount(totals?.[name] ?? 0)} unit={tc('currency')} chip={totals?.is_simulated === false ? undefined : <SimulatedChip />} />
        ))}
      </div>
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
      {holds.rows.length > 0 ? (
        <Card>
          <ul aria-label={t(`show.${show}`)} className="flex min-w-0 flex-col">
            {holds.rows.map((hold) => (
              <ListedClipRow
                key={hold.hold_id}
                clip={hold}
                locale={locale}
                chips={
                  <div className="text-small flex min-w-0 flex-col items-start gap-1.5">
                    <p className="text-body">
                      <Amount halalas={hold.amount} simulated={hold.is_simulated} locale={locale} />
                    </p>
                    <HoldChip status={hold.status} blocked={hold.blocked} />
                    <p className="text-muted">
                      {hold.released_at !== null
                        ? t('row.releasedOn', { date: formatDate(hold.released_at, locale) })
                        : hold.status === 'held'
                          ? t('row.releaseOn', { date: formatDate(hold.release_at, locale) })
                          : null}
                    </p>
                    <p className="text-muted">{hold.views !== null ? t('row.forViews', { shown: formatCount(hold.views) }) : t('row.fixed')}</p>
                  </div>
                }
              />
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState icon="gift" title={t('empty.title')} body={t('empty.body')} />
      )}
      <Pager pathname="/admin/rewards" query={{ show: shown, campaign: campaignId }} page={page} hasPrevious={holds.hasPrevious} hasNext={holds.hasNext} />
      <p className="text-small text-muted">{t('closing')}</p>
    </PanelShell>
  );
}
