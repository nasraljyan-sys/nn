import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { allArticles } from '@/lib/support/data';
import { audiences } from '@/lib/support/vocabulary';
import { LocalText } from '@/components/campaigns/long-text';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'content' }, ({ t }) => t('learning.admin.title'));

/** Everything written for clippers and for clients, drafts included. */
export default async function AdminContentPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/content', ['community']);
  const t = await getTranslations('learning.admin');
  const tp = await getTranslations('panel');
  const articles = await allArticles();
  const published = articles.filter((item) => item.published).length;
  const add = (
    <Link href="/admin/content/new" className={buttonClass()}>
      <Icon name="plus" />
      {t('add')}
    </Link>
  );
  return (
    <PanelShell context={context} panel="admin" current="content">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} action={articles.length > 0 ? add : undefined} />
      <Stage compact titleAs="h2" title={t('stage', { count: published, shown: formatCount(published) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      {articles.length === 0 ? <EmptyState icon="book" title={t('emptyTitle')} body={t('emptyBody')} action={add} /> : null}
      {audiences.map((audience) => {
        const rows = articles.filter((item) => item.audience === audience);
        return rows.length > 0 ? (
          <Card key={audience} title={t(`for.${audience}`)} lead={t(`forLead.${audience}`)}>
            <ol className="flex min-w-0 flex-col divide-y divide-line-soft">
              {rows.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1">
                  <Link href={`/admin/content/${item.id}`} className="inline-flex min-h-11 min-w-0 items-center font-semibold text-blue-700 underline-offset-4 hover:underline">
                    <LocalText ar={item.title_ar} en={item.title_en} locale={locale} />
                  </Link>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-label text-muted">{t('updated', { date: formatDate(item.updated_at, locale) })}</span>
                    {item.title_en && item.body_en ? null : <StatusChip tone="mute">{t('noEnglish')}</StatusChip>}
                    <StatusChip tone={item.published ? 'ok' : 'wait'}>{t(item.published ? 'published' : 'draft')}</StatusChip>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        ) : null;
      })}
    </PanelShell>
  );
}
