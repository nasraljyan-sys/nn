import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipperCampaigns } from '@/lib/campaigns/data';
import { clipCounts, myClips } from '@/lib/clips/data';
import { formatDate } from '@/lib/format';
import { formatCount } from '@/lib/money';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { clipFigures, clipperOverview } from '@/lib/results/data';
import { rewardsOf } from '@/components/clipper-campaigns/view';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { PlatformMarks } from '@/components/campaigns/platform-marks';
import { ClipRow } from '@/components/clips/clip-row';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { ClipOutcome } from '@/components/results/clip-outcome';
import { ViewsChart } from '@/components/results/views-chart';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: '' }, ({ t }) => t('panel.clipper.home.title'));

/** Until they are accepted, where the application stands; afterwards their money, their latest clips and what waits for them. */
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
        <PageHeader eyebrow={t('clipper.eyebrow')} title={t('clipper.home.title')} />
        <Stage titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
          <div>
            <StatusChip tone={rejected ? 'no' : 'wait'}>{rejected ? t('clipper.home.rejectedTitle') : sent ? t('clipper.status.applied') : t('clipper.sections.application.nav')}</StatusChip>
          </div>
          <p className="text-body max-w-[60ch] text-blue-on">{rejected ? t('clipper.home.rejectedBody') : sent ? t('clipper.statusLead.applied') : t('clipper.home.needApplication')}</p>
          <div>
            <Link href="/clipper/application" className={buttonClass('on-stage')}>
              {rejected ? t('clipper.home.viewApplication') : sent ? t('clipper.home.editApplication') : t('clipper.home.completeApplication')}
            </Link>
          </div>
        </Stage>
      </PanelShell>
    );
  }

  const approved = status === 'approved';
  const [overview, counts, clips, campaigns] = await Promise.all([
    clipperOverview(),
    clipCounts({ side: 'clipper' }),
    myClips({ show: 'all', page: 1 }),
    approved ? clipperCampaigns({ page: 1 }) : null,
  ]);
  if (!overview) throw new Error('clipper_overview() did not answer a clipper');
  const latest = clips.rows.slice(0, 5);
  const figures = await clipFigures('clipper', latest);
  const { is_simulated: simulated } = overview;
  const fixes = counts?.needs_changes ?? 0;
  const open = (campaigns?.rows ?? []).filter((campaign) => campaign.status === 'active').slice(0, 3);
  const th = await getTranslations('results.home');
  const tt = await getTranslations('clipperCampaigns.card');
  const tl = await getTranslations('clipperClips.list');

  return (
    <PanelShell context={context} panel="clipper" current="">
      <PageHeader
        eyebrow={t('clipper.eyebrow')}
        title={t('greeting', { name: context.full_name ?? '' })}
        lead={approved ? th('lead', { count: fixes, shown: formatCount(fixes) }) : t(`clipper.statusLead.${status}`)}
        chip={approved ? undefined : <StatusChip tone="no">{t(`clipper.status.${status}`)}</StatusChip>}
        action={
          approved && latest.length > 0 ? (
            <Link href="/clipper/clips/submit" className={buttonClass()}>
              {th('submit')}
            </Link>
          ) : undefined
        }
      />
      <Stage aside={overview.recent.some((clip) => clip.figure !== null) ? <ViewsChart title={th('chart')} tone="on-stage" clips={overview.recent.map((clip) => ({ ...clip, name: locale === 'en' && clip.campaign_title_en ? clip.campaign_title_en : clip.campaign_title_ar }))} locale={locale} /> : undefined}>
        <h2 className="text-small font-semibold text-blue-on">{th('available')}</h2>
        <p>
          <Amount halalas={overview.available} simulated={simulated} size="stage" locale={locale} />
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/clipper/withdrawals" className={buttonClass('on-stage')}>
            {th('withdraw')}
          </Link>
          <Link href="/clipper/earnings" className="text-body inline-flex min-h-11 items-center px-2 font-semibold underline underline-offset-4">
            {th('toEarnings')}
          </Link>
        </div>
        <dl className="text-small flex flex-wrap gap-x-8 gap-y-2 border-t border-blue-300 pt-4">
          {(['pending', 'reserved', 'paid_month'] as const).map((name) => (
            <div key={name} className="flex flex-wrap items-baseline gap-x-2">
              <dt className="text-blue-on">{th(name)}</dt>
              <dd>
                <Amount halalas={overview[name]} locale={locale} />
              </dd>
            </div>
          ))}
        </dl>
      </Stage>
      {fixes > 0 ? (
        <Card
          title={th('attention')}
          action={
            <Link href="/clipper/clips?show=needs_changes" className={buttonClass()}>
              {th('fixAction')}
            </Link>
          }
        >
          <p className="text-body">{th('fix', { count: fixes, shown: formatCount(fixes) })}</p>
        </Card>
      ) : null}
      {latest.length > 0 ? (
        <Card
          title={th('recent')}
          action={
            <Link href="/clipper/clips" className={buttonClass('text')}>
              {th('all')}
            </Link>
          }
        >
          <ul aria-label={th('recent')} className="flex min-w-0 flex-col">
            {latest.map((clip) => (
              <ClipRow
                key={clip.clip_id}
                platform={clip.platform}
                url={clip.url}
                title={
                  <Link href={`/clipper/clips/${clip.clip_id}`} className="-my-3 inline-block max-w-full py-3 text-blue-700 underline-offset-4 hover:underline">
                    <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
                  </Link>
                }
                meta={tl('submittedOn', { date: formatDate(clip.submitted_at, locale) })}
                chips={<ClipOutcome status={<ClipStatusChip status={clip.status} />} result={figures.get(clip.clip_id)} locale={locale} />}
              />
            ))}
          </ul>
        </Card>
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
      {approved ? (
        <Card
          title={th('campaigns')}
          action={
            <Link href="/clipper/campaigns" className={buttonClass('text')}>
              {th('all')}
            </Link>
          }
        >
          {open.length > 0 ? (
            <ul className="grid min-w-0 gap-x-8 gap-y-5 md:grid-cols-3">
              {open.map((campaign) => (
                <li key={campaign.id} className="flex min-w-0 flex-col gap-2">
                  <Link href={`/clipper/campaigns/${campaign.id}`} className="text-body -my-2 w-fit max-w-full py-2 font-semibold text-blue-700 underline-offset-4 [overflow-wrap:anywhere] hover:underline">
                    <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
                  </Link>
                  {rewardsOf(campaign).map((reward) => (
                    <p key={reward.kind} className="text-small">
                      <Amount halalas={reward.halalas} locale={locale} /> <span className="text-muted">{tt(reward.kind)}</span>
                    </p>
                  ))}
                  <PlatformMarks platforms={campaign.platforms} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-body text-muted">{th('noCampaigns')}</p>
          )}
        </Card>
      ) : null}
    </PanelShell>
  );
}
