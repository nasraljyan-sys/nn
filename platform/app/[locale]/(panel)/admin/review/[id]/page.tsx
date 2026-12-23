import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { clipAudience } from '@/lib/audience/data';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { upkeep } from '@/lib/campaigns/upkeep';
import { clipDetail, clipTitle, nextWaitingClip, reasonCodes } from '@/lib/clips/data';
import { agencyClipOffers } from '@/lib/clips/offers';
import { Link } from '@/lib/i18n/navigation';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { AccountHint } from '@/components/admin-review/account-hint';
import { ClipStage } from '@/components/admin-review/clip-stage';
import { ClientOpinion } from '@/components/admin-review/client-opinion';
import { DecideSection } from '@/components/admin-review/decide-section';
import { AudienceCard } from '@/components/audience/audience-card';
import { ClipFacts } from '@/components/clips/clip-facts';
import { ClipLink } from '@/components/clips/clip-link';
import { ClipRounds } from '@/components/clips/clip-rounds';
import { ClipStatusChip, ResubmittedChip } from '@/components/clips/status-chips';
import { BackLink } from '@/components/campaigns/back-link';
import { VersionBody } from '@/components/campaigns/instructions-view';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
  const [codes, next, audience] = await Promise.all([reasonCodes(), nextWaitingClip(id), clipAudience(id)]);
  const { clip, campaign, account, clipper, rounds } = detail;
  const offers = agencyClipOffers({ status: clip.status, startedByMe: detail.review_started_by_me, startedByName: detail.review_started_by_name, roles: context.agency_roles });
  const t = await getTranslations('adminReview.clip');

  return (
    <PanelShell context={context} panel="admin" current="review">
      <PageHeader
        eyebrow={
          <>
            <bdi dir="ltr" className="num">
              {campaign.code}
            </bdi>{' '}
            · <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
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
        action={<BackLink href="/admin/review" label={t('back')} />}
      />
      <ClipStage detail={detail} locale={locale} />
      <Card title={t('about')}>
        <ClipLink url={clip.url} platform={clip.platform} />
        <ClipFacts clip={clip} campaign={campaign} account={account} campaignHref={agencyHas(context, ['campaign_manager']) ? `/admin/campaigns/${campaign.id}` : undefined} locale={locale} />
        <AccountHint named={detail.link_named_account} verifiedAt={account.verified_at} locale={locale} />
      </Card>
      {detail.resubmit_note?.trim() ? (
        <Card title={t('note')}>
          <div className="text-body">
            <FreeText text={detail.resubmit_note} />
          </div>
        </Card>
      ) : null}
      <Card title={t('instructions.title', { version: detail.instructions.version })} lead={t('instructions.lead')}>
        <VersionBody version={detail.instructions} locale={locale} />
      </Card>
      <AudienceCard side="agency" clipId={id} audience={audience} locale={locale} />
      {campaign.client_can_review ? <ClientOpinion detail={detail} locale={locale} /> : null}
      <DecideSection clip={clip} offers={offers} codes={codes} nextId={next} locale={locale} />
      <Card title={t('rounds.title')}>
        <ClipRounds rounds={rounds} audience="agency" locale={locale} empty={t('rounds.empty')} />
      </Card>
      <Card title={t('money.title')} lead={t('money.lead')}>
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
      </Card>
    </PanelShell>
  );
}
