import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip, type ChipTone } from '@/components/ui/status-chip';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

const tones: Record<string, ChipTone> = { applied: 'wait', approved: 'ok', suspended: 'no', banned: 'no' };

export const generateMetadata = panelMetadata({ panel: 'clipper', section: '' }, ({ t }) => t('panel.clipper.home.title'));

export default async function ClipperHomePage(props: PageProps) {
  await pageStart(props);
  const context = await requireClipper('/clipper');
  const t = await getTranslations('panel');
  const status = context.clipper?.status ?? 'applied';
  const { application } = status === 'applied' ? await myClipperApplication(context.user_id) : { application: null };
  const applicationSent = application?.status === 'pending';
  const rejected = application?.status === 'rejected';

  return (
    <PanelShell context={context} panel="clipper" current="">
      <PageHeader eyebrow={t('clipper.eyebrow')} title={t('clipper.home.title')} />
      <Stage titleAs="h2" title={t('greeting', { name: context.full_name ?? '' })}>
        <div>
          <StatusChip tone={rejected ? 'no' : (tones[status] ?? 'mute')}>
            {rejected ? t('clipper.home.rejectedTitle') : status === 'applied' && !applicationSent ? t('clipper.sections.application.nav') : t(`clipper.status.${status}`)}
          </StatusChip>
        </div>
        <p className="text-body max-w-[60ch] text-blue-on">
          {rejected ? t('clipper.home.rejectedBody') : status === 'applied' && !applicationSent ? t('clipper.home.needApplication') : t(`clipper.statusLead.${status}`)}
        </p>
        {status === 'applied' ? (
          <div>
            <Link href="/clipper/application" className={buttonClass('on-stage')}>
              {rejected ? t('clipper.home.viewApplication') : applicationSent ? t('clipper.home.editApplication') : t('clipper.home.completeApplication')}
            </Link>
          </div>
        ) : null}
      </Stage>
      {status === 'approved' ? (
        <EmptyState
          icon="megaphone"
          title={t('clipper.home.emptyTitle')}
          body={t('clipper.home.emptyBody')}
          action={
            <Link href="/clipper/campaigns" className={buttonClass()}>
              {t('clipper.home.browseCampaigns')}
            </Link>
          }
        />
      ) : null}
    </PanelShell>
  );
}
