'use client';

import { labelOfAll, type CampaignCard } from '@/lib/site/market';
import { A } from '@/components/ui/tile';
import { ChosenCampaign, useCounted } from './chosen';
import { Earnings } from './earnings';
import { Row } from './parts';

/* The campaigns where they stand beside a page's own words: a short list on its blue panel, and the calculator. */

/** Each row opens its campaign. */
export function CampaignRows({ campaigns }: { campaigns: readonly CampaignCard[] }) {
  const labelled = labelOfAll(campaigns) === null;
  return (
    <ul className="grid gap-2.5">
      {campaigns.map((one) => (
        <li key={one.id}>
          <A href={`/campaigns/${one.slug}`} className="group grid grid-cols-[104px_1fr_auto] items-center gap-3 rounded-card bg-blue-700 p-2 transition-colors hover:bg-surface hover:text-ink md:grid-cols-[124px_1fr_auto] md:gap-4">
            <Row campaign={one} labelled={labelled} soft="text-blue-on group-hover:text-muted" />
          </A>
        </li>
      ))}
    </ul>
  );
}

/** The calculator with all the campaigns to choose from. */
export function EarningsOfAll({ campaigns }: { campaigns: readonly CampaignCard[] }) {
  return <ChosenCampaign campaigns={campaigns}><Chosen /></ChosenCampaign>;
}
function Chosen() {
  const { choices, chosen, choose } = useCounted();
  return <Earnings campaign={chosen} campaigns={choices} choose={choose} />;
}
