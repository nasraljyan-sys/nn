import { getTranslations } from 'next-intl/server';
import { campaignTone, clientTone, clipperTone, fundingTone, participantTone } from '@/lib/campaigns/tones';
import type { CampaignStatus, ClientStatus, ClipperStatus, FundingState, ParticipantStatus } from '@/lib/campaigns/types';
import { StatusChip } from '@/components/ui/status-chip';

/**
 * The state of a campaign, of a clipper in it, of a clipper, of a client and of a campaign's
 * funding: always the same word and the same tone, in all three dashboards.
 */
export async function CampaignStatusChip({ status }: { status: CampaignStatus }) {
  const t = await getTranslations('campaigns.status');
  return <StatusChip tone={campaignTone[status]}>{t(status)}</StatusChip>;
}

export async function ParticipantChip({ status }: { status: ParticipantStatus }) {
  const t = await getTranslations('campaigns.participant');
  return <StatusChip tone={participantTone[status]}>{t(status)}</StatusChip>;
}

export async function ClipperStatusChip({ status }: { status: ClipperStatus }) {
  const t = await getTranslations('campaigns.clipperStatus');
  return <StatusChip tone={clipperTone[status]}>{t(status)}</StatusChip>;
}

export async function ClientStatusChip({ status }: { status: ClientStatus }) {
  const t = await getTranslations('campaigns.clientStatus');
  return <StatusChip tone={clientTone[status]}>{t(status)}</StatusChip>;
}

export async function FundingStateChip({ state }: { state: FundingState }) {
  const t = await getTranslations('campaigns.funding');
  return <StatusChip tone={fundingTone[state]}>{t(state)}</StatusChip>;
}
