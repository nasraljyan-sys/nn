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
import { CaseLine } from '@/components/admin-ops/case-line';
import { Filters } from '@/components/admin-ops/filters';
import { Amount } from '@/components/campaigns/amount';
import { Pager } from '@/components/campaigns/pager';
import { CampaignLine } from '@/components/clips/campaign-line';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { FlagChip, SeverityChip } from '@/components/rewards/chips';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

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

  return (
    <PanelShell context={context} panel="admin" current="flags">
      <PageHeader
        title={t('title')}
        chip={counts.high > 0 ? <StatusChip tone="no">{t('high', { count: counts.high, shown: formatCount(counts.high) })}</StatusChip> : undefined}
        lead={
          <>
            {t('lead')} {t('holds')}
          </>
        }
      />
      <Filters
        label={t('filter')}
        pathname="/admin/flags"
        param="show"
        current={shown}
        keep={{ campaign: campaignId }}
        // Counted over every campaign: beside one campaign's list it would mislead.
        options={flagShows.map((value) => ({ value: value === 'open' ? undefined : value, label: t(`show.${value}`), count: value === 'open' && !campaignId ? counts.open : undefined }))}
      />
      {campaign ? <CampaignLine name={campaign} allHref={shown ? `/admin/flags?show=${shown}` : '/admin/flags'} locale={locale} /> : null}
      {flags.rows.length > 0 ? (
        <ul aria-label={t(`show.${show}`)} className={`${surfaceClass} flex flex-col divide-y divide-line-soft`}>
          {flags.rows.map((flag) => (
            <CaseLine
              key={flag.flag_id}
              href={`/admin/flags/${flag.clip_id}`}
              clip={flag}
              locale={locale}
              oneAction
              aside={
                <>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <FlagChip status={flag.status} />
                    <ClipStatusChip status={flag.clip_status} />
                  </span>
                  <p className="text-small">
                    <span className="text-muted">{t('row.atStake')}</span> <Amount halalas={flag.at_stake} simulated={flag.is_simulated && flag.at_stake > 0} locale={locale} />
                  </p>
                </>
              }
              actions={
                <Link href={`/admin/flags/${flag.clip_id}`} className={buttonClass('secondary', 'text-blue-700')}>
                  {t('row.open')}
                  <span className="sr-only"> {flag.clipper_name}</span>
                </Link>
              }
            >
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-body font-semibold">{tr(`signal.${flag.signal}`)}</span>
                <SeverityChip severity={flag.severity} />
              </span>
              <p className="text-label text-muted">
                <bdi>{flag.raised_by_name ?? tr('system')}</bdi> · <time dateTime={flag.created_at}>{formatDateTime(flag.created_at, locale)}</time>
              </p>
            </CaseLine>
          ))}
        </ul>
      ) : (
        <EmptyState icon="flag" title={t(show === 'open' ? 'empty.open' : 'empty.other')} body={t('empty.body')} />
      )}
      <Pager pathname="/admin/flags" query={{ show: shown, campaign: campaignId }} page={page} hasPrevious={flags.hasPrevious} hasNext={flags.hasNext} />
    </PanelShell>
  );
}
