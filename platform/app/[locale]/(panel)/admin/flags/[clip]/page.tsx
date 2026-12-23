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
import { Card } from '@/components/ui/card';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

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
      <Stage compact titleAs="h2" title={t(`clip.state.${state}`)}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(`clip.stateBody.${state}`)}</p>
        {offers.suspend ? (
          <div>
            <ReasonDialog {...dialog} triggerVariant="on-stage" trigger={t('freeze.suspend')} title={t('freeze.suspendTitle')} body={t('freeze.suspendBody')} reasonHint={t('freeze.hint')} confirm={t('freeze.suspend')} action={suspendClipAction} />
          </div>
        ) : null}
        {offers.reinstate ? (
          <div>
            <ReasonDialog {...dialog} triggerVariant="on-stage" trigger={t('freeze.reinstate')} title={t('freeze.reinstateTitle')} body={t('freeze.reinstateBody')} reasonHint={t('freeze.hint')} confirm={t('freeze.reinstate')} action={reinstateClipAction} />
          </div>
        ) : null}
      </Stage>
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
      <ClipCaseCard detail={detail} locale={locale} />
      <RewardCard detail={detail} locale={locale} />
      <Card
        title={t('clip.views')}
        action={
          agencyHas(context, ['reviewer']) ? (
            <Link href={`/admin/views/${id}`} className={buttonClass('text')}>
              {t('clip.toViews')}
            </Link>
          ) : undefined
        }
      >
        <p className="text-body">{t('clip.viewsNow', { count: detail.approved_views, shown: formatCount(detail.approved_views) })}</p>
      </Card>
      {offers.raise ? (
        <Card title={t('raise.title')} lead={t('raise.lead')}>
          <RaiseForm clipId={id} />
        </Card>
      ) : null}
    </PanelShell>
  );
}
