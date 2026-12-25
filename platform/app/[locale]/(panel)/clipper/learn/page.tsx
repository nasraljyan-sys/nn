import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { articlesFor } from '@/lib/support/data';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignCover } from '@/components/clipper-campaigns/campaign-cover';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'learn' }, ({ t }) => t('learning.title'));

/** The guides the agency wrote for clippers, in the order it chose. */
export default async function LearnPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper/learn');
  const t = await getTranslations('learning');
  const articles = await articlesFor('clipper');
  return (
    <PanelShell context={context} panel="clipper" current="learn">
      <PageHeader title={t('title')} lead={t('lead')} />
      {articles.length > 0 ? (
        <section className={surfaceClass}>
          <p className="text-small border-b border-line px-4 py-3 text-muted md:px-5">
            <span className="font-semibold text-ink">{t('stage', { count: articles.length, shown: formatCount(articles.length) })}.</span> {t('stageLead')}
          </p>
          <ol aria-label={t('title')} className="flex min-w-0 flex-col divide-y divide-line-soft">
            {articles.map((item, index) => (
              <li key={item.id} className="group relative flex items-center gap-4 px-4 py-3.5 transition-colors duration-100 hover:bg-line-soft md:px-5">
                <CampaignCover seed={item.slug} className="flex size-14 shrink-0 items-center justify-center rounded-control">
                  <span aria-hidden="true" className="num text-[22px] leading-none font-black">
                    {formatCount(index + 1)}
                  </span>
                </CampaignCover>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <h2 className="t-h4 [overflow-wrap:anywhere]">
                    <Link href={`/clipper/learn/${item.slug}`} className="after:absolute after:inset-0 group-hover:text-blue-700">
                      <LocalText ar={item.title_ar} en={item.title_en} locale={locale} />
                    </Link>
                  </h2>
                  <p className="text-small line-clamp-1 max-w-[75ch] text-muted">
                    <LocalText ar={item.body_ar} en={item.body_en} locale={locale} />
                  </p>
                </div>
                <span className="text-label shrink-0 text-muted max-md:hidden">{t('updated', { date: formatDate(item.updated_at, locale) })}</span>
                <Icon name="arrow" flip className="size-5 shrink-0 text-blue-700" />
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <EmptyState
          icon="book"
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={
            <Link href="/clipper/support" className={buttonClass('secondary')}>
              {t('ask')}
            </Link>
          }
        />
      )}
    </PanelShell>
  );
}
