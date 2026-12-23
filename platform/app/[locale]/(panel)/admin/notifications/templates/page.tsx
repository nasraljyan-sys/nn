import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { eventTexts } from '@/lib/notices/data';
import { eventKeyOf, eventPanels } from '@/lib/notices/vocabulary';
import { panelMetadata } from '@/lib/panel/metadata';
import { BackLink } from '@/components/campaigns/back-link';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';

// Only the owner has the settings in their menu, and only the owner may open this page.
export const generateMetadata = panelMetadata({ panel: 'admin', section: 'settings' }, ({ t }) => t('noticeTexts.title'));

/** Every event that tells somebody something, and which of them the owner has worded. */
export default async function NotificationTextsPage(props: PageProps) {
  const { query } = await pageStart(props);
  const context = await requireAgency('/admin/notifications/templates', []);
  const t = await getTranslations('noticeTexts');
  const events = await eventTexts();
  const asked = query('for');
  const audience = eventPanels.find((value) => value === asked);
  const rows = events.filter((event) => audience === undefined || event.panel === audience);
  const own = events.filter((event) => event.texts.in_app || event.texts.email).length;
  return (
    <PanelShell context={context} panel="admin" current="notifications">
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} lead={t('lead')} action={<BackLink href="/admin/notifications" label={t('back')} />} />
      <Stage compact titleAs="h2" title={t('stage', { count: own, shown: formatCount(own) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <FilterLinks
        label={t('for')}
        pathname="/admin/notifications/templates"
        param="for"
        current={audience}
        options={[{ value: undefined, label: t('panels.all') }, ...eventPanels.map((value) => ({ value, label: t(`panels.${value}`) }))]}
      />
      <Card>
        <ul aria-label={t('title')} className="flex min-w-0 flex-col divide-y divide-line-soft">
          {rows.map(({ kind, panel, texts }) => (
            <li key={kind} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1">
              <Link href={`/admin/notifications/templates/${eventKeyOf(kind)}`} className="inline-flex min-h-11 min-w-0 items-center font-semibold text-blue-700 underline-offset-4 hover:underline">
                {t(`events.${eventKeyOf(kind)}`)}
              </Link>
              <span className="flex flex-wrap items-center gap-2">
                {audience === undefined ? <span className="text-label text-muted">{t(`panels.${panel}`)}</span> : null}
                {texts.in_app ? <StatusChip tone={texts.in_app.active ? 'info' : 'mute'}>{t(texts.in_app.active ? 'ownText' : 'ownTextOff')}</StatusChip> : null}
                {texts.email ? <StatusChip tone={texts.email.active ? 'info' : 'mute'}>{t(texts.email.active ? 'email' : 'emailOff')}</StatusChip> : null}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </PanelShell>
  );
}
