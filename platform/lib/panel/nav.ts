import type { IconName } from '@/components/ui/icon';
import type { AgencyRole, Panel, SessionContext } from '@/lib/auth/context';

/**
 * The navigation of the three dashboards (docs/phase-1/04-SITEMAP.md).
 *
 * `built: true` means the section has its own page today. Every other section opens an
 * empty state that names the module which delivers it — so a section is never missing
 * from the menu, and never looks finished before it is (CLAUDE.md rule 9).
 */
export interface NavItem {
  /** URL segment after the panel, and the key of the section's texts. `''` is the panel's home. */
  key: string;
  icon: IconName;
  /** The roadmap module that delivers the section. */
  module: 4 | 5 | 6 | 7 | 8 | 9 | 10;
  built?: boolean;
  /** Agency sections: who may open it. The owner may open everything. */
  roles?: AgencyRole[];
}

const admin: NavItem[] = [
  { key: '', icon: 'grid', module: 8, built: true },
  { key: 'requests', icon: 'inbox', module: 8, built: true, roles: ['campaign_manager', 'community'] },
  { key: 'clients', icon: 'building', module: 4, built: true, roles: ['campaign_manager'] },
  // Finance opens campaigns too: recording and confirming their funding happens on the campaign's page.
  { key: 'campaigns', icon: 'megaphone', module: 4, built: true, roles: ['campaign_manager', 'finance'] },
  { key: 'clippers', icon: 'users', module: 8, built: true, roles: ['community', 'campaign_manager'] },
  { key: 'review', icon: 'review', module: 5, built: true, roles: ['reviewer', 'campaign_manager'] },
  { key: 'accounts', icon: 'link', module: 5, built: true, roles: ['reviewer', 'community'] },
  { key: 'views', icon: 'eye', module: 6, built: true, roles: ['reviewer'] },
  { key: 'flags', icon: 'flag', module: 6, built: true, roles: ['campaign_manager', 'reviewer'] },
  { key: 'appeals', icon: 'scale', module: 7, built: true, roles: ['campaign_manager', 'reviewer', 'community'] },
  { key: 'rewards', icon: 'gift', module: 6, built: true, roles: ['finance'] },
  { key: 'withdrawals', icon: 'upload', module: 9, built: true, roles: ['finance'] },
  { key: 'ledger', icon: 'table', module: 9, built: true, roles: ['finance'] },
  { key: 'reports', icon: 'columns', module: 9, built: true, roles: ['finance', 'campaign_manager'] },
  { key: 'content', icon: 'book', module: 10, roles: ['community'] },
  { key: 'support', icon: 'support', module: 10, roles: ['community'] },
  { key: 'team', icon: 'user', module: 8, built: true },
  { key: 'settings', icon: 'sliders', module: 8, built: true, roles: [] },
  { key: 'audit', icon: 'search', module: 8, built: true, roles: [] },
];

const brand: NavItem[] = [
  { key: '', icon: 'home', module: 7, built: true },
  { key: 'campaigns', icon: 'megaphone', module: 4, built: true },
  { key: 'clips', icon: 'clip', module: 5, built: true },
  { key: 'reports', icon: 'columns', module: 9, built: true },
  { key: 'billing', icon: 'receipt', module: 9, built: true },
  { key: 'messages', icon: 'message', module: 10 },
  { key: 'notifications', icon: 'bell', module: 10 },
  { key: 'team', icon: 'users', module: 7, built: true },
];

const clipper: NavItem[] = [
  { key: '', icon: 'home', module: 7, built: true },
  { key: 'application', icon: 'file', module: 7, built: true },
  { key: 'campaigns', icon: 'megaphone', module: 4, built: true },
  { key: 'clips', icon: 'clip', module: 5, built: true },
  { key: 'earnings', icon: 'wallet', module: 7, built: true },
  { key: 'withdrawals', icon: 'upload', module: 9, built: true },
  { key: 'accounts', icon: 'link', module: 5, built: true },
  { key: 'learn', icon: 'book', module: 10 },
  { key: 'support', icon: 'support', module: 10 },
  { key: 'notifications', icon: 'bell', module: 10 },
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

/** A section that exists in the menu but has no page of its own yet, or null. */
export function plannedSection(panel: Panel, key: string): NavItem | null {
  return all[panel].find((item) => item.key === key && !item.built) ?? null;
}

/** Every section of a panel, whoever is looking — for the tests and the admin model. */
export const allSections = (panel: Panel): NavItem[] => all[panel];

export const plannedKeys = (panel: Panel): string[] => all[panel].filter((item) => !item.built).map((item) => item.key);
