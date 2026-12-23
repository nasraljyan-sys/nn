import { getTranslations } from 'next-intl/server';
import { requireClipper } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { myClipperProfile } from '@/lib/campaigns/people-data';
import { submitChoices } from '@/lib/clips/data';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { myClipperApplication } from '@/lib/panel/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { StandingNotice } from '@/components/clipper-campaigns/standing-notice';
import { standingKindOf } from '@/components/clipper-campaigns/view';
import { SubmitForm } from '@/components/clipper-clips/submit-form';
import { BackLink } from '@/components/campaigns/back-link';
import { LocalText } from '@/components/campaigns/long-text';
import { PlatformMarks } from '@/components/campaigns/platform-marks';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'clipper', section: 'clips' }, ({ t }) => t('clipperClips.submit.title'));

/** Submitting a published clip: the campaign, the link, and the verified account it was published from. */
export default async function SubmitClipPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireClipper('/clipper/clips/submit');
  const standing = context.clipper?.status ?? 'applied';
  const t = await getTranslations('clipperClips.submit');
  const tp = await getTranslations('panel');
  const header = <PageHeader eyebrow={tp('clipper.eyebrow')} title={t('title')} lead={standing === 'approved' ? t('lead') : undefined} action={<BackLink href="/clipper/clips" label={t('back')} />} />;
  if (standing !== 'approved') {
    const [applicant, profile] = await Promise.all([standing === 'applied' ? myClipperApplication(context.user_id) : null, standing === 'suspended' ? myClipperProfile() : null]);
    return (
      <PanelShell context={context} panel="clipper" current="clips">
        {header}
        <StandingNotice kind={standingKindOf(standing, applicant?.application?.status ?? null)} reason={profile?.suspension_reason} />
      </PanelShell>
    );
  }

  const { campaigns, accounts } = await submitChoices();
  const open = campaigns.filter((campaign) => campaign.standing === 'open');
  // Campaigns the clipper left are not theirs to submit to; the others say why they take nothing now.
  const shut = campaigns.flatMap(({ standing: why, ...campaign }) => (why === 'open' || why === 'not_joined' ? [] : [{ ...campaign, why }]));
  const missing = open.length + shut.length === 0 ? 'campaigns' : accounts.length === 0 ? 'accounts' : null;

  return (
    <PanelShell context={context} panel="clipper" current="clips">
      {header}
      <Stage compact titleAs="h2" title={t('stage.open', { count: open.length, shown: formatCount(open.length) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t(open.length > 0 ? 'stage.lead' : 'stage.none')}</p>
      </Stage>
      {missing ? (
        <EmptyState
          icon={missing === 'campaigns' ? 'megaphone' : 'link'}
          title={t(`empty.${missing}Title`)}
          body={t(`empty.${missing}Body`)}
          action={
            <Link href={`/clipper/${missing}`} className={buttonClass()}>
              {t(`empty.${missing}Action`)}
            </Link>
          }
        />
      ) : open.length > 0 ? (
        <Card title={t('form.title')}>
          <SubmitForm
            locale={locale}
            preselected={query('campaign')}
            campaigns={open.map(({ id, title_ar, title_en, platforms }) => ({
              id,
              platforms,
              label: (
                <span className="flex flex-col gap-1.5">
                  <LocalText ar={title_ar} en={title_en} locale={locale} />
                  <PlatformMarks platforms={platforms} />
                </span>
              ),
            }))}
            accounts={accounts.map(({ account_id, platform, handle }) => ({ id: account_id, platform, handle }))}
          />
        </Card>
      ) : null}
      {shut.length > 0 ? (
        <Card title={t('notOpen.title')}>
          <ul className="flex min-w-0 flex-col">
            {shut.map(({ id, title_ar, title_en, why }) => (
              <li key={id} className="flex flex-col gap-1 border-b border-line-soft py-3 first:pt-0 last:border-0 last:pb-0">
                <span className="text-body font-semibold">
                  <LocalText ar={title_ar} en={title_en} locale={locale} />
                </span>
                <span className="text-small text-muted">{t(`notOpen.${why}`)}</span>
                {why === 'terms_outdated' ? (
                  <Link href={`/clipper/campaigns/${id}#join`} className="text-small inline-flex min-h-11 items-center self-start font-semibold text-blue-700 underline-offset-4 hover:underline">
                    {t('notOpen.read')}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </PanelShell>
  );
}
