import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipperCampaigns } from '@/lib/campaigns/data';
import { clipCounts, clipDetail, myClips } from '@/lib/clips/data';
import { myWithdrawals } from '@/lib/finance/data';
import { formatDate } from '@/lib/format';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { clipFigures, clipperOverview } from '@/lib/results/data';
import { CampaignCard } from '@/components/clipper-campaigns/campaign-card';
import { ClipLine } from '@/components/clipper-clips/clip-line';
import { NeedsYou } from '@/components/clipper-clips/needs-you';
import { Amount } from '@/components/campaigns/amount';
import { TotalViews } from '@/components/results/figures';
import { ViewsChart } from '@/components/results/views-chart';
import { EarnedBar, EarnedFigure } from '@/components/rewards/earned-bar';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Rail } from '@/components/ui/rail';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: '' }, ({ t }) => t('panel.clipper.home.title'));

const more = 'text-small inline-flex min-h-11 items-center gap-1 rounded-control px-2 font-semibold whitespace-nowrap text-blue-700 hover:bg-blue-100';

/** Until they are accepted, where the application stands; afterwards their money, what waits for them, the open campaigns and their latest clips. */
export default async function ClipperHomePage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper');
  const t = await getTranslations('panel');
  const status = context.clipper?.status ?? 'applied';

  if (status === 'applied') {
    const { application } = await myClipperApplication(context.user_id);
    const sent = application?.status === 'pending';
    const rejected = application?.status === 'rejected';
    return (
      <PanelShell context={context} panel="clipper" current="">
        <PageHeader title={t('greeting', { name: context.full_name ?? '' })} />
        <Stage titleAs="h2" title={rejected ? t('clipper.home.rejectedTitle') : sent ? t('clipper.status.applied') : t('clipper.sections.application.nav')}>
          <p className="text-body max-w-[60ch] text-muted">{rejected ? t('clipper.home.rejectedBody') : sent ? t('clipper.statusLead.applied') : t('clipper.home.needApplication')}</p>
          <ol className="my-2 grid max-w-[720px] grid-cols-3 gap-2">
            {(['apply', 'decision', 'start'] as const).map((step, index) => {
              const at = sent ? 1 : 0;
              return (
                <li key={step} aria-current={index === at ? 'step' : undefined} className="flex flex-col gap-1.5">
                  <span aria-hidden="true" className={`h-1.5 rounded-full ${index <= at ? 'bg-blue-600' : 'bg-line'}`} />
                  <span className={`text-small ${index === at ? 'font-semibold' : 'text-muted'}`}>{t(`clipper.home.steps.${step}`)}</span>
                </li>
              );
            })}
          </ol>
          <div>
            <Link href="/clipper/application" className={buttonClass()}>
              {rejected ? t('clipper.home.viewApplication') : sent ? t('clipper.home.editApplication') : t('clipper.home.completeApplication')}
            </Link>
          </div>
        </Stage>
      </PanelShell>
    );
  }

  const approved = status === 'approved';
  const [overview, wallet, counts, clips, campaigns] = await Promise.all([
    clipperOverview(),
    myWithdrawals(),
    clipCounts({ side: 'clipper' }),
    myClips({ show: 'all', page: 1 }),
    approved ? clipperCampaigns({ page: 1 }) : null,
  ]);
  // Without either there is no figure to show; a zero would be read as one.
  if (!overview || !wallet) throw new Error('the wallet did not answer a clipper');
  const fixes = counts?.needs_changes ?? 0;
  const latest = clips.rows.slice(0, 5);
  const [figures, toFix] = await Promise.all([clipFigures('clipper', latest), fixes > 0 ? myClips({ show: 'needs_changes', page: 1 }) : null]);
  const [nearest] = [...(toFix?.rows ?? [])].sort((a, b) => (a.fix_deadline ?? '9').localeCompare(b.fix_deadline ?? '9'));
  const asked = nearest ? await clipDetail(nearest.clip_id) : null;
  const { is_simulated: simulated } = overview;
  const { paid } = wallet;
  const open = (campaigns?.rows ?? []).filter((campaign) => campaign.status === 'active').slice(0, 8);
  const now = new Date();
  const th = await getTranslations('results.home');
  const te = await getTranslations('results.earnings');
  const beside = nearest ? (
    <NeedsYou clip={nearest} detail={asked} others={fixes - 1} locale={locale} />
  ) : overview.recent.some((clip) => clip.figure !== null) ? (
    <ViewsChart title={th('chart')} clips={overview.recent.map((clip) => ({ ...clip, name: locale === 'en' && clip.campaign_title_en ? clip.campaign_title_en : clip.campaign_title_ar }))} locale={locale} />
  ) : null;

  return (
    <PanelShell context={context} panel="clipper" current="">
      <PageHeader
        title={t('greeting', { name: context.full_name ?? '' })}
        lead={approved ? undefined : t(`clipper.statusLead.${status}`)}
        chip={approved ? undefined : <StatusChip tone="no">{t(`clipper.status.${status}`)}</StatusChip>}
        action={
          approved && latest.length > 0 ? (
            <Link href="/clipper/clips/submit" className={buttonClass()}>
              <Icon name="plus" className="size-[18px]" />
              {th('submit')}
            </Link>
          ) : undefined
        }
      />

      <section className={`${surfaceClass} grid ${beside ? 'desk:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]' : ''}`}>
        <div className="flex min-w-0 flex-col justify-between gap-5 p-4 md:p-6">
          <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-3 md:gap-x-6">
            <div className="flex flex-1 basis-40 flex-col gap-1.5">
              <h2 className="text-label flex items-center gap-2 font-semibold text-muted">
                <span aria-hidden="true" className="size-2.5 rounded-[3px] bg-blue-600" />
                {th('available')}
              </h2>
              <p>
                <Amount halalas={overview.available} simulated={simulated} size="stage" locale={locale} />
              </p>
            </div>
            {/* Quieter while there is nothing to take out: the page has other things to ask for then. */}
            <Link href="/clipper/withdrawals" className={buttonClass(overview.available > 0 ? 'primary' : 'secondary', 'min-w-24')}>
              {th('withdraw')}
            </Link>
          </div>
          <EarnedBar
            parts={[
              { kind: 'available', halalas: overview.available },
              { kind: 'pending', halalas: overview.pending },
              { kind: 'withdrawing', halalas: overview.withdrawing },
              { kind: 'paid', halalas: paid },
            ]}
          />
          <dl className="grid grid-cols-2 gap-x-5 gap-y-4 md:grid-cols-4">
            <EarnedFigure kind="pending" label={th('pending')} note={overview.pending > 0 && overview.next_release_at !== null ? th('pendingNext', { date: formatDate(overview.next_release_at, locale) }) : undefined}>
              <Amount halalas={overview.pending} locale={locale} />
            </EarnedFigure>
            <EarnedFigure kind="withdrawing" label={th('withdrawing')}>
              <Amount halalas={overview.withdrawing} locale={locale} />
            </EarnedFigure>
            <EarnedFigure kind="paid" label={th('paid')} note={overview.paid_month > 0 ? te.rich('paidMonth', { amount: () => <Amount key="month" halalas={overview.paid_month} locale={locale} /> }) : undefined}>
              <Amount halalas={paid} locale={locale} />
            </EarnedFigure>
            <EarnedFigure label={th('total')}>
              <Amount halalas={overview.available + overview.pending + overview.withdrawing + paid} locale={locale} />
            </EarnedFigure>
          </dl>
          <div className="-mb-2 flex flex-wrap items-center justify-between gap-x-6 border-t border-line-soft pt-2">
            {overview.reserved > 0 ? (
              <p className="text-label text-muted">
                {te('reserved')}{' '}
                <span className="font-semibold text-ink">
                  <Amount halalas={overview.reserved} locale={locale} />
                </span>{' '}
                · {te('reservedNote')}
              </p>
            ) : null}
            <Link href="/clipper/earnings" className={`${more} -ms-2`}>
              {te('log')}
              <Icon name="arrow" flip className="size-4" />
            </Link>
          </div>
        </div>
        {beside ? <div className="flex min-w-0 flex-col justify-end border-t border-line p-4 md:p-6 desk:border-s desk:border-t-0">{beside}</div> : null}
      </section>

      {approved && open.length > 0 ? (
        <section className="min-w-0">
          <Rail
            label={th('campaigns')}
            previousLabel={th('previous')}
            nextLabel={th('next')}
            title={<h2 className="t-h3">{th('campaigns')}</h2>}
            action={
              <Link href="/clipper/campaigns" className={more}>
                {th('allCampaigns')}
                <Icon name="arrow" flip className="size-4" />
              </Link>
            }
          >
            {open.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} standing={status} now={now} locale={locale} level={3} className="w-[min(78vw,300px)] md:max-w-[564px] md:flex-1 md:basis-[270px]" />
            ))}
          </Rail>
        </section>
      ) : approved ? (
        <p className="text-body text-muted">{th('noCampaigns')}</p>
      ) : null}

      {latest.length > 0 ? (
        <section className={`${surfaceClass} flex min-w-0 flex-col`}>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-b border-line px-4 py-3 md:px-5">
            <h2 className="t-h4 me-auto">{th('recent')}</h2>
            {overview.views.clips > 0 ? (
              <div className="max-md:order-3 max-md:basis-full">
                <TotalViews total={overview.views} locale={locale} />
              </div>
            ) : null}
            <Link href="/clipper/clips" className={`${more} -me-2`}>
              {th('allClips')}
              <Icon name="arrow" flip className="size-4" />
            </Link>
          </div>
          <ul aria-label={th('recent')} className="flex min-w-0 flex-col divide-y divide-line-soft px-4 md:px-5">
            {latest.map((clip) => (
              <li key={clip.clip_id}>
                <ClipLine clip={clip} result={figures.get(clip.clip_id)} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      ) : approved ? (
        <EmptyState
          icon="megaphone"
          title={t('clipper.home.emptyTitle')}
          body={t('clipper.home.emptyBody')}
          action={
            <Link href="/clipper/campaigns" className={buttonClass()}>
              {t('clipper.home.browseCampaigns')}
            </Link>
          }
        />
      ) : null}
    </PanelShell>
  );
}
