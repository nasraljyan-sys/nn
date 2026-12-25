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
import { AwaitingClip, BrandClipRow } from '@/components/brand-clips/clip-row';
import { CampaignLine } from '@/components/clips/campaign-line';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'clips' }, ({ t }) => t('brandClips.list.title'));

/** How many clips that wait for an opinion the whole list opens with. */
const FIRST = 6;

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
  // The clips that wait for an opinion come first, each with its two answers; the list under them holds the rest.
  const [clips, waiting, counts, codes] = await Promise.all([
    brandClips(brand.org_id, { show: show ?? 'all', campaignId, page }),
    mayReview && show === undefined && page === 1 ? brandClips(brand.org_id, { show: 'awaiting', campaignId, page: 1 }) : null,
    clipCounts({ side: 'brand', orgId: brand.org_id, campaignId }),
    reasonCodes(),
  ]);
  const first = show === 'awaiting' ? clips.rows : (waiting?.rows.slice(0, FIRST) ?? []);
  const rows = show === 'awaiting' ? [] : clips.rows.filter(({ clip_id }) => !first.some((clip) => clip.clip_id === clip_id));
  const figures = await clipFigures('brand', rows);
  const total = counts?.total ?? 0;
  const awaiting = counts?.awaiting_opinion ?? 0;
  const t = await getTranslations('brandClips.list');
  const ts = await getTranslations('clips.show');
  const shows = brandShows.filter((value) => value !== 'awaiting' || mayReview);
  const countOf = (value: (typeof brandShows)[number]) => (counts === null ? undefined : value === 'all' ? counts.total : value === 'awaiting' ? counts.awaiting_opinion : counts[value]);

  return (
    <PanelShell context={context} panel="brand" current="clips">
      <PageHeader title={t('title')} lead={t('lead')} />
      {total === 0 && !found ? (
        <EmptyState icon="clip" title={t('empty.title')} body={t('empty.body')} />
      ) : (
        <>
          <div className="flex min-w-0 flex-col gap-1">
            <FilterLinks
              label={t('filter')}
              pathname="/brand/clips"
              param="show"
              current={show}
              keep={{ campaign: campaignId }}
              options={shows.map((value) => ({ value: value === 'all' ? undefined : value, label: ts(value), count: countOf(value) }))}
            />
            {found ? <CampaignLine name={{ ar: found.campaign.title_ar, en: found.campaign.title_en }} allHref={show ? `/brand/clips?show=${show}` : '/brand/clips'} locale={locale} /> : null}
          </div>
          {first.length > 0 ? (
            <section aria-labelledby="awaiting" className={`${surfaceClass} flex flex-col gap-4 p-4 md:p-5`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                <h2 id="awaiting" className="t-h4">
                  {t('awaiting', { count: awaiting, shown: formatCount(awaiting) })}
                </h2>
                <p className="text-small text-muted">{t('awaitingLead')}</p>
              </div>
              <ul aria-labelledby="awaiting" className={`grid min-w-0 gap-x-8 gap-y-6 ${first.length > 1 ? 'md:grid-cols-2' : ''} ${first.length > 2 ? 'desk:grid-cols-3' : ''}`}>
                {first.map((clip) => (
                  <AwaitingClip key={clip.clip_id} clip={clip} named={!found} brand={brand} codes={codes} locale={locale} />
                ))}
              </ul>
              {show === undefined && awaiting > first.length ? (
                <div>
                  <Link href={`/brand/clips?show=awaiting${campaignId ? `&campaign=${campaignId}` : ''}`} className={buttonClass('secondary')}>
                    {t('awaitingAll')}
                  </Link>
                </div>
              ) : null}
            </section>
          ) : null}
          {rows.length > 0 ? (
            <section aria-label={t('title')} className={`${surfaceClass} px-4 md:px-5`}>
              {rows.some((clip) => !clip.client_can_review) ? <p className="text-small border-b border-line-soft py-3 text-muted">{t('agencyAlone')}</p> : null}
              {!mayReview && rows.some((clip) => clip.client_can_review) ? <p className="text-small border-b border-line-soft py-3 text-muted">{t('noPermission')}</p> : null}
              <ul aria-label={t('title')} className="flex min-w-0 flex-col">
                {rows.map((clip) => (
                  <BrandClipRow key={clip.clip_id} clip={clip} result={figures.get(clip.clip_id)} named={!found} brand={brand} codes={codes} locale={locale} />
                ))}
              </ul>
            </section>
          ) : first.length > 0 ? null : (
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
