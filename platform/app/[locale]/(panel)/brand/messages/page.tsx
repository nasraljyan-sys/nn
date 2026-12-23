import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { panelMetadata } from '@/lib/panel/metadata';
import { articlesFor, myTickets } from '@/lib/support/data';
import { Fold } from '@/components/campaigns/fold';
import { LocalText, LongText } from '@/components/campaigns/long-text';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { MyTickets } from '@/components/support/my-tickets';
import { Card } from '@/components/ui/card';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'messages' }, ({ t }) => t('support.brand.title'));

/** What this member of the client wrote to the agency, and the answers it wrote once for every client. */
export default async function BrandMessagesPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/messages');
  const t = await getTranslations('support.brand');
  const tp = await getTranslations('panel');
  const [tickets, articles] = await Promise.all([myTickets(brand.org_id), articlesFor('brand')]);
  return (
    <PanelShell context={context} panel="brand" current="messages">
      <PageHeader eyebrow={tp('brand.eyebrow')} title={t('title')} lead={t('lead')} />
      <MyTickets tickets={tickets} orgId={brand.org_id} base="/brand/messages" locale={locale} />
      {articles.length > 0 ? (
        <Card title={t('articles')} lead={t('articlesLead')}>
          {articles.map((item) => (
            <Fold key={item.id} summary={<LocalText ar={item.title_ar} en={item.title_en} locale={locale} />}>
              <LongText ar={item.body_ar} en={item.body_en} locale={locale} />
            </Fold>
          ))}
        </Card>
      ) : null}
    </PanelShell>
  );
}
