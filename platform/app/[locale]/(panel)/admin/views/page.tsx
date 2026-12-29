import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { campaignName } from '@/lib/campaigns/data';
import { upkeep } from '@/lib/campaigns/upkeep';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { clipsDueReading, connectedPlatforms, readingCounts, readingsQueue } from '@/lib/rewards/data';
import type { DueClip, QueuedReading } from '@/lib/rewards/narrow';
import { readingShows } from '@/lib/rewards/vocabulary';
import { choiceParam, isUuid, pageParam } from '@/lib/validation/campaigns';
import { CaseLine } from '@/components/admin-ops/case-line';
import { Filters } from '@/components/admin-ops/filters';
import { ReadingActions } from '@/components/admin-views/reading-actions';
import { Pager } from '@/components/campaigns/pager';
import { CampaignLine } from '@/components/clips/campaign-line';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { TimeLeft } from '@/components/clips/time-left';
import { ReadingChip } from '@/components/rewards/chips';
import { ReadingFigure } from '@/components/rewards/reading-figure';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'views' }, ({ t }) => t('adminViews.title'));

/** Readings of views: those entered and waiting for a second person, and the clips whose views still count. */
export default async function ViewsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/views', ['reviewer']);
  await upkeep();
  const show = choiceParam(query('show') ?? undefined, readingShows) ?? 'waiting';
  const shown = show === 'waiting' ? undefined : show;
  const wanted = query('campaign');
  const campaignId = wanted && isUuid(wanted) ? wanted : undefined;
  const page = pageParam(query('page') ?? undefined);
  const [due, readings, counts, campaign, connected] = await Promise.all([
    show === 'due' ? clipsDueReading({ campaignId, page }) : null,
    show === 'due' ? null : readingsQueue({ show, campaignId, page }),
    readingCounts(),
    campaignId ? campaignName(campaignId) : null,
    connectedPlatforms(),
  ]);
  const list = due ?? readings ?? { rows: [], hasPrevious: false, hasNext: false };
  const reviewer = agencyHas(context, ['reviewer']);
  const t = await getTranslations('adminViews');
  const names = await getTranslations('platforms');

  const readingRow = (row: QueuedReading) => (
    <CaseLine
      key={row.snapshot_id}
      href={`/admin/views/${row.clip_id}`}
      clip={row}
      locale={locale}
      aside={
        <>
          <span className="flex flex-wrap items-center gap-1.5">
            <ReadingChip status={row.status} counted={row.counted} />
            {row.status === 'recorded' && !row.in_window ? <StatusChip tone="mute">{t('row.late')}</StatusChip> : null}
          </span>
          <p className="text-small text-muted">{row.approved_views > 0 ? t('row.approvedNow', { shown: formatCount(row.approved_views) }) : t('row.noneYet')}</p>
          {row.decided_at !== null ? (
            <p className="text-label text-muted">{t.rich('row.decided', { name: () => <bdi>{row.decided_by_name ?? '—'}</bdi>, when: formatDateTime(row.decided_at, locale) })}</p>
          ) : null}
          {row.note ? (
            <p className="text-small max-w-[48ch] [overflow-wrap:anywhere]">
              <bdi>{row.note}</bdi>
            </p>
          ) : null}
        </>
      }
      actions={
        <>
          <ReadingActions reading={row} clipStatus={row.clip_status} reviewer={reviewer} />
          <Link href={`/admin/views/${row.clip_id}`} className={buttonClass('text', 'text-small -ms-4')}>
            {t('row.open')}
            <span className="sr-only"> {row.clipper_name}</span>
          </Link>
        </>
      }
    >
      <ReadingFigure reading={row} locale={locale} />
    </CaseLine>
  );
  const dueRow = (row: DueClip) => (
    <CaseLine
      key={row.clip_id}
      href={`/admin/views/${row.clip_id}`}
      clip={row}
      locale={locale}
      oneAction
      aside={
        <>
          <span className="flex flex-wrap items-center gap-1.5">
            <ClipStatusChip status={row.status} />
            {row.waiting_readings > 0 ? <StatusChip tone="wait">{t('row.hasWaiting', { count: row.waiting_readings, shown: formatCount(row.waiting_readings) })}</StatusChip> : null}
          </span>
          <p className="text-label text-muted">
            {t('row.windowEnds')} <TimeLeft until={row.window_ends_at} locale={locale} />
          </p>
        </>
      }
      actions={
        <Link href={`/admin/views/${row.clip_id}#enter`} className={buttonClass('secondary', 'text-blue-700')}>
          {t('row.enter')}
          <span className="sr-only"> {row.clipper_name}</span>
        </Link>
      }
    >
      <p className="text-body font-semibold">{row.approved_reading_at !== null ? t('row.approvedNow', { shown: formatCount(row.approved_views) }) : t('row.noneYet')}</p>
      {row.approved_reading_at !== null ? <p className="text-label text-muted">{t('row.readAt', { when: formatDateTime(row.approved_reading_at, locale) })}</p> : null}
      <p className="text-label text-muted">{row.last_recorded_at !== null ? t('row.lastEntered', { when: formatDateTime(row.last_recorded_at, locale) }) : t('row.neverEntered')}</p>
    </CaseLine>
  );

  return (
    <PanelShell context={context} panel="admin" current="views">
      <PageHeader title={t('title')} lead={t('lead')} />
      <div className="flex min-w-0 flex-col gap-x-6 gap-y-1 lg:flex-row lg:items-center lg:justify-between">
        <Filters
          label={t('filter')}
          pathname="/admin/views"
          param="show"
          current={shown}
          keep={{ campaign: campaignId }}
          options={readingShows.map((value) => ({
            value: value === 'waiting' ? undefined : value,
            label: t(`show.${value}`),
            // Counted over every campaign: beside one campaign's list they would mislead.
            count: counts && !campaignId && (value === 'waiting' || value === 'due') ? counts[value] : undefined,
          }))}
        />
        <section aria-label={t('sync.title')} className="text-label flex min-w-0 flex-col text-muted">
          {connected.length === 0 ? <p>{t('sync.none')}</p> : null}
          {connected.map((row) => (
            <p key={row.platform}>
              <strong>{t('sync.on', { platform: names(row.platform) })}</strong>{' '}
              {row.last_ok_at !== null ? t('sync.last', { when: formatDateTime(row.last_ok_at, locale) }) : t('sync.never')}{' '}
              {row.failing > 0 ? t('sync.failing', { count: row.failing, shown: formatCount(row.failing) }) : null}
            </p>
          ))}
        </section>
      </div>
      {campaign ? <CampaignLine name={campaign} allHref={shown ? `/admin/views?show=${shown}` : '/admin/views'} locale={locale} /> : null}
      {list.rows.length > 0 ? (
        <ul aria-label={t(`show.${show}`)} className={`${surfaceClass} flex flex-col divide-y divide-line-soft`}>
          {due ? due.rows.map(dueRow) : readings?.rows.map(readingRow)}
        </ul>
      ) : (
        <EmptyState
          icon="eye"
          title={t(`empty.${show}`)}
          body={t(show === 'due' ? 'empty.dueBody' : 'empty.body')}
          action={
            show === 'waiting' ? (
              <Link href="/admin/views?show=due" className={buttonClass('secondary')}>
                {t('empty.toDue')}
              </Link>
            ) : undefined
          }
        />
      )}
      <Pager pathname="/admin/views" query={{ show: shown, campaign: campaignId }} page={page} hasPrevious={list.hasPrevious} hasNext={list.hasNext} />
    </PanelShell>
  );
}
