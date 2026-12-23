import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { allArticles } from '@/lib/support/data';
import { BackLink } from '@/components/campaigns/back-link';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
import { ArticleForm } from '@/components/support/article-form';
import { Card } from '@/components/ui/card';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'content' }, ({ t }) => t('learning.admin.newTitle'));

export default async function NewArticlePage(props: PageProps) {
  await pageStart(props);
  const context = await requireAgency('/admin/content/new', ['community']);
  const t = await getTranslations('learning.admin');
  const last = Math.max(0, ...(await allArticles()).map((item) => item.sort));
  return (
    <PanelShell context={context} panel="admin" current="content">
      <PageHeader eyebrow={t('title')} title={t('newTitle')} action={<BackLink href="/admin/content" label={t('back')} />} />
      <Stage compact titleAs="h2" title={t('newStage')}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('newStageLead')}</p>
      </Stage>
      <Card>
        <ArticleForm nextSort={Math.min(9999, last + 10)} />
      </Card>
    </PanelShell>
  );
}
