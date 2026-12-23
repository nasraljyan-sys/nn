'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { CommandButton } from '@/components/campaigns/command-button';
import { Alert } from '@/components/ui/alert';
import { confirmFundingAction, settleCampaignAction } from '@/lib/campaigns/actions';
import { formatAmount } from '@/lib/money';

/**
 * The two commands of the funding card that are done once. Each takes its own button away by
 * succeeding, so what it answered is kept here, beside the button and not inside it: the
 * page goes on drawing these with `offered` false, and only then is it said.
 */
function Said({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // The button that was pressed is gone: focus goes to what it did.
  useEffect(() => box.current?.focus(), []);
  return (
    <div ref={box} tabIndex={-1} className="scroll-mt-24">
      <Alert tone="ok">{children}</Alert>
    </div>
  );
}

export function ConfirmFunding({ campaignId, offered }: { campaignId: string; offered: boolean }) {
  const t = useTranslations('adminCampaignDeal.funding');
  const tp = useTranslations('campaignParts');
  const [done, setDone] = useState(false);
  const confirm: typeof confirmFundingAction = async (previous, form) => {
    const answer = await confirmFundingAction(previous, form);
    if (answer?.ok) setDone(true);
    return answer;
  };
  return (
    <>
      {done && !offered ? <Said>{t('confirmed')}</Said> : null}
      {offered ? (
        <CommandButton
          action={confirm}
          hidden={{ campaign_id: campaignId }}
          label={t('confirm')}
          pending={t('confirming')}
          confirm={{ question: t('confirmQuestion'), yes: t('confirmYes'), no: tp('goBack') }}
        />
      ) : null}
    </>
  );
}

export function SettleCampaign({ campaignId, offered, simulated }: { campaignId: string; offered: boolean; simulated: boolean }) {
  const t = useTranslations('adminCampaignDeal.settle');
  const tc = useTranslations('common');
  const tp = useTranslations('campaignParts');
  const [returned, setReturned] = useState<number | null>(null);
  const settle: typeof settleCampaignAction = async (previous, form) => {
    const answer = await settleCampaignAction(previous, form);
    if (answer?.ok) setReturned(answer.data?.returned_to_client ?? 0);
    return answer;
  };
  return (
    <>
      {returned === null || offered ? null : (
        <Said>
          {t.rich('done', {
            simulated: simulated ? 'yes' : 'no',
            amount: () => (
              <span className="whitespace-nowrap">
                <span dir="ltr" className="num">
                  {formatAmount(returned)}
                </span>{' '}
                {tc('currency')}
              </span>
            ),
          })}
        </Said>
      )}
      {offered ? (
        <CommandButton
          action={settle}
          hidden={{ campaign_id: campaignId }}
          label={t('settle')}
          pending={t('settling')}
          confirm={{ question: t('question'), yes: t('yes'), no: tp('goBack') }}
        />
      ) : null}
    </>
  );
}
