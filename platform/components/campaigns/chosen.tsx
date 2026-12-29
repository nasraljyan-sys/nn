'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { exampleCard, type CampaignCard } from '@/lib/site/market';
import { useApp } from '@/components/home/app';

interface Choice {
  /** The campaigns this page was given, and how many there are in all. */
  campaigns: readonly CampaignCard[];
  count: number;
  /** What a visitor may pick from: those, or the example when there are none. Never empty. */
  choices: readonly CampaignCard[];
  chosen: CampaignCard;
  choose: (id: string) => void;
}

/** The campaign a visitor picked. One choice for the whole page: the steps, the clip and the calculator all follow it. */
const Ctx = createContext<Choice | null>(null);

export function ChosenCampaign({ campaigns, count = campaigns.length, children }: { campaigns: readonly CampaignCard[]; count?: number; children: ReactNode }) {
  const { lang } = useApp();
  const [id, choose] = useState('');
  const value = useMemo(() => {
    const example = exampleCard(lang);
    const chosen = campaigns.find((one) => one.id === id) ?? campaigns[0] ?? example;
    return { campaigns, count, choices: campaigns.length > 0 ? campaigns : [example], chosen, choose };
  }, [campaigns, count, id, lang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useChosen(): Choice {
  const value = useContext(Ctx);
  if (!value) throw new Error('No campaigns were given to this page');
  return value;
}

/** The same choice for the calculator, which counts views: a campaign that pays for the clip alone is not in it. */
export function useCounted(): Pick<Choice, 'choices' | 'chosen' | 'choose'> {
  const { campaigns, chosen, choose } = useChosen();
  const { lang } = useApp();
  return useMemo(() => {
    const paying = campaigns.filter((one) => one.rate > 0);
    const choices = paying.length > 0 ? paying : [exampleCard(lang)];
    return { choices, chosen: choices.find((one) => one.id === chosen.id) ?? choices[0]!, choose };
  }, [campaigns, chosen, choose, lang]);
}
