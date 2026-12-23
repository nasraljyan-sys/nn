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
}

const admin: NavItem[] = [
  { key: '', icon: 'grid' },
  { key: 'notifications', icon: 'bell' },
  { key: 'requests', icon: 'inbox', roles: ['campaign_manager', 'community'] },
  { key: 'clients', icon: 'building', roles: ['campaign_manager'] },
  // Finance opens campaigns too: recording and confirming their funding happens on the campaign's page.
  { key: 'campaigns', icon: 'megaphone', roles: ['campaign_manager', 'finance'] },
  { key: 'clippers', icon: 'users', roles: ['community', 'campaign_manager'] },
  { key: 'review', icon: 'review', roles: ['reviewer', 'campaign_manager'] },
  { key: 'accounts', icon: 'link', roles: ['reviewer', 'community'] },
  { key: 'views', icon: 'eye', roles: ['reviewer'] },
  { key: 'flags', icon: 'flag', roles: ['campaign_manager', 'reviewer'] },
  { key: 'appeals', icon: 'scale', roles: ['campaign_manager', 'reviewer', 'community'] },
  { key: 'rewards', icon: 'gift', roles: ['finance'] },
  { key: 'withdrawals', icon: 'upload', roles: ['finance'] },
  { key: 'ledger', icon: 'table', roles: ['finance'] },
  { key: 'reports', icon: 'columns', roles: ['finance', 'campaign_manager'] },
  { key: 'content', icon: 'book', roles: ['community'] },
  { key: 'support', icon: 'support', roles: ['community', 'campaign_manager'] },
  { key: 'team', icon: 'user' },
  { key: 'settings', icon: 'sliders', roles: [] },
  { key: 'audit', icon: 'search', roles: [] },
  { key: 'deletions', icon: 'bin', roles: [] },
];

const brand: NavItem[] = [
  { key: '', icon: 'home' },
  { key: 'campaigns', icon: 'megaphone' },
  { key: 'clips', icon: 'clip' },
  { key: 'reports', icon: 'columns' },
  { key: 'billing', icon: 'receipt' },
  { key: 'messages', icon: 'message' },
  { key: 'notifications', icon: 'bell' },
  { key: 'team', icon: 'users' },
];

const clipper: NavItem[] = [
  { key: '', icon: 'home' },
  { key: 'application', icon: 'file' },
  { key: 'campaigns', icon: 'megaphone' },
  { key: 'clips', icon: 'clip' },
  { key: 'earnings', icon: 'wallet' },
  { key: 'withdrawals', icon: 'upload' },
  { key: 'accounts', icon: 'link' },
  { key: 'learn', icon: 'book' },
  { key: 'support', icon: 'support' },
  { key: 'notifications', icon: 'bell' },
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
