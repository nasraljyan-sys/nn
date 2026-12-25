import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignName } from '@/lib/campaigns/data';
import { upkeep } from '@/lib/campaigns/upkeep';
import { platforms } from '@/lib/campaigns/vocabulary';
import { clipCounts, reviewQueue } from '@/lib/clips/data';
import { clipShows } from '@/lib/clips/vocabulary';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { isUuid, pageParam, platformParam } from '@/lib/validation/campaigns';
import { clipShowParam } from '@/lib/validation/clips';
import { FilterBar, Filters } from '@/components/admin-ops/filters';
import { Waited } from '@/components/admin-ops/waited';
import { QueueRow } from '@/components/admin-review/queue-row';
import { CampaignLine } from '@/components/clips/campaign-line';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'review' }, ({ t }) => t('adminReview.queue.title'));

/** The clips submitted to the agency's campaigns: those awaiting a decision, unless another state is asked for. */
export default async function ReviewQueuePage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/review', ['reviewer', 'campaign_manager']);
  await upkeep();
  const show = clipShowParam(query('show') ?? undefined, clipShows) ?? 'waiting';
  const shown = show === 'waiting' ? undefined : show;
  const platform = platformParam(query('platform') ?? undefined);
  const wanted = query('campaign');
  const campaignId = wanted && isUuid(wanted) ? wanted : undefined;
  const page = pageParam(query('page') ?? undefined);
  const [clips, counts, campaign] = await Promise.all([
    reviewQueue({ show, campaignId, platform, page }),
    clipCounts({ side: 'agency', campaignId }),
    campaignId ? campaignName(campaignId) : null,
  ]);
  const waiting = counts?.waiting ?? 0;
  const oldest = show === 'waiting' && page === 1 && platform === undefined ? clips.rows[0] : undefined;
  const narrowed = shown !== undefined || platform !== undefined || campaignId !== undefined || page > 1;
  const t = await getTranslations('adminReview.queue');
  const ts = await getTranslations('clips.show');
  const tn = await getTranslations('platforms');

  return (
    <PanelShell context={context} panel="admin" current="review">
      <PageHeader
        title={t('title')}
        lead={
          waiting > 0 ? (
            <>
              {t('waiting', { count: waiting, shown: formatCount(waiting) })}
              {oldest ? <> {t.rich('oldest', { since: () => <Waited since={oldest.waiting_since} locale={locale} /> })}</> : null}
            </>
          ) : undefined
        }
      />
      <FilterBar>
        <Filters
          label={t('filter.show')}
          pathname="/admin/review"
          param="show"
          current={shown}
          keep={{ platform, campaign: campaignId }}
          options={[...clipShows.filter((value) => value !== 'all'), 'all' as const].map((value) => ({
            value: value === 'waiting' ? undefined : value,
            label: ts(value),
            count: counts ? counts[value === 'all' ? 'total' : value] : undefined,
          }))}
        />
        <Filters
          label={t('filter.platform')}
          pathname="/admin/review"
          param="platform"
          current={platform}
          keep={{ show: shown, campaign: campaignId }}
          options={[{ value: undefined, label: t('filter.allPlatforms') }, ...platforms.map((value) => ({ value, label: tn(value) }))]}
        />
      </FilterBar>
      {campaign ? <CampaignLine name={campaign} allHref={shown ? `/admin/review?show=${shown}` : '/admin/review'} locale={locale} /> : null}
      {clips.rows.length > 0 ? (
        <ul aria-label={t('title')} className={`${surfaceClass} flex flex-col divide-y divide-line-soft overflow-hidden`}>
          {clips.rows.map((clip) => (
            <QueueRow key={clip.clip_id} clip={clip} locale={locale} />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon="review"
          title={t(narrowed ? 'empty.noneTitle' : 'empty.title')}
          body={t(narrowed ? 'empty.noneBody' : 'empty.body')}
          action={
            narrowed ? (
              <Link href="/admin/review" className={buttonClass('secondary')}>
                {t('empty.back')}
              </Link>
            ) : undefined
          }
        />
      )}
      <Pager pathname="/admin/review" query={{ show: shown, platform, campaign: campaignId }} page={page} hasPrevious={clips.hasPrevious} hasNext={clips.hasNext} />
    </PanelShell>
  );
}
