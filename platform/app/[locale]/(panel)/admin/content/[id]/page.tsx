import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { publishArticleAction } from '@/lib/support/actions';
import { article } from '@/lib/support/data';
import { BackLink } from '@/components/campaigns/back-link';
import { CommandButton } from '@/components/campaigns/command-button';
import { DoneAlert } from '@/components/campaigns/done-alert';
import { Fold } from '@/components/campaigns/fold';
import { LocalText, LongText } from '@/components/campaigns/long-text';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
import { ArticleForm } from '@/components/support/article-form';
import { Card } from '@/components/ui/card';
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
        eyebrow={t(`for.${item.audience}`)}
        title={<LocalText ar={item.title_ar} en={item.title_en} locale={locale} />}
        chip={<StatusChip tone={item.published ? 'ok' : 'wait'}>{t(state)}</StatusChip>}
        action={<BackLink href="/admin/content" label={t('back')} />}
      />
      {item.published ? null : <DoneAlert done={query('done')} messages={{ created: t('created') }} />}
      <Stage compact titleAs="h2" title={t(`state.${state}`)}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(`state.${state}Lead`)}</p>
      </Stage>
      <Card title={t('visibility')}>
        <CommandButton
          key={state}
          action={publishArticleAction}
          hidden={{ article_id: item.id, published: String(!item.published) }}
          label={t(turn)}
          pending={t('saving')}
          variant={item.published ? 'secondary' : 'primary'}
          confirm={{ question: t(`${turn}Ask`), yes: t(`${turn}Yes`), no: t('no') }}
        />
        <Fold summary={t('preview')}>
          <LongText ar={item.body_ar} en={item.body_en} locale={locale} />
        </Fold>
      </Card>
      <Card title={t('words')}>
        <ArticleForm article={item} />
      </Card>
    </PanelShell>
  );
}
