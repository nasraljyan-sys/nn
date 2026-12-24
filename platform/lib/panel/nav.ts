import type { IconName } from '@/components/ui/icon';
import type { AgencyRole, Panel, SessionContext } from '@/lib/auth/context';

/**
 * The navigation of the three dashboards (docs/phase-1/04-SITEMAP.md).
 */
export interface NavItem {
  /** URL segment after the panel, and the key of the section's texts. `''` is the panel's home. */
  key: string;
  icon: IconName;
  /** Agency sections: who may open it. The owner may open everything. */
  roles?: AgencyRole[];
  /** The heading it stands under (`panel.groups.*`). Without one it stands at the top. */
  group?: NavGroup;
}
export type NavGroup = 'operations' | 'people' | 'money' | 'content' | 'system' | 'account';

const admin: NavItem[] = [
  { key: '', icon: 'grid', group: 'operations' },
  { key: 'review', icon: 'review', roles: ['reviewer', 'campaign_manager'], group: 'operations' },
  { key: 'views', icon: 'eye', roles: ['reviewer'], group: 'operations' },
  { key: 'accounts', icon: 'link', roles: ['reviewer', 'community'], group: 'operations' },
  { key: 'appeals', icon: 'scale', roles: ['campaign_manager', 'reviewer', 'community'], group: 'operations' },
  { key: 'flags', icon: 'flag', roles: ['campaign_manager', 'reviewer'], group: 'operations' },
  // Finance opens campaigns too: recording and confirming their funding happens on the campaign's page.
  { key: 'campaigns', icon: 'megaphone', roles: ['campaign_manager', 'finance'], group: 'people' },
  { key: 'clients', icon: 'building', roles: ['campaign_manager'], group: 'people' },
  { key: 'clippers', icon: 'users', roles: ['community', 'campaign_manager'], group: 'people' },
  { key: 'requests', icon: 'inbox', roles: ['campaign_manager', 'community'], group: 'people' },
  { key: 'withdrawals', icon: 'upload', roles: ['finance'], group: 'money' },
  { key: 'ledger', icon: 'table', roles: ['finance'], group: 'money' },
  { key: 'rewards', icon: 'gift', roles: ['finance'], group: 'money' },
  { key: 'reports', icon: 'columns', roles: ['finance', 'campaign_manager'], group: 'money' },
  { key: 'content', icon: 'book', roles: ['community'], group: 'content' },
  { key: 'support', icon: 'support', roles: ['community', 'campaign_manager'], group: 'content' },
  { key: 'notifications', icon: 'bell', group: 'system' },
  { key: 'team', icon: 'user', group: 'system' },
  { key: 'settings', icon: 'sliders', roles: [], group: 'system' },
  { key: 'audit', icon: 'search', roles: [], group: 'system' },
  { key: 'deletions', icon: 'bin', roles: [], group: 'system' },
];

const brand: NavItem[] = [
  { key: '', icon: 'home' },
  { key: 'campaigns', icon: 'megaphone' },
  { key: 'clips', icon: 'clip' },
  { key: 'reports', icon: 'columns' },
  { key: 'billing', icon: 'receipt' },
  { key: 'messages', icon: 'message', group: 'account' },
  { key: 'notifications', icon: 'bell', group: 'account' },
  { key: 'team', icon: 'users', group: 'account' },
];

const clipper: NavItem[] = [
  { key: '', icon: 'home' },
  { key: 'application', icon: 'file' },
  { key: 'campaigns', icon: 'megaphone' },
  { key: 'clips', icon: 'clip' },
  { key: 'earnings', icon: 'wallet' },
  { key: 'withdrawals', icon: 'upload' },
  { key: 'notifications', icon: 'bell', group: 'account' },
  { key: 'accounts', icon: 'link', group: 'account' },
  { key: 'learn', icon: 'book', group: 'account' },
  { key: 'support', icon: 'support', group: 'account' },
];

const all: Record<Panel, NavItem[]> = { admin, brand, clipper };

/** The sections this person is offered in a panel. The page guards decide again on their own. */
export function navOf(panel: Panel, context: SessionContext): NavItem[] {
  if (panel === 'admin') {
    const owner = context.agency_roles.includes('agency_owner');
    return admin.filter((item) => owner || !item.roles || item.roles.some((role) => context.agency_roles.includes(role)));
  }
  if (panel === 'clipper') {
    // The application is the whole panel until the clipper is approved; afterwards it is history.
    return clipper.filter((item) => item.key !== 'application' || context.clipper?.status === 'applied');
  }
  return brand;
}

/** Every section of a panel, whoever is looking — for the tests and the admin model. */
export const allSections = (panel: Panel): NavItem[] => all[panel];

/** What the bar at the bottom of a phone holds, most used first. The rest is under «More». */
const forTheThumb: Record<Panel, string[]> = {
  admin: ['', 'review', 'campaigns', 'withdrawals', 'requests', 'clippers', 'views', 'accounts', 'rewards', 'support'],
  brand: ['', 'campaigns', 'clips', 'reports'],
  clipper: ['', 'application', 'campaigns', 'clips', 'earnings'],
};

/** The four sections of that bar, among those this person is offered. */
export function tabsOf(panel: Panel, items: NavItem[]): NavItem[] {
  return forTheThumb[panel].flatMap((key) => items.find((item) => item.key === key) ?? []).slice(0, 4);
}

/** The sections by heading, in the order they are listed. */
export function groupsOf(items: NavItem[]): { group: NavGroup | null; items: NavItem[] }[] {
  const groups: { group: NavGroup | null; items: NavItem[] }[] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last && last.group === (item.group ?? null)) last.items.push(item);
    else groups.push({ group: item.group ?? null, items: [item] });
  }
  return groups;
}
