'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CommandButton } from '@/components/campaigns/command-button';
import { Card } from '@/components/ui/card';
import { leaveCampaignAction } from '@/lib/campaigns/actions';
import { DoneNote } from './done-note';

/** Leaving a campaign, asked twice. Like `JoinForm`, it stays on the page to say it was done. */
export function LeaveCampaign({ campaignId, offered, left }: { campaignId: string; offered: boolean; left: boolean }) {
  const t = useTranslations('clipperCampaigns.page.leave');
  const [done, setDone] = useState(false);
  const leave: typeof leaveCampaignAction = async (previous, form) => {
    const answer = await leaveCampaignAction(previous, form);
    if (answer?.ok) setDone(true);
    return answer;
  };
  if (!offered) return done && left ? <DoneNote>{t('done')}</DoneNote> : null;
  return (
    <Card title={t('title')} lead={t('lead')}>
      <CommandButton
        action={leave}
        hidden={{ campaign_id: campaignId }}
        label={t('action')}
        pending={t('pending')}
        variant="danger"
        confirm={{ question: t('question'), yes: t('yes'), no: t('no') }}
      />
    </Card>
  );
}
