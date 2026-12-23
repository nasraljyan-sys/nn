import { getTranslations } from 'next-intl/server';
import { removeParticipantAction } from '@/lib/campaigns/actions';
import type { AgencyOffer } from '@/lib/campaigns/offers';
import type { CampaignRow, Page, Participant } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Pager } from '@/components/campaigns/pager';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { ClipperStatusChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { Card } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';

/** Who joined the campaign, on which version of the instructions, and taking somebody out of it. */
export async function ParticipantsSection({
  campaign,
  participants,
  joined,
  offers,
  query,
  locale,
}: {
  campaign: CampaignRow;
  participants: Page<Participant>;
  /** How many are in it now, whatever page is shown. */
  joined: number;
  offers: readonly AgencyOffer[];
  /** The other lists' places in the address, for the pager to keep. */
  query: Record<string, string | undefined>;
  locale: Locale;
}) {
  const t = await getTranslations('adminCampaigns.page.participants');
  const columns: Column<Participant>[] = [
    { key: 'clipper', header: t('clipper'), cell: (row) => <bdi className="font-semibold [overflow-wrap:anywhere]">{row.display_name}</bdi> },
    { key: 'status', header: t('status'), cell: (row) => <ParticipantChip status={row.status} /> },
    {
      key: 'version',
      header: t('version'),
      cell: (row) => (
        <span className="inline-flex flex-wrap items-center justify-end gap-2 desk:justify-start">
          <span className="num font-bold">{row.accepted_terms_version}</span>
          {row.status === 'joined' && campaign.current_terms_version !== null && row.accepted_terms_version < campaign.current_terms_version ? <StatusChip tone="wait">{t('behind')}</StatusChip> : null}
        </span>
      ),
    },
    { key: 'joined', header: t('joinedAt'), cell: (row) => <span className="whitespace-nowrap">{formatDate(row.joined_at, locale)}</span> },
    { key: 'account', header: t('account'), cell: (row) => <ClipperStatusChip status={row.clipper_status} /> },
  ];
  if (offers.includes('remove_participant')) {
    columns.push({
      key: 'actions',
      header: t('actions'),
      cell: (row) =>
        row.status === 'joined' ? (
          <ReasonDialog
            trigger={t('remove')}
            tone="danger"
            title={t('removeTitle')}
            body={<p>{t.rich('removeBody', { person: row.display_name, name: (chunks) => <bdi className="font-semibold text-ink">{chunks}</bdi> })}</p>}
            reasonLabel={t('removeReason')}
            reasonHint={t('removeHint')}
            confirm={t('removeYes')}
            pending={t('removing')}
            cancel={t('removeNo')}
            action={removeParticipantAction}
            hidden={{ campaign_id: campaign.id, clipper_id: row.clipper_id }}
          />
        ) : (
          <span aria-hidden="true">—</span>
        ),
    });
  }
  return (
    <section id="participants" className="scroll-mt-24">
      <Card title={t('title')} lead={participants.rows.length > 0 ? t('joined', { count: joined }) : undefined}>
        <DataTable
          caption={t('caption')}
          rows={participants.rows}
          rowKey={(row) => row.clipper_id}
          tableFrom="desk"
          columns={columns}
          empty={<EmptyState icon="users" level={3} title={t('emptyTitle')} body={t('emptyBody')} />}
        />
        <Pager
          pathname={`/admin/campaigns/${campaign.id}`}
          query={query}
          page={participants.page}
          hasPrevious={participants.hasPrevious}
          hasNext={participants.hasNext}
          param="people"
          anchor="participants"
        />
      </Card>
    </section>
  );
}
