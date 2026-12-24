import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { articlesFor } from '@/lib/support/data';
import { BackLink } from '@/components/campaigns/back-link';
import { LocalText, LongText } from '@/components/campaigns/long-text';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
import { Card } from '@/components/ui/card';

const find = async (slug: string) => {
  const all = await articlesFor('clipper');
  const index = all.findIndex((item) => item.slug === slug);
  return index < 0 ? null : { item: all[index]!, next: all[index + 1] };
};

export const generateMetadata = panelMetadata<{ slug: string }>({ panel: 'clipper', section: 'learn' }, async ({ params, locale }) => {
  const found = await find(params.slug);
  return found && namedIn(locale, { ar: found.item.title_ar, en: found.item.title_en });
});

/** One guide, and the way to the next. */
export default async function LearnArticlePage(props: PageProps<{ slug: string }>) {
  const { locale, params } = await pageStart(props);
  const context = await requireClipper(`/clipper/learn/${params.slug}`);
  const found = await find(params.slug);
  if (!found) notFound();
  const { item, next } = found;
  const t = await getTranslations('learning');
  return (
    <PanelShell context={context} panel="clipper" current="learn">
      <PageHeader
        eyebrow={t('title')}
        title={<LocalText ar={item.title_ar} en={item.title_en} locale={locale} />}
        lead={t('updated', { date: formatDate(item.updated_at, locale) })}
        action={<BackLink href="/clipper/learn" label={t('back')} />}
      />
      <Card>
        <LongText ar={item.body_ar} en={item.body_en} locale={locale} />
      </Card>
      <Stage compact titleAs="h2" title={t(next ? 'next' : 'last')}>
        <p className="text-body">
          <Link href={next ? `/clipper/learn/${next.slug}` : '/clipper/campaigns'} className="inline-flex min-h-11 items-center font-semibold text-blue-700 underline underline-offset-4">
            {next ? <LocalText ar={next.title_ar} en={next.title_en} locale={locale} /> : t('toCampaigns')}
          </Link>
        </p>
      </Stage>
    </PanelShell>
  );
}
