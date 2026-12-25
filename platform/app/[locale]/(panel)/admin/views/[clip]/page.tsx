import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { uploadRules } from '@/lib/campaigns/data';
import { riyadhDayOf, todayInRiyadh } from '@/lib/dates';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { clipRewardDetail, clipRewardTitle } from '@/lib/rewards/data';
import { caseOffer } from '@/lib/rewards/offers';
import { proofTypes } from '@/lib/rewards/vocabulary';
import { isUuid } from '@/lib/validation/campaigns';
import { ReadingActions } from '@/components/admin-views/reading-actions';
import { ReadingForm } from '@/components/admin-views/reading-form';
import { Amount } from '@/components/campaigns/amount';
import { BackLink } from '@/components/campaigns/back-link';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { ReadingChip } from '@/components/rewards/chips';
import { ClipCaseCard } from '@/components/rewards/clip-case-card';
import { FlagFacts } from '@/components/rewards/flag-facts';
import { ReadingFigure } from '@/components/rewards/reading-figure';
import { RewardCard } from '@/components/rewards/reward-card';
import { Facts } from '@/components/ui/facts';
import { Alert } from '@/components/ui/alert';
import { buttonClass } from '@/components/ui/button';
import { Card, surfaceClass } from '@/components/ui/card';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ clip: string }>({ panel: 'admin', section: 'views' }, async ({ locale, params }) =>
  namedIn(locale, isUuid(params.clip) ? await clipRewardTitle(params.clip) : null),
);

/** One clip's views: what counts now, entering what its page shows, and every reading there was. */
export default async function ClipViewsPage(props: PageProps<{ clip: string }>) {
  const { locale, params } = await pageStart(props);
  const id = params.clip;
  const context = await requireAgency(`/admin/views/${id}`, ['reviewer']);
  if (!isUuid(id)) notFound();
  const [detail, rules] = await Promise.all([clipRewardDetail(id), uploadRules()]);
  if (!detail) notFound();
  const { clip, campaign, clipper, readings, flags, terms } = detail;
  const offers = caseOffer(detail);
  // The reading that counts: the highest approved one that was taken in time.
  const counted = readings.find((reading) => reading.status === 'approved' && reading.counted === true && reading.views === detail.approved_views);
  const t = await getTranslations('adminViews');
  const tr = await getTranslations('rewards');
  const tt = await getTranslations('campaigns.terms');

  return (
    <PanelShell context={context} panel="admin" current="views">
      <PageHeader
        eyebrow={
          <>
            <bdi dir="ltr" className="num">
              {campaign.code}
            </bdi>{' '}
            · <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
          </>
        }
        title={t.rich('clip.title', { name: () => <bdi>{clipper.display_name}</bdi> })}
        chip={<ClipStatusChip status={clip.status} />}
        action={<BackLink href="/admin/views" label={t('clip.back')} />}
      />
      <section aria-labelledby="counted" className={`${surfaceClass} flex flex-col gap-4 p-4 md:p-5`}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="counted" className="t-h3">
            {counted ? t('clip.approved', { count: detail.approved_views, shown: formatCount(detail.approved_views) }) : tr('views.none')}
          </h2>
          <p className="text-small text-muted">{counted ? t('clip.approvedFrom', { source: tr(`source.${counted.source}`), when: formatDateTime(counted.captured_at, locale) }) : t('clip.noneBody')}</p>
        </div>
        {/* What the views are worth, as it was agreed; the sum itself stands on the reward's card. */}
        {terms ? (
          <div className="border-t border-line-soft pt-4">
            <Facts
              items={[
                ...(terms.pricing_model === 'fixed' ? [] : [{ label: tt('rate_per_1000'), value: <Amount halalas={terms.rate_per_1000} locale={locale} /> }]),
                ...(terms.pricing_model === 'cpm' ? [] : [{ label: tt('fixed_reward'), value: <Amount halalas={terms.fixed_reward} locale={locale} /> }]),
                { label: tt('min_views'), value: <span className="num text-[1.12em] leading-tight font-extrabold">{formatCount(terms.min_views)}</span> },
                { label: tt('clip_cap'), value: terms.clip_cap === null ? tt('noCap') : <Amount halalas={terms.clip_cap} locale={locale} /> },
                { label: tt('clipper_cap'), value: terms.clipper_cap === null ? tt('noCap') : <Amount halalas={terms.clipper_cap} locale={locale} /> },
              ]}
            />
          </div>
        ) : null}
      </section>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start desk:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title={t('clip.readings')}>
            {readings.length > 0 ? (
              <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
                {readings.map((reading) => (
                  <li key={reading.snapshot_id} className="grid min-w-0 gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <ReadingFigure reading={reading} locale={locale} />
                    <div className="flex min-w-0 flex-col items-start gap-2">
                      <ReadingChip status={reading.status} counted={reading.counted} />
                      {reading.decided_at !== null ? (
                        <p className="text-label text-muted">{t.rich('row.decided', { name: () => <bdi>{reading.decided_by_name ?? '—'}</bdi>, when: formatDateTime(reading.decided_at, locale) })}</p>
                      ) : null}
                      {reading.note ? (
                        <div className="text-small">
                          <FreeText text={reading.note} />
                        </div>
                      ) : null}
                      <ReadingActions reading={reading} clipStatus={clip.status} reviewer={detail.can.record} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body text-muted">{t('clip.noReadings')}</p>
            )}
          </Card>
          {offers.record ? (
            <section id="enter" className="scroll-mt-24">
              <Card title={t('form.title')} lead={t('form.lead')}>
                {clip.window_open ? null : <Alert tone="wait">{t('form.windowOver')}</Alert>}
                {rules ? <ReadingForm clipId={id} rules={{ ...rules, types: [...proofTypes] }} today={todayInRiyadh()} firstDay={riyadhDayOf(clip.submitted_at)} /> : null}
              </Card>
            </section>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <RewardCard detail={detail} locale={locale} />
          <ClipCaseCard detail={detail} locale={locale} />
          <Card
            title={t('clip.flags')}
            action={
              <Link href={`/admin/flags/${id}`} className={buttonClass('text', 'text-small -me-4')}>
                {t('clip.toFlags')}
              </Link>
            }
          >
            {flags.length > 0 ? flags.map((flag) => <FlagFacts key={flag.flag_id} flag={flag} locale={locale} />) : <p className="text-small text-muted">{t('clip.noFlags')}</p>}
          </Card>
        </div>
      </div>
    </PanelShell>
  );
}
