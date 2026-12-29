import { getTranslations } from 'next-intl/server';
import { emailsLeave, settings } from '@/lib/administration/data';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { eventTexts } from '@/lib/notices/data';
import { eventKeyOf, eventPanels } from '@/lib/notices/vocabulary';
import { panelMetadata } from '@/lib/panel/metadata';
import { BackLink } from '@/components/campaigns/back-link';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Mark, QueueHead } from '@/components/finance/queue-parts';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { surfaceClass } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';

// Only the owner has the settings in their menu, and only the owner may open this page.
export const generateMetadata = panelMetadata({ panel: 'admin', section: 'settings' }, ({ t }) => t('noticeTexts.title'));

const grid = 'desk:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_20px] desk:gap-x-5';

/** Every event that tells somebody something, and which of them the owner has worded. */
export default async function NotificationTextsPage(props: PageProps) {
  const { query } = await pageStart(props);
  const context = await requireAgency('/admin/notifications/templates', []);
  const t = await getTranslations('noticeTexts');
  const [events, mail] = await Promise.all([eventTexts(), settings().then(emailsLeave)]);
  const asked = query('for');
  const audience = eventPanels.find((value) => value === asked);
  const rows = events.filter((event) => audience === undefined || event.panel === audience);
  const own = events.filter((event) => event.texts.in_app || event.texts.email).length;
  return (
    <PanelShell context={context} panel="admin" current="notifications">
      <PageHeader title={t('title')} lead={t('lead')} action={<BackLink href="/admin/notifications" label={t('back')} />} />
      <Mark tone="quiet" icon="info">
        {t(mail ? 'mail.on' : 'mail.off')}
      </Mark>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <FilterLinks
          label={t('for')}
          pathname="/admin/notifications/templates"
          param="for"
          current={audience}
          options={[{ value: undefined, label: t('panels.all') }, ...eventPanels.map((value) => ({ value, label: t(`panels.${value}`) }))]}
        />
        <p className="text-small text-muted">{t('stage', { count: own, shown: formatCount(own) })}</p>
      </div>
      <div className={`${surfaceClass} overflow-hidden`}>
        <QueueHead className={grid} names={[t('columns.event'), t('for'), t('inAppTitle'), t('emailTitle')]} />
        <ul aria-label={t('title')} className="flex min-w-0 flex-col divide-y divide-line-soft">
          {rows.map(({ kind, panel, texts }) => (
            <li key={kind} className={`text-small relative grid min-w-0 grid-cols-[minmax(0,1fr)_20px] items-center gap-x-3 gap-y-1 px-4 py-2.5 transition-colors duration-100 hover:bg-paper md:px-5 ${grid}`}>
              {/* The whole row leads to the event's words. */}
              <Link href={`/admin/notifications/templates/${eventKeyOf(kind)}`} className="min-w-0 leading-snug font-semibold after:absolute after:inset-0 after:content-['']">
                {t(`events.${eventKeyOf(kind)}`)}
              </Link>
              <span className="text-label text-muted max-desk:order-3 max-desk:col-span-2">{t(`panels.${panel}`)}</span>
              <span className={texts.in_app ? 'max-desk:order-4 max-desk:col-span-2' : 'text-label text-muted max-desk:hidden'}>
                {texts.in_app ? <StatusChip tone={texts.in_app.active ? 'info' : 'mute'}>{t(texts.in_app.active ? 'ownText' : 'ownTextOff')}</StatusChip> : t('ready')}
              </span>
              <span className={texts.email ? 'max-desk:order-5 max-desk:col-span-2' : 'text-label text-muted max-desk:hidden'}>
                {texts.email ? <StatusChip tone={texts.email.active ? 'info' : 'mute'}>{t(texts.email.active ? 'email' : 'emailOff')}</StatusChip> : t('noEmail')}
              </span>
              <Icon name="chevron" className="size-5 text-muted ltr:-rotate-90 rtl:rotate-90" />
            </li>
          ))}
        </ul>
      </div>
    </PanelShell>
  );
}
