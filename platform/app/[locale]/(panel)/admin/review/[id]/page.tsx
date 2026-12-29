import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { clipAudience } from '@/lib/audience/data';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { upkeep } from '@/lib/campaigns/upkeep';
import { clipDetail, clipTitle, nextWaitingClip, reasonCodes, reviewQueue } from '@/lib/clips/data';
import { agencyClipOffers } from '@/lib/clips/offers';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { AccountHint } from '@/components/admin-review/account-hint';
import { ClientOpinion } from '@/components/admin-review/client-opinion';
import { ClipScreen } from '@/components/admin-review/clip-screen';
import { DecideBar, Standing } from '@/components/admin-review/decide-section';
import { ReviewKeys } from '@/components/admin-review/review-keys';
import { WaitingStrip } from '@/components/admin-review/waiting-strip';
import { Part } from '@/components/admin-ops/part';
import { FactRows, type FactRow } from '@/components/admin-ops/rows';
import { AudienceCard } from '@/components/audience/audience-card';
import { ClipRounds } from '@/components/clips/clip-rounds';
import { Handle } from '@/components/clips/handle';
import { ClipStatusChip, ResubmittedChip } from '@/components/clips/status-chips';
import { BackLink } from '@/components/campaigns/back-link';
import { VersionBody } from '@/components/campaigns/instructions-view';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { buttonClass } from '@/components/ui/button';
import { DemoChip } from '@/components/ui/chips';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'review' }, async ({ locale, params }) => namedIn(locale, isUuid(params.id) ? await clipTitle(params.id) : null));

/** One clip for the person who reviews it: the clip, what it had to follow, and the decision. */
export default async function ReviewClipPage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const id = params.id;
  const context = await requireAgency(`/admin/review/${id}`, ['reviewer', 'campaign_manager']);
  if (!isUuid(id)) notFound();
  await upkeep();
  const detail = await clipDetail(id);
  if (detail?.audience !== 'agency') notFound();
  const [codes, next, audience, waiting] = await Promise.all([reasonCodes(), nextWaitingClip(id), clipAudience(id), reviewQueue({ show: 'waiting', page: 1 })]);
  const { clip, campaign, account, clipper, rounds } = detail;
  const offers = agencyClipOffers({ status: clip.status, startedByMe: detail.review_started_by_me, startedByName: detail.review_started_by_name, roles: context.agency_roles });
  const decides = offers.includes('approve');
  const strip = waiting.rows.some((other) => other.clip_id !== id);
  const t = await getTranslations('adminReview.clip');
  const tf = await getTranslations('clipParts.facts');
  const tp = await getTranslations('platforms');
  const campaignTitle = <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />;

  const facts: FactRow[] = [
    { label: tf('account'), value: <Handle handle={account.handle} profileUrl={account.profile_url} /> },
    { label: tf('platform'), value: tp(clip.platform) },
    {
      label: tf('campaign'),
      value: agencyHas(context, ['campaign_manager']) ? (
        <Link href={`/admin/campaigns/${campaign.id}`} className="-my-3 inline-block max-w-full py-3 font-semibold text-blue-700 underline-offset-4 hover:underline">
          {campaignTitle}
        </Link>
      ) : (
        campaignTitle
      ),
    },
    { label: tf('submitted'), value: <time dateTime={clip.submitted_at}>{formatDateTime(clip.submitted_at, locale)}</time> },
    ...(clip.resubmitted_at === null
      ? []
      : [
          {
            label: tf('resubmitted'),
            value: (
              <>
                <time dateTime={clip.resubmitted_at}>{formatDateTime(clip.resubmitted_at, locale)}</time>
                <span className="text-micro block text-muted">{tf('times', { count: clip.resubmission_count, shown: formatCount(clip.resubmission_count) })}</span>
              </>
            ),
          },
        ]),
  ];

  return (
    <PanelShell context={context} panel="admin" current="review">
      <PageHeader
        eyebrow={
          <>
            <bdi dir="ltr" className="num">
              {campaign.code}
            </bdi>{' '}
            · {campaignTitle}
          </>
        }
        title={t.rich('title', { name: () => <bdi>{clipper.display_name}</bdi> })}
        chip={
          <>
            <ClipStatusChip status={clip.status} />
            {clip.resubmission_count > 0 ? <ResubmittedChip /> : null}
            {clip.is_demo ? <DemoChip /> : null}
          </>
        }
        action={
          <>
            <ReviewKeys />
            <BackLink href="/admin/review" label={t('back')} />
          </>
        }
      />
      {/* One surface of three columns from the desktop width: what waits, the clip, and what the
          decision rests on with the decision at its foot. On phones the parts stand one under
          the other, and only the bar of the decision stays in sight. */}
      <div
        className={`flex min-w-0 flex-col gap-4 lg:grid lg:min-h-[70dvh] lg:gap-0 lg:rounded-card lg:bg-surface lg:ring-1 lg:ring-line ${strip ? 'lg:grid-cols-[280px_minmax(0,1fr)] desk:grid-cols-[232px_320px_minmax(0,1fr)]' : 'lg:grid-cols-[280px_minmax(0,1fr)] desk:grid-cols-[360px_minmax(0,1fr)]'}`}
      >
        {strip ? <WaitingStrip clips={waiting.rows} currentId={id} nextId={decides ? next : null} more={waiting.hasNext} locale={locale} /> : null}
        <section aria-label={t('about')} className="flex min-w-0 flex-col max-lg:rounded-card max-lg:bg-surface max-lg:ring-1 max-lg:ring-line lg:border-e lg:border-line">
          <div className="flex min-w-0 flex-col lg:sticky lg:top-0">
            <ClipScreen url={clip.url} platform={clip.platform} />
            <FactRows items={facts} className="p-4 md:p-5" />
          </div>
        </section>
        <div className="min-w-0 max-lg:contents lg:flex lg:flex-col">
          <div className="flex min-w-0 flex-col divide-y divide-line-soft max-lg:rounded-card max-lg:bg-surface max-lg:ring-1 max-lg:ring-line">
            {decides ? <Standing detail={detail} offers={offers} locale={locale} /> : null}
            <Part title={t('instructions.title', { version: detail.instructions.version })} lead={t('instructions.lead')}>
              <VersionBody version={detail.instructions} locale={locale} />
            </Part>
            <Part title={t('account.title')}>
              <AccountHint named={detail.link_named_account} verifiedAt={account.verified_at} locale={locale} />
            </Part>
            {detail.resubmit_note?.trim() ? (
              <Part title={t('note')}>
                <div className="text-body">
                  <FreeText text={detail.resubmit_note} />
                </div>
              </Part>
            ) : null}
            {audience ? (
              // The card stands on this surface as one of its parts: its own outline and padding go.
              <div className="px-4 py-4 md:px-5 [&>section>section]:rounded-none [&>section>section]:p-0 [&>section>section]:ring-0">
                <AudienceCard side="agency" clipId={id} audience={audience} locale={locale} />
              </div>
            ) : null}
            {campaign.client_can_review ? <ClientOpinion detail={detail} locale={locale} /> : null}
            <Part title={t('rounds.title')}>
              <ClipRounds rounds={rounds} audience="agency" locale={locale} empty={t('rounds.empty')} />
            </Part>
            <Part title={t('money.title')}>
              <div className="flex flex-wrap gap-2">
                {agencyHas(context, ['reviewer']) ? (
                  <Link href={`/admin/views/${id}`} className={buttonClass('secondary')}>
                    {t('money.views')}
                  </Link>
                ) : null}
                <Link href={`/admin/flags/${id}`} className={buttonClass('secondary')}>
                  {t('money.flags')}
                </Link>
              </div>
            </Part>
            {decides ? <p className="text-label px-4 py-4 text-muted md:px-5">{t('decide.lead')}</p> : null}
          </div>
          <DecideBar clip={clip} offers={offers} codes={codes} nextId={next} locale={locale} />
        </div>
      </div>
    </PanelShell>
  );
}
