import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { agencyHas } from '@/lib/auth/permissions';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { appealsQueue, openAppealCount } from '@/lib/results/data';
import { appealShows } from '@/lib/results/vocabulary';
import { choiceParam, pageParam } from '@/lib/validation/campaigns';
import { AppealItem } from '@/components/appeals/appeal-item';
import { FilterLinks } from '@/components/campaigns/filter-links';
import { Pager } from '@/components/campaigns/pager';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'appeals' }, ({ t }) => t('appeals.admin.title'));

/** Appeals against rejections and reversals, the longest waiting first. Campaign managers decide; reviewers and community read. */
export default async function AppealsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/appeals', ['campaign_manager', 'reviewer', 'community']);
  const show = choiceParam(query('show') ?? undefined, appealShows) ?? 'open';
  const shown = show === 'open' ? undefined : show;
  const page = pageParam(query('page') ?? undefined);
  const [appeals, open] = await Promise.all([appealsQueue({ show, page }), openAppealCount()]);
  const canOpenClip = agencyHas(context, ['campaign_manager', 'reviewer']);
  const t = await getTranslations('appeals.admin');
  const tp = await getTranslations('panel');

  return (
    <PanelShell context={context} panel="admin" current="appeals">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('lead')} />
      <Stage compact titleAs="h2" title={t('stage', { count: open, shown: formatCount(open) })}>
        <p className="text-body max-w-[60ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <FilterLinks
        label={t('filter')}
        pathname="/admin/appeals"
        param="show"
        current={shown}
        options={appealShows.map((value) => ({ value: value === 'open' ? undefined : value, label: t(`show.${value}`) }))}
      />
      {appeals.rows.length > 0 ? (
        <ul aria-label={t(`show.${show}`)} className="flex min-w-0 flex-col gap-4">
          {appeals.rows.map((appeal) => (
            <AppealItem key={appeal.appeal_id} appeal={appeal} canOpenClip={canOpenClip} locale={locale} />
          ))}
        </ul>
      ) : (
        <EmptyState icon="scale" title={t(show === 'open' ? 'empty.open' : 'empty.other')} body={t('empty.body')} />
      )}
      <Pager pathname="/admin/appeals" query={{ show: shown }} page={page} hasPrevious={appeals.hasPrevious} hasNext={appeals.hasNext} />
    </PanelShell>
  );
}
