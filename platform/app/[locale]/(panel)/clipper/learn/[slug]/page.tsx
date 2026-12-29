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
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { surfaceClass } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { formatCount } from '@/lib/money';

const find = async (slug: string) => {
  const all = await articlesFor('clipper');
  const index = all.findIndex((item) => item.slug === slug);
  return index < 0 ? null : { item: all[index]!, next: all[index + 1], all };
};

export const generateMetadata = panelMetadata<{ slug: string }>({ panel: 'clipper', section: 'learn' }, async ({ params, locale }) => {
  const found = await find(params.slug);
  return found && namedIn(locale, { ar: found.item.title_ar, en: found.item.title_en });
});

/** One guide to read, the way to the next, and beside it the others. */
export default async function LearnArticlePage(props: PageProps<{ slug: string }>) {
  const { locale, params } = await pageStart(props);
  const context = await requireClipper(`/clipper/learn/${params.slug}`);
  const found = await find(params.slug);
  if (!found) notFound();
  const { item, next, all } = found;
  const t = await getTranslations('learning');
  return (
    <PanelShell context={context} panel="clipper" current="learn">
      <div className="-my-2 sm:-ms-4">
        <BackLink href="/clipper/learn" label={t('back')} />
      </div>
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_320px] desk:items-start">
        <article className={`${surfaceClass} flex flex-col gap-5 p-4 md:p-8`}>
          <PageHeader title={<LocalText ar={item.title_ar} en={item.title_en} locale={locale} />} lead={t('updated', { date: formatDate(item.updated_at, locale) })} />
          <div className="max-w-[68ch] border-t border-line-soft pt-5 text-[16px] leading-[1.9]">
            <LongText ar={item.body_ar} en={item.body_en} locale={locale} />
          </div>
          <div className="flex flex-col items-start gap-1 border-t border-line-soft pt-4">
            <p className="text-label text-muted">{t(next ? 'next' : 'last')}</p>
            <Link href={next ? `/clipper/learn/${next.slug}` : '/clipper/campaigns'} className="text-body inline-flex min-h-11 items-center gap-1.5 font-semibold text-blue-700 underline-offset-4 hover:underline">
              {next ? <LocalText ar={next.title_ar} en={next.title_en} locale={locale} /> : t('toCampaigns')}
              <Icon name="arrow" flip className="size-[18px] shrink-0" />
            </Link>
          </div>
        </article>
        {all.length > 1 ? (
          <nav aria-label={t('title')} className={surfaceClass}>
            <ol className="flex flex-col p-2">
              {all.map((other, index) => {
                const here = other.slug === item.slug;
                return (
                  <li key={other.id}>
                    <Link
                      href={`/clipper/learn/${other.slug}`}
                      aria-current={here ? 'page' : undefined}
                      className={`text-small flex min-h-11 items-baseline gap-3 rounded-control px-3 py-2.5 ${here ? 'bg-blue-100 font-semibold text-blue-700' : 'hover:bg-line-soft'}`}
                    >
                      <span className="num font-bold">{formatCount(index + 1)}</span>
                      <span className="min-w-0 [overflow-wrap:anywhere]">
                        <LocalText ar={other.title_ar} en={other.title_en} locale={locale} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}
      </div>
    </PanelShell>
  );
}
