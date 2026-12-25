import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { fundingStateOf } from '@/lib/campaigns/offers';
import type { CampaignRow, Funding } from '@/lib/campaigns/types';
import { formatDateTime, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { FundingStateChip } from '@/components/campaigns/status-chips';
import { Link } from '@/lib/i18n/navigation';
import { Card } from '@/components/ui/card';

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2.5 border-t border-line-soft pt-3.5">
      <h3 className="text-small font-bold">{title}</h3>
      {children}
    </div>
  );
}

/**
 * The money of one campaign as its client reads it: what is due and what arrived, and once
 * the campaign was cancelled or settled, what is to be returned. Nothing is done here: the
 * agency records and confirms. Every figure says whether it is simulated (D7).
 */
export async function FundingBlock({ campaign, funding, locale }: { campaign: CampaignRow; funding: Funding; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.page.funding');
  const tc = await getTranslations('campaigns');
  const { due, funded, simulated } = funding;
  const money = (halalas: number) => <Amount halalas={halalas} locale={locale} simulated={simulated} />;
  const cancelled = campaign.status === 'cancelled';
  const state = fundingStateOf(funding);
  // Money left from another campaign can cover this one: without a word, "received" would contradict the figure.
  const covered = state === 'ready' && due !== null && funding.received < due.total;
  const toBilling = (
    <Link href="/brand/billing" className="text-small inline-flex min-h-11 items-center self-start font-semibold text-blue-700 underline-offset-4 hover:underline">
      {t('toBilling')}
    </Link>
  );
  const returned = cancelled || campaign.status === 'settled';

  const dueLines: Definition[] = due
    ? [
        { label: tc('terms.rewards_budget'), value: money(due.rewards) },
        { label: tc('terms.fee_amount'), value: money(due.fee) },
        // No basis, no figure: a zero would read as "no VAT is due".
        due.vat_base === 'undecided'
          ? { label: t('vat'), value: <span className="text-muted">{tc('vatBase.undecided')}</span> }
          : { label: t('vat'), value: money(due.vat), note: `${formatPercent(due.vat_rate, locale)} · ${tc(`vatBase.${due.vat_base}`)}` },
        { label: t('total'), value: money(due.total) },
      ]
    : [];

  return (
    <section id="funding" className="scroll-mt-24">
      <Card
        title={t('title')}
        lead={simulated ? t('simulatedLead') : undefined}
        // Once a cancelled campaign's money went back, how far its funding had come says nothing.
        action={cancelled && !funded ? undefined : <FundingStateChip state={state} />}
      >
        {due ? (
          <Part title={t(cancelled ? 'wasDue' : 'due')}>
            <DefinitionList rows items={dueLines} />
          </Part>
        ) : null}
        {returned ? (
          <Part title={t('returnTitle')}>
            <p className="text-small max-w-[75ch]">
              {campaign.settled_at !== null ? t('settledOn', { date: formatDateTime(campaign.settled_at, locale) }) : t(funded ? 'returnLater' : 'returned')}
            </p>
            <DefinitionList rows items={[{ label: t('refundable'), value: money(funding.refundable), note: t('refundableNote') }]} />
            {toBilling}
          </Part>
        ) : (
          <Part title={t('receivedTitle')}>
            <DefinitionList rows items={[{ label: t('received'), value: money(funding.received), note: covered ? t('covered') : undefined }]} />
            {campaign.status === 'approved' && !funded ? <p className="text-small max-w-[75ch] text-muted">{t('byAgency')}</p> : null}
            {toBilling}
          </Part>
        )}
      </Card>
    </section>
  );
}
