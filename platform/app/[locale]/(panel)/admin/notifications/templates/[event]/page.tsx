import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { emailsLeave, settings } from '@/lib/administration/data';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { eventTexts } from '@/lib/notices/data';
import { eventKeyOf, eventKinds } from '@/lib/notices/vocabulary';
import { panelMetadata } from '@/lib/panel/metadata';
import { BackLink } from '@/components/campaigns/back-link';
import { TemplateForm } from '@/components/notices/template-form';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';

const kindIn = (key: string) => eventKinds.find((kind) => eventKeyOf(kind) === key);

export const generateMetadata = panelMetadata<{ event: string }>({ panel: 'admin', section: 'settings' }, ({ t, params }) => {
  const kind = kindIn(params.event);
  return kind ? t(`noticeTexts.events.${eventKeyOf(kind)}`) : null;
});

/** The owner's words for one event, inside the platform and by email. */
export default async function NotificationTextPage(props: PageProps<{ event: string }>) {
  const { params } = await pageStart(props);
  const context = await requireAgency(`/admin/notifications/templates/${params.event}`, []);
  const kind = kindIn(params.event);
  const event = kind ? (await eventTexts()).find((row) => row.kind === kind) : undefined;
  if (!kind || !event) notFound();
  const t = await getTranslations('noticeTexts');
  const mail = emailsLeave(await settings());
  const state = event.texts.in_app?.active ? 'own' : 'builtIn';
  return (
    <PanelShell context={context} panel="admin" current="notifications">
      <PageHeader
        title={t(`events.${eventKeyOf(kind)}`)}
        chip={<StatusChip tone={state === 'own' ? 'info' : 'mute'}>{t(`now.${state}`)}</StatusChip>}
        lead={`${t('for')}: ${t(`panels.${event.panel}`)}. ${t(`now.${state}Lead`)}`}
        action={<BackLink href="/admin/notifications/templates" label={t('backToList')} />}
      />
      <Card title={t('inAppTitle')} lead={t('inAppLead')}>
        <TemplateForm kind={kind} channel="in_app" hasCode={event.has_code} own={event.texts.in_app ?? null} />
      </Card>
      <Card title={t('emailTitle')} lead={mail ? t('emailLead') : `${t('emailLead')} ${t('mail.off')}`}>
        <TemplateForm kind={kind} channel="email" hasCode={event.has_code} own={event.texts.email ?? null} />
      </Card>
    </PanelShell>
  );
}
