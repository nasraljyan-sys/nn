import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { articlesFor } from '@/lib/support/data';
import { LocalText } from '@/components/campaigns/long-text';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'learn' }, ({ t }) => t('learning.title'));

/** The guides the agency wrote for clippers, in the order it chose. */
export default async function LearnPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper/learn');
  const t = await getTranslations('learning');
  const tp = await getTranslations('panel');
  const articles = await articlesFor('clipper');
  return (
    <PanelShell context={context} panel="clipper" current="learn">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage', { count: articles.length, shown: formatCount(articles.length) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      {articles.length > 0 ? (
        <Card>
          <ol aria-label={t('title')} className="flex min-w-0 flex-col divide-y divide-line-soft">
            {articles.map((item) => (
              <li key={item.id} className="py-1">
                <Link
                  href={`/clipper/learn/${item.slug}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-control px-2 font-semibold transition-colors duration-100 hover:bg-line-soft"
                >
                  <LocalText ar={item.title_ar} en={item.title_en} locale={locale} />
                  <Icon name="arrow" flip className="size-5 shrink-0 text-blue-700" />
                </Link>
              </li>
            ))}
          </ol>
        </Card>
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
