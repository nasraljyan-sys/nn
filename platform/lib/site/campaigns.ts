import 'server-only';
import { isProduction } from '@/lib/env';
import { serverEnv } from '@/lib/env.server';
import type { Locale } from '@/lib/i18n/routing';
import { campaignCards } from './demo-campaigns';
import { shortList, type CampaignCard } from './market';
import { openCampaigns } from './open-campaigns';

/**
 * Whether the nine demo campaigns are on the site. They carry the names of creators who have not been
 * asked, so once the site is open to the public they are off unless DEMO_CAMPAIGNS=on says that their
 * owners allowed it (CLAUDE.md, D16). While they are off, their own pages do not exist either.
 */
export const demoShown = (): boolean => (serverEnv().DEMO_CAMPAIGNS ?? (isProduction ? 'off' : 'on')) === 'on';

/** Every campaign a visitor may look through: the ones open today first, then the nine while they are shown. */
export async function allCampaigns(locale: Locale): Promise<CampaignCard[]> {
  const [open, demo] = await Promise.all([openCampaigns(locale), demoShown() ? campaignCards(locale) : []]);
  return [...open, ...demo];
}

/** The ones for a page that shows a few of them, and how many there are in all. */
export async function someCampaigns(locale: Locale): Promise<{ campaigns: CampaignCard[]; count: number }> {
  const all = await allCampaigns(locale);
  return { campaigns: shortList(all), count: all.length };
}
