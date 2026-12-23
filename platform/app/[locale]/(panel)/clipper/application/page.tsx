import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { applicationAnswersOf } from '@/lib/campaigns/narrow';
import { formatDate } from '@/lib/format';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { ApplicationForm } from '@/components/panel/application-form';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: '' }, ({ t }) => t('application.title'));

export default async function ClipperApplicationPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const context = await requireClipper('/clipper/application');
  const t = await getTranslations('application');
  const tp = await getTranslations('panel');
  const ts = await getTranslations('status');

  if (context.clipper?.status !== 'applied') {
    return (
      <PanelShell context={context} panel="clipper" current="application">
        <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} />
        <EmptyState
          icon="check"
          title={context.clipper?.status === 'approved' ? t('approvedTitle') : tp(`clipper.status.${context.clipper?.status ?? 'suspended'}`)}
          body={context.clipper?.status === 'approved' ? t('approvedBody') : tp(`clipper.statusLead.${context.clipper?.status ?? 'suspended'}`)}
          action={
            <Link href="/clipper" className={buttonClass('secondary')}>
              {t('backHome')}
            </Link>
          }
        />
      </PanelShell>
    );
  }

  const { profile, application, minAge } = await myClipperApplication(context.user_id);
  const pending = application?.status === 'pending';
  const rejected = application?.status === 'rejected';
  // A pending application is edited in place; after a rejection the form starts from the old answers.
  const previous = application && (pending || rejected) ? application : null;

  return (
    <PanelShell context={context} panel="clipper" current="application">
      <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact>
        <div className="flex flex-wrap items-center gap-3">
          <StatusChip tone={pending ? 'wait' : rejected ? 'no' : 'info'}>
            {pending ? ts('pending') : rejected ? ts('rejected') : ts('draft')}
          </StatusChip>
          {application ? <span className="text-small text-blue-on">{t('sentOn', { date: formatDate(application.created_at, locale) })}</span> : null}
        </div>
        <p className="text-body max-w-[60ch]">{pending ? t('stagePending') : rejected ? t('stageRejected') : t('stageNew')}</p>
        {rejected && application?.decision_note ? (
          <p className="text-small max-w-[60ch] text-blue-on">
            <span className="font-bold text-surface">{t('decisionNote')}: </span>
            {application.decision_note}
          </p>
        ) : null}
      </Stage>
      <Card>
        <ApplicationForm
          editing={pending}
          minAge={minAge}
          defaults={{
            display_name: profile?.display_name ?? context.clipper.display_name,
            country: profile?.country ?? '',
            city: profile?.city ?? '',
            bio: profile?.bio ?? '',
            accounts: applicationAnswersOf(previous?.answers).accounts,
            sample_links: previous?.sample_links ?? [],
          }}
        />
      </Card>
    </PanelShell>
  );
}
