import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { clipperCampaigns } from '@/lib/campaigns/data';
import { clipperOffers, clipperViewOf } from '@/lib/campaigns/offers';
import { myClipperProfile } from '@/lib/campaigns/people-data';
import { platforms } from '@/lib/campaigns/vocabulary';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { pageParam, platformParam } from '@/lib/validation/campaigns';
import { CampaignCard } from '@/components/clipper-campaigns/campaign-card';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LaterNote } from '@/components/campaigns/later-note';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'campaigns' }, ({ t }) => t('clipperCampaigns.list.title'));

/**
 * The campaigns open to an approved clipper, with the ones they were in. An applicant is told
 * where the application stands; somebody on hold still sees what they had joined.
 */
export default async function ClipperCampaignsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/campaigns');
  const standing = context.clipper?.status ?? 'applied';
  const platform = platformParam(query('platform') ?? undefined);
  const page = pageParam(query('page') ?? undefined);
  const [campaigns, applicant, profile] = await Promise.all([
    standing === 'approved' || standing === 'suspended' ? clipperCampaigns({ platform, page }) : null,
    standing === 'applied' ? myClipperApplication(context.user_id) : null,
    standing === 'suspended' ? myClipperProfile() : null,
  ]);
  const t = await getTranslations('clipperCampaigns.list');
  const tp = await getTranslations('panel');
  const tn = await getTranslations('platforms');

  const now = new Date();
  const rows = campaigns?.rows ?? [];
  const views = rows.map((row) => {
    const view = clipperViewOf({ row, standing, now });
    return { view, offers: clipperOffers(view, row, now) };
  });
  const open = views.filter(({ offers }) => offers.includes('join')).length;
  const changed = views.filter(({ offers }) => offers.includes('accept_new_version')).length;
  const filtered = platform !== undefined || page > 1;
  const paged = campaigns !== null && (campaigns.hasPrevious || campaigns.hasNext);
  // Somebody on hold who never joined anything has no list to filter.
  const listed = campaigns !== null && (standing === 'approved' || rows.length > 0 || filtered);

  return (
    <PanelShell context={context} panel="clipper" current="campaigns">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} lead={standing === 'approved' ? t('lead') : undefined} />
      {standing === 'approved' ? (
        <Stage compact titleAs="h2" title={t('stageTitle', { count: open })}>
          <p className="text-body max-w-[60ch] text-blue-on">{t(open > 0 ? 'stageLead' : 'stageNone')}</p>
          {changed > 0 ? <p className="text-body max-w-[60ch] font-semibold">{t('stageChanged', { count: changed })}</p> : null}
          {platform ? <p className="text-small text-blue-on">{t('stagePlatform', { platform: tn(platform) })}</p> : null}
          {paged ? <p className="text-small text-blue-on">{t('stagePaged')}</p> : null}
        </Stage>
      ) : (
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} reason={profile?.suspension_reason} kept={rows.length > 0} />
      )}
      {listed ? (
        <>
          <FilterLinks
            label={t('filter')}
            pathname="/clipper/campaigns"
            param="platform"
            current={platform}
            options={[{ value: undefined, label: t('all') }, ...platforms.map((value) => ({ value, label: tn(value) }))]}
          />
          {rows.length > 0 ? (
            <ul aria-label={t('campaigns')} className="grid min-w-0 gap-4 md:grid-cols-2 desk:grid-cols-3">
              {rows.map((campaign) => (
                <CampaignCard key={campaign.id} campaign={campaign} standing={standing} now={now} locale={locale} />
              ))}
            </ul>
          ) : filtered ? (
            <EmptyState
              icon="megaphone"
              title={t('noneTitle')}
              body={t('noneBody')}
              action={
                <Link href="/clipper/campaigns" className={buttonClass('secondary')}>
                  {t('showAll')}
                </Link>
              }
            />
          ) : (
            <EmptyState icon="megaphone" title={t('emptyTitle')} body={t('emptyBody')} />
          )}
          <Pager pathname="/clipper/campaigns" query={{ platform }} page={page} hasPrevious={campaigns.hasPrevious} hasNext={campaigns.hasNext} />
        </>
      ) : null}
      {standing === 'approved' ? <LaterNote items={['clips', 'earnings']} /> : null}
    </PanelShell>
  );
}
