import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { myClipperProfile } from '@/lib/campaigns/people-data';
import { clipperCampaigns } from '@/lib/campaigns/data';
import { submitChoices } from '@/lib/clips/data';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { CampaignCover } from '@/components/clipper-campaigns/campaign-cover';
import { CampaignChoice } from '@/components/clipper-clips/campaign-choice';
import { SubmitForm } from '@/components/clipper-clips/submit-form';
import { BackLink } from '@/components/campaigns/back-link';
import { LocalText } from '@/components/campaigns/long-text';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'clips' }, ({ t }) => t('clipperClips.submit.title'));

/** Submitting a published clip: the campaign, the link, and the verified account it was published from. */
export default async function SubmitClipPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/clips/submit');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('clipperClips.submit');
  const header = (
    <>
      <div className="-my-2 sm:-ms-4">
        <BackLink href="/clipper/clips" label={t('back')} />
      </div>
      <PageHeader title={t('title')} lead={standing === 'approved' ? t('lead') : undefined} />
    </>
  );
  if (standing !== 'approved') {
    const [applicant, profile] = await Promise.all([standing === 'applied' ? myClipperApplication(context.user_id) : null, standing === 'suspended' ? myClipperProfile() : null]);
    return (
      <PanelShell context={context} panel="clipper" current="clips">
        {header}
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} reason={profile?.suspension_reason} />
      </PanelShell>
    );
  }

  const [{ campaigns, accounts }, listed] = await Promise.all([submitChoices(), clipperCampaigns({ page: 1 })]);
  const open = campaigns.filter((campaign) => campaign.standing === 'open');
  // Campaigns the clipper left are not theirs to submit to; the others say why they take nothing now.
  const shut = campaigns.flatMap(({ standing: why, ...campaign }) => (why === 'open' || why === 'not_joined' ? [] : [{ ...campaign, why }]));
  const missing = open.length + shut.length === 0 ? 'campaigns' : accounts.length === 0 ? 'accounts' : null;
  const openCount = t('stage.open', { count: open.length, shown: formatCount(open.length) });

  return (
    <PanelShell context={context} panel="clipper" current="clips">
      {header}
      {missing ? (
        <EmptyState
          icon={missing === 'campaigns' ? 'megaphone' : 'link'}
          title={t(`empty.${missing}Title`)}
          body={t(`empty.${missing}Body`)}
          action={
            <Link href={`/clipper/${missing}`} className={buttonClass()}>
              {t(`empty.${missing}Action`)}
            </Link>
          }
        />
      ) : open.length > 0 ? (
        <SubmitForm
          locale={locale}
          preselected={query('campaign')}
          campaigns={open.map((campaign) => ({
            id: campaign.id,
            platforms: campaign.platforms,
            label: <CampaignChoice campaign={campaign} known={listed.rows.find(({ id }) => id === campaign.id)} locale={locale} />,
          }))}
          accounts={accounts.map(({ account_id, platform, handle }) => ({ id: account_id, platform, handle }))}
        />
      ) : (
        <EmptyState
          icon="megaphone"
          title={openCount}
          body={t('stage.none')}
          action={
            <Link href="/clipper/campaigns" className={buttonClass()}>
              {t('empty.campaignsAction')}
            </Link>
          }
        />
      )}
      {shut.length > 0 ? (
        <Card title={t('notOpen.title')}>
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {shut.map(({ id, title_ar, title_en, why }) => (
              <li key={id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <CampaignCover seed={id} quiet className="h-14 w-10 shrink-0 rounded-[8px]" />
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-6">
                  <div className="flex min-w-0 flex-col">
                    <span className="text-body font-semibold [overflow-wrap:anywhere]">
                      <LocalText ar={title_ar} en={title_en} locale={locale} />
                    </span>
                    <span className="text-small text-muted">{t(`notOpen.${why}`)}</span>
                  </div>
                  {why === 'terms_outdated' ? (
                    <Link href={`/clipper/campaigns/${id}#join`} className="text-small inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline">
                      {t('notOpen.read')}
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </PanelShell>
  );
}
