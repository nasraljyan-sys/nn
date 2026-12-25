import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { reasonCodes } from '@/lib/clips/data';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { reinstateClipAction, suspendClipAction } from '@/lib/rewards/actions';
import { clipRewardDetail, clipRewardTitle } from '@/lib/rewards/data';
import { caseOffer } from '@/lib/rewards/offers';
import { isUuid } from '@/lib/validation/campaigns';
import { FlagCase } from '@/components/admin-flags/flag-case';
import { RaiseForm } from '@/components/admin-flags/raise-form';
import { BackLink } from '@/components/campaigns/back-link';
import { LocalText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { ClipCaseCard } from '@/components/rewards/clip-case-card';
import { RewardCard } from '@/components/rewards/reward-card';
import { buttonClass } from '@/components/ui/button';
import { Card, surfaceClass } from '@/components/ui/card';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ clip: string }>({ panel: 'admin', section: 'flags' }, async ({ locale, params }) =>
  namedIn(locale, isUuid(params.clip) ? await clipRewardTitle(params.clip) : null),
);

/** One clip's flags: what was asked about it, stopping it while that is looked into, and what follows. */
export default async function ClipFlagsPage(props: PageProps<{ clip: string }>) {
  const { locale, params } = await pageStart(props);
  const id = params.clip;
  const context = await requireAgency(`/admin/flags/${id}`, ['campaign_manager', 'reviewer']);
  if (!isUuid(id)) notFound();
  const [detail, codes] = await Promise.all([clipRewardDetail(id), reasonCodes()]);
  if (!detail) notFound();
  const { clip, campaign, clipper, flags } = detail;
  const offers = caseOffer(detail);
  const open = flags.filter(({ status }) => status === 'open').length;
  const state = clip.status === 'suspended' || clip.status === 'reversed' ? clip.status : open > 0 ? 'open' : 'clear';
  const t = await getTranslations('adminFlags');
  const dialog = { reasonLabel: t('case.note'), pending: t('case.sending'), cancel: t('case.cancel'), hidden: { clip_id: id } };

  return (
    <PanelShell context={context} panel="admin" current="flags">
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
        action={<BackLink href="/admin/flags" label={t('clip.back')} />}
      />
      <section aria-labelledby="clip-state" className={`${surfaceClass} flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-4 md:px-5`}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="clip-state" className="t-h4">
            {t(`clip.state.${state}`)}
          </h2>
          <p className="text-small max-w-[70ch] text-muted">{t(`clip.stateBody.${state}`)}</p>
        </div>
        {offers.suspend ? (
          <ReasonDialog {...dialog} tone="danger" trigger={t('freeze.suspend')} title={t('freeze.suspendTitle')} body={t('freeze.suspendBody')} reasonHint={t('freeze.hint')} confirm={t('freeze.suspend')} action={suspendClipAction} />
        ) : null}
        {offers.reinstate ? (
          <ReasonDialog {...dialog} trigger={t('freeze.reinstate')} title={t('freeze.reinstateTitle')} body={t('freeze.reinstateBody')} reasonHint={t('freeze.hint')} confirm={t('freeze.reinstate')} action={reinstateClipAction} />
        ) : null}
      </section>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start desk:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card title={t('clip.flags')}>
            {flags.length > 0 ? (
              <ul className="flex min-w-0 flex-col gap-5">
                {flags.map((flag) => (
                  <FlagCase key={flag.flag_id} flag={flag} detail={detail} reasons={codes.filter(({ kind }) => kind === 'fraud')} locale={locale} />
                ))}
              </ul>
            ) : (
              <p className="text-body text-muted">{t('clip.none')}</p>
            )}
          </Card>
          {offers.raise ? (
            <Card title={t('raise.title')} lead={t('raise.lead')}>
              <RaiseForm clipId={id} />
            </Card>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <Card
            title={t('clip.views')}
            action={
              agencyHas(context, ['reviewer']) ? (
                <Link href={`/admin/views/${id}`} className={buttonClass('text', 'text-small -me-4')}>
                  {t('clip.toViews')}
                </Link>
              ) : undefined
            }
          >
            <p className="text-body">{t('clip.viewsNow', { count: detail.approved_views, shown: formatCount(detail.approved_views) })}</p>
          </Card>
          <RewardCard detail={detail} locale={locale} />
          <ClipCaseCard detail={detail} locale={locale} />
        </div>
      </div>
    </PanelShell>
  );
}
