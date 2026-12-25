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
import { QueueHead } from '@/components/finance/queue-parts';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { buttonClass } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'content' }, ({ t }) => t('learning.admin.title'));

const grid = 'desk:grid-cols-[52px_minmax(0,1fr)_150px_150px_110px_20px] desk:gap-x-5';

/** Everything written for clippers and for clients, drafts included. */
export default async function AdminContentPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireAgency('/admin/content', ['community']);
  const t = await getTranslations('learning.admin');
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
      <PageHeader title={t('title')} lead={`${t('stage', { count: published, shown: formatCount(published) })}. ${t('stageLead')}`} action={articles.length > 0 ? add : undefined} />
      {articles.length === 0 ? (
        <div className={surfaceClass}>
          <EmptyState icon="book" title={t('emptyTitle')} body={t('emptyBody')} action={add} />
        </div>
      ) : (
        <div className={`${surfaceClass} overflow-hidden`}>
          <QueueHead className={grid} names={[t('columns.order'), t('columns.title'), t('columns.languages'), t('columns.updated'), t('columns.state')]} />
          {audiences.map((audience) => {
            const rows = articles.filter((item) => item.audience === audience);
            return rows.length > 0 ? (
              <section key={audience} aria-labelledby={`for-${audience}`} className="not-last:border-b not-last:border-line-soft">
                <div className="flex flex-wrap items-baseline gap-x-3 border-b border-line-soft bg-paper px-4 py-2 md:px-5">
                  <h2 id={`for-${audience}`} className="t-h4">
                    {t(`for.${audience}`)} <span className="num text-label font-semibold text-muted">{formatCount(rows.length)}</span>
                  </h2>
                  <p className="text-label text-muted">{t(`forLead.${audience}`)}</p>
                </div>
                <ol className="flex min-w-0 flex-col divide-y divide-line-soft">
                  {rows.map((item) => {
                    const english = Boolean(item.title_en && item.body_en);
                    return (
                      <li key={item.id} className={`text-small relative grid min-w-0 grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3 transition-colors duration-100 hover:bg-paper md:px-5 ${grid}`}>
                        <span className="font-semibold text-muted">
                          <span className="num">{formatCount(item.sort)}</span>
                        </span>
                        {/* The whole row leads to the editor; its name is the title. */}
                        <Link href={`/admin/content/${item.id}`} className="text-body min-w-0 leading-snug font-semibold [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-['']">
                          <LocalText ar={item.title_ar} en={item.title_en} locale={locale} />
                        </Link>
                        <span className={`text-label max-desk:order-4 max-desk:col-start-2 ${english ? 'text-muted' : 'font-semibold text-wait-fg'}`}>{t(english ? 'bothLanguages' : 'noEnglish')}</span>
                        <time dateTime={item.updated_at} className="text-label text-muted max-desk:order-5 max-desk:col-span-2 max-desk:col-start-2">
                          <span className="desk:hidden">{t('columns.updated')} </span>
                          {formatDate(item.updated_at, locale)}
                        </time>
                        <span className="max-desk:justify-self-end">
                          <StatusChip tone={item.published ? 'ok' : 'mute'}>{t(item.published ? 'published' : 'draft')}</StatusChip>
                        </span>
                        <Icon name="pencil" className="size-4.5 text-muted max-desk:hidden" />
                      </li>
                    );
                  })}
                </ol>
              </section>
            ) : null;
          })}
        </div>
      )}
    </PanelShell>
  );
}
