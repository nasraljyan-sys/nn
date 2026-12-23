import { describe, expect, it, vi } from 'vitest';
import { messages } from '@/lib/i18n/messages';
import type { SessionContext } from '@/lib/auth/context';

vi.mock('server-only', () => ({}));
const { allSections, navOf, plannedKeys, plannedSection } = await import('@/lib/panel/nav');

const { ar, en } = messages;
const panels = ['admin', 'brand', 'clipper'] as const;
type Texts = Record<string, { nav?: string; what?: string }>;

const context = (change: Partial<SessionContext>): SessionContext =>
  ({ user_id: 'u', full_name: 'x', agency_roles: [], brands: [], clipper: null, ...change }) as SessionContext;

describe('dashboard navigation', () => {
  it('has a name for every section, and a description for every section not built yet, in both languages', () => {
    for (const language of [ar, en]) {
      for (const panel of panels) {
        const texts = language.panel[panel].sections as Texts;
        for (const item of allSections(panel)) {
          const key = item.key || 'home';
          expect(texts[key]?.nav, `${panel}.${key}.nav`).toBeTruthy();
          if (!item.built && item.key) expect(texts[key]?.what, `${panel}.${key}.what`).toBeTruthy();
          if (item.module) expect((language.panel.modules as Record<string, string>)[String(item.module)], `module ${item.module}`).toBeTruthy();
        }
      }
    }
  });

  it('treats only unbuilt sections as planned', () => {
    expect(plannedSection('admin', 'ledger')).toBeTruthy();
    expect(plannedSection('brand', 'reports')).toBeTruthy();
    expect(plannedSection('clipper', 'withdrawals')).toBeTruthy();
    expect(plannedSection('admin', 'team')).toBeNull();
    expect(plannedSection('admin', 'requests')).toBeNull();
    expect(plannedSection('admin', 'nothing')).toBeNull();
    expect(plannedSection('admin', '')).toBeNull();
    expect(plannedKeys('clipper')).not.toContain('application');
  });

  it('counts the sections of the campaigns module as built', () => {
    for (const key of ['clients', 'campaigns', 'clippers']) {
      expect(plannedSection('admin', key), key).toBeNull();
      expect(plannedKeys('admin')).not.toContain(key);
    }
    expect(plannedSection('brand', 'campaigns')).toBeNull();
    expect(plannedSection('clipper', 'campaigns')).toBeNull();
    expect(plannedKeys('brand')).not.toContain('campaigns');
    expect(plannedKeys('clipper')).not.toContain('campaigns');
  });

  it('counts the sections of the dashboards module as built', () => {
    expect(plannedSection('clipper', 'earnings')).toBeNull();
    expect(plannedSection('admin', 'appeals')).toBeNull();
    for (const panel of panels) expect(allSections(panel).filter((item) => item.module <= 8 && !item.built), panel).toEqual([]);
  });

  it('shows the agency sections by role', () => {
    const keys = (roles: string[]) => navOf('admin', context({ agency_roles: roles as SessionContext['agency_roles'] })).map((item) => item.key);
    expect(keys(['agency_owner'])).toEqual(allSections('admin').map((item) => item.key));
    expect(keys(['reviewer'])).not.toContain('requests');
    expect(keys(['reviewer'])).not.toContain('settings');
    expect(keys(['reviewer'])).not.toContain('audit');
    expect(keys(['campaign_manager'])).toContain('requests');
    expect(keys(['community'])).toContain('requests');
    expect(keys(['finance'])).not.toContain('requests');
  });

  it('shows clients, campaigns and clippers to the roles that work in them', () => {
    const keys = (roles: string[]) => navOf('admin', context({ agency_roles: roles as SessionContext['agency_roles'] })).map((item) => item.key);
    const shown = (roles: string[]) => ['clients', 'campaigns', 'clippers'].filter((key) => keys(roles).includes(key));
    expect(shown(['agency_owner'])).toEqual(['clients', 'campaigns', 'clippers']);
    expect(shown(['campaign_manager'])).toEqual(['clients', 'campaigns', 'clippers']);
    // Finance records and confirms a campaign's funding on the campaign's own page.
    expect(shown(['finance'])).toEqual(['campaigns']);
    expect(shown(['community'])).toEqual(['clippers']);
    expect(shown(['reviewer'])).toEqual([]);
  });

  it('shows the review queue and the account checks to the roles that work in them', () => {
    const shown = (roles: string[]) =>
      navOf('admin', context({ agency_roles: roles as SessionContext['agency_roles'] }))
        .map((item) => item.key)
        .filter((key) => key === 'review' || key === 'accounts');
    expect(shown(['agency_owner'])).toEqual(['review', 'accounts']);
    expect(shown(['reviewer'])).toEqual(['review', 'accounts']);
    expect(shown(['campaign_manager'])).toEqual(['review']);
    expect(shown(['community'])).toEqual(['accounts']);
    expect(shown(['finance'])).toEqual([]);
  });

  it('shows campaigns to every member of a client and to every clipper', () => {
    expect(navOf('brand', context({})).map((item) => item.key)).toContain('campaigns');
    for (const status of ['applied', 'approved', 'suspended']) {
      const keys = navOf('clipper', context({ clipper: { status, display_name: 'x' } as SessionContext['clipper'] })).map((item) => item.key);
      expect(keys, status).toContain('campaigns');
    }
  });

  it('shows the application to a clipper only while it awaits a decision', () => {
    const keys = (status: string) =>
      navOf('clipper', context({ clipper: { status, display_name: 'x' } as SessionContext['clipper'] })).map((item) => item.key);
    expect(keys('applied')).toContain('application');
    expect(keys('approved')).not.toContain('application');
  });
});
