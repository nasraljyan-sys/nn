import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignName } from '@/lib/campaigns/data';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { flagsQueue, openFlagCounts } from '@/lib/rewards/data';
import { flagShows } from '@/lib/rewards/vocabulary';
import { choiceParam, isUuid, pageParam } from '@/lib/validation/campaigns';
import { Amount } from '@/components/campaigns/amount';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { CampaignLine } from '@/components/clips/campaign-line';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { FlagChip, SeverityChip } from '@/components/rewards/chips';
import { ListedClipRow } from '@/components/rewards/listed-clip-row';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'flags' }, ({ t }) => t('adminFlags.title'));

/** The questions raised about clips' numbers, by people and by the system: open ones first, the most serious at the top. */
export default async function FlagsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/flags', ['campaign_manager', 'reviewer']);
  const show = choiceParam(query('show') ?? undefined, flagShows) ?? 'open';
  const shown = show === 'open' ? undefined : show;
  const wanted = query('campaign');
  const campaignId = wanted && isUuid(wanted) ? wanted : undefined;
  const page = pageParam(query('page') ?? undefined);
  const [flags, counts, campaign] = await Promise.all([flagsQueue({ show, campaignId, page }), openFlagCounts(), campaignId ? campaignName(campaignId) : null]);
  const t = await getTranslations('adminFlags');
  const tr = await getTranslations('rewards');
  const tp = await getTranslations('panel');

  return (
    <PanelShell context={context} panel="admin" current="flags">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage.open', { count: counts.open, shown: formatCount(counts.open) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{counts.high > 0 ? t('stage.high', { count: counts.high, shown: formatCount(counts.high) }) : t('stage.lead')}</p>
      </Stage>
      <FilterLinks
        label={t('filter')}
        pathname="/admin/flags"
        param="show"
        current={shown}
        keep={{ campaign: campaignId }}
        options={flagShows.map((value) => ({ value: value === 'open' ? undefined : value, label: t(`show.${value}`) }))}
      />
      {campaign ? <CampaignLine name={campaign} allHref={shown ? `/admin/flags?show=${shown}` : '/admin/flags'} locale={locale} /> : null}
      {flags.rows.length > 0 ? (
        <Card>
          <ul aria-label={t(`show.${show}`)} className="flex min-w-0 flex-col">
            {flags.rows.map((flag) => (
              <ListedClipRow
                key={flag.flag_id}
                clip={flag}
                locale={locale}
                chips={
                  <div className="text-small flex min-w-0 flex-col items-start gap-1.5">
                    <p className="text-body font-semibold">{tr(`signal.${flag.signal}`)}</p>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <FlagChip status={flag.status} />
                      <SeverityChip severity={flag.severity} />
                      <ClipStatusChip status={flag.clip_status} />
                    </span>
                    <p className="text-muted">
                      <bdi>{flag.raised_by_name ?? tr('system')}</bdi> · <time dateTime={flag.created_at}>{formatDateTime(flag.created_at, locale)}</time>
                    </p>
                    <p>
                      {t('row.atStake')} <Amount halalas={flag.at_stake} simulated={flag.is_simulated && flag.at_stake > 0} locale={locale} />
                    </p>
                  </div>
                }
                actions={
                  <Link href={`/admin/flags/${flag.clip_id}`} className={buttonClass(flag.status === 'open' ? 'primary' : 'secondary')}>
                    {t('row.open')}
                    <span className="sr-only"> {flag.clipper_name}</span>
                  </Link>
                }
              />
            ))}
          </ul>
        </Card>
      ) : (
        <EmptyState icon="flag" title={t(show === 'open' ? 'empty.open' : 'empty.other')} body={t('empty.body')} />
      )}
      <Pager pathname="/admin/flags" query={{ show: shown, campaign: campaignId }} page={page} hasPrevious={flags.hasPrevious} hasNext={flags.hasNext} />
    </PanelShell>
  );
}
