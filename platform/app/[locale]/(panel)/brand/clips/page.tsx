import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { brandCan } from '@/lib/auth/permissions';
import { brandCampaign } from '@/lib/campaigns/data';
import { brandClips, clipCounts, reasonCodes } from '@/lib/clips/data';
import { brandShows } from '@/lib/clips/vocabulary';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { clipFigures } from '@/lib/results/data';
import { isUuid, pageParam } from '@/lib/validation/campaigns';
import { clipShowParam } from '@/lib/validation/clips';
import { BrandClipRow } from '@/components/brand-clips/clip-row';
import { CampaignLine } from '@/components/clips/campaign-line';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { LocalText } from '@/components/campaigns/long-text';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'clips' }, ({ t }) => t('brandClips.list.title'));

/**
 * The clips of the client's campaigns: where each was published and what the agency decided.
 * Of the clipper there is the public account name and nothing else. Where a campaign asks for
 * it, the client's own people may say what they think of a clip before the agency decides.
 */
export default async function BrandClipsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/clips');
  const mayReview = brandCan(brand, 'review_clips');
  const asked = clipShowParam(query('show') ?? undefined, brandShows);
  const show = asked === 'all' || (asked === 'awaiting' && !mayReview) ? undefined : asked;
  const wanted = query('campaign');
  // Somebody else's campaign narrows nothing: it is as if it had not been asked for.
  const found = wanted && isUuid(wanted) ? await brandCampaign(brand.org_id, wanted) : null;
  const campaignId = found?.campaign.id;
  const page = pageParam(query('page') ?? undefined);
  const [clips, counts, codes] = await Promise.all([
    brandClips(brand.org_id, { show: show ?? 'all', campaignId, page }),
    clipCounts({ side: 'brand', orgId: brand.org_id, campaignId }),
    reasonCodes(),
  ]);
  const figures = await clipFigures('brand', clips.rows);
  const { total = 0, approved = 0, awaiting_opinion: awaiting = 0 } = counts ?? {};
  const asks = mayReview && awaiting > 0;
  const stage = asks ? 'awaiting' : total > 0 ? 'accepted' : 'none';
  const figure = asks ? awaiting : approved;
  const t = await getTranslations('brandClips.list');
  const ts = await getTranslations('clips.show');
  const shows = brandShows.filter((value) => value !== 'awaiting' || mayReview);

  return (
    <PanelShell context={context} panel="brand" current="clips">
      <PageHeader eyebrow={<LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t(`stage.${stage}`, { count: figure, shown: formatCount(figure) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(`stage.${stage}Lead`, { count: total, shown: formatCount(total) })}</p>
        {asks && show !== 'awaiting' ? (
          <div>
            <Link href={`/brand/clips?show=awaiting${campaignId ? `&campaign=${campaignId}` : ''}`} className={buttonClass('on-stage')}>
              {t('stage.awaitingAction')}
            </Link>
          </div>
        ) : null}
      </Stage>
      {total === 0 && !found ? (
        <EmptyState icon="clip" title={t('empty.title')} body={t('empty.body')} />
      ) : (
        <>
          <FilterLinks
            label={t('filter')}
            pathname="/brand/clips"
            param="show"
            current={show}
            keep={{ campaign: campaignId }}
            options={shows.map((value) => ({ value: value === 'all' ? undefined : value, label: ts(value) }))}
          />
          {found ? <CampaignLine name={{ ar: found.campaign.title_ar, en: found.campaign.title_en }} allHref={show ? `/brand/clips?show=${show}` : '/brand/clips'} locale={locale} /> : null}
          {clips.rows.length > 0 ? (
            <Card>
              {clips.rows.some((clip) => !clip.client_can_review) ? <p className="text-small text-muted">{t('agencyAlone')}</p> : null}
              {!mayReview && clips.rows.some((clip) => clip.client_can_review) ? <p className="text-small text-muted">{t('noPermission')}</p> : null}
              <ul aria-label={t('title')} className="flex min-w-0 flex-col">
                {clips.rows.map((clip) => (
                  <BrandClipRow key={clip.clip_id} clip={clip} result={figures.get(clip.clip_id)} brand={brand} codes={codes} locale={locale} />
                ))}
              </ul>
            </Card>
          ) : (
            <EmptyState
              icon="clip"
              title={t(show === 'awaiting' ? 'empty.awaitingTitle' : 'empty.noneTitle')}
              body={t(show === 'awaiting' ? 'empty.awaitingBody' : 'empty.noneBody')}
              action={
                <Link href="/brand/clips" className={buttonClass('secondary')}>
                  {t('empty.showAll')}
                </Link>
              }
            />
          )}
          <Pager pathname="/brand/clips" query={{ show, campaign: campaignId }} page={page} hasPrevious={clips.hasPrevious} hasNext={clips.hasNext} />
        </>
      )}
    </PanelShell>
  );
}
