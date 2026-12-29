'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { CampaignCard } from '@/lib/site/demo-campaign';

/** The campaign a visitor picked. One choice for the whole page: the steps, the clip and the calculator all follow it. */
const Ctx = createContext<{ campaigns: readonly CampaignCard[]; chosen: CampaignCard; choose: (id: string) => void } | null>(null);

export function ChosenCampaign({ campaigns, children }: { campaigns: readonly CampaignCard[]; children: ReactNode }) {
  const [id, choose] = useState('');
  const chosen = campaigns.find((one) => one.id === id) ?? campaigns[0];
  const value = useMemo(() => (chosen ? { campaigns, chosen, choose } : null), [campaigns, chosen]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useChosen() {
  const value = useContext(Ctx);
  if (!value) throw new Error('No campaigns were given to this page');
  return value;
}
