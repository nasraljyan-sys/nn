import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { applicationAnswersOf } from '@/lib/campaigns/narrow';
import { formatDate } from '@/lib/format';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { buttonClass } from '@/components/ui/button';
import { FreeText } from '@/components/campaigns/long-text';
import { surfaceClass } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { ApplicationForm } from '@/components/panel/application-form';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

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
        <PageHeader title={t('title')} />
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
      <PageHeader title={t('title')} />
      <div className="grid min-w-0 gap-4 md:gap-5 desk:grid-cols-[minmax(0,1fr)_320px] desk:items-start">
        <section className={`${surfaceClass} flex flex-col gap-3 p-4 md:p-5 desk:sticky desk:top-6 desk:order-last`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StatusChip tone={pending ? 'wait' : rejected ? 'no' : 'info'}>{pending ? ts('pending') : rejected ? ts('rejected') : ts('draft')}</StatusChip>
            {application ? <span className="text-label text-muted">{t('sentOn', { date: formatDate(application.created_at, locale) })}</span> : null}
          </div>
          <p className="text-body font-semibold">{pending ? t('stagePending') : rejected ? t('stageRejected') : t('stageNew')}</p>
          {rejected && application?.decision_note ? (
            <div className="text-small border-s-2 border-line ps-3">
              <p className="font-semibold text-muted">{t('decisionNote')}</p>
              <FreeText text={application.decision_note} />
            </div>
          ) : null}
          <p className="text-small text-muted">{t('lead')}</p>
        </section>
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
      </div>
    </PanelShell>
  );
}
