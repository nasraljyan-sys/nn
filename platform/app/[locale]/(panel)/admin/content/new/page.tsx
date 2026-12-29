import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { allArticles } from '@/lib/support/data';
import { BackLink } from '@/components/campaigns/back-link';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { ArticleForm } from '@/components/support/article-form';
import { surfaceClass } from '@/components/ui/card';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'content' }, ({ t }) => t('learning.admin.newTitle'));

export default async function NewArticlePage(props: PageProps) {
  await pageStart(props);
  const context = await requireAgency('/admin/content/new', ['community']);
  const t = await getTranslations('learning.admin');
  const last = Math.max(0, ...(await allArticles()).map((item) => item.sort));
  return (
    <PanelShell context={context} panel="admin" current="content">
      <PageHeader title={t('newTitle')} lead={`${t('newStage')}. ${t('newStageLead')}`} action={<BackLink href="/admin/content" label={t('back')} />} />
      <section className={surfaceClass}>
        <ArticleForm nextSort={Math.min(9999, last + 10)} />
      </section>
    </PanelShell>
  );
}
