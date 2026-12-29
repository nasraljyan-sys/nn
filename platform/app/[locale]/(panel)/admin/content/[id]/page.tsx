import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDate } from '@/lib/format';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { publishArticleAction } from '@/lib/support/actions';
import { article } from '@/lib/support/data';
import { BackLink } from '@/components/campaigns/back-link';
import { CommandButton } from '@/components/campaigns/command-button';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { LocalText, LongText } from '@/components/campaigns/long-text';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { ArticleForm } from '@/components/support/article-form';
import { Card, surfaceClass } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'content' }, async ({ params, locale }) => {
  const item = await article(params.id);
  return item && namedIn(locale, { ar: item.title_ar, en: item.title_en });
});

/** One article: its words, and whether anybody reads it. */
export default async function ArticlePage(props: PageProps<{ id: string }>) {
  const { locale, params, query } = await pageStart(props);
  const context = await requireAgency(`/admin/content/${params.id}`, ['community']);
  const item = await article(params.id);
  if (!item) notFound();
  const t = await getTranslations('learning.admin');
  const state = item.published ? 'published' : 'draft';
  const turn = item.published ? 'unpublish' : 'publish';
  return (
    <PanelShell context={context} panel="admin" current="content">
      <PageHeader
        title={<LocalText ar={item.title_ar} en={item.title_en} locale={locale} />}
        chip={<StatusChip tone={item.published ? 'ok' : 'mute'}>{t(state)}</StatusChip>}
        lead={`${t(`for.${item.audience}`)} · ${t('updated', { date: formatDate(item.updated_at, locale) })}`}
        action={<BackLink href="/admin/content" label={t('back')} />}
      />
      {item.published ? null : <DoneAlert done={query('done')} messages={{ created: t('created') }} />}
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_300px] desk:items-start">
        <section aria-label={t('words')} className={surfaceClass}>
          <ArticleForm article={item} />
        </section>
        <div className="flex min-w-0 flex-col gap-4 md:gap-5 max-desk:contents">
          <Card title={t(`state.${state}`)} lead={t(`state.${state}Lead`)} className="max-desk:order-first">
            <CommandButton
              key={state}
              action={publishArticleAction}
              hidden={{ article_id: item.id, published: String(!item.published) }}
              label={t(turn)}
              pending={t('saving')}
              variant={item.published ? 'secondary' : 'primary'}
              confirm={{ question: t(`${turn}Ask`), yes: t(`${turn}Yes`), no: t('no') }}
            />
          </Card>
          <Card title={t('preview')}>
            <div className="flex min-w-0 flex-col gap-2 border-t border-line-soft pt-4">
              <p className="t-h4 [overflow-wrap:anywhere]">
                <LocalText ar={item.title_ar} en={item.title_en} locale={locale} />
              </p>
              <LongText ar={item.body_ar} en={item.body_en} locale={locale} />
            </div>
          </Card>
        </div>
      </div>
    </PanelShell>
  );
}
