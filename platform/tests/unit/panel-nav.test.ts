import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { messages } from '@/lib/i18n/messages';
import type { SessionContext } from '@/lib/auth/context';

vi.mock('server-only', () => ({}));
const { allSections, groupsOf, navOf, tabsOf } = await import('@/lib/panel/nav');

const { ar, en } = messages;
const panels = ['admin', 'brand', 'clipper'] as const;
type Texts = Record<string, { nav?: string }>;

const context = (change: Partial<SessionContext>): SessionContext =>
  ({ user_id: 'u', full_name: 'x', agency_roles: [], brands: [], clipper: null, ...change }) as SessionContext;

describe('dashboard navigation', () => {
  it('has a name for every section in both languages', () => {
    for (const language of [ar, en]) {
      for (const panel of panels) {
        const texts = language.panel[panel].sections as Texts;
        for (const item of allSections(panel)) {
          const key = item.key || 'home';
          expect(texts[key]?.nav, `${panel}.${key}.nav`).toBeTruthy();
        }
      }
    }
  });

  it('has a page behind every section', () => {
    for (const panel of panels) {
      for (const { key } of allSections(panel)) expect(existsSync(`app/[locale]/(panel)/${panel}/${key}/page.tsx`), `${panel}/${key}`).toBe(true);
    }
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

  it('shows support to those who answer it, content to those who write it, and notifications to all', () => {
    const shown = (role: string) =>
      navOf('admin', context({ agency_roles: [role] as SessionContext['agency_roles'] }))
        .map((item) => item.key)
        .filter((key) => ['notifications', 'support', 'content'].includes(key));
    expect(shown('community')).toEqual(['content', 'support', 'notifications']);
    expect(shown('campaign_manager')).toEqual(['support', 'notifications']);
    for (const role of ['reviewer', 'finance']) expect(shown(role), role).toEqual(['notifications']);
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

  it('lists every section once under its heading, and offers a phone four of them', () => {
    for (const panel of panels) {
      const items = allSections(panel);
      expect(groupsOf(items).flatMap((group) => group.items)).toEqual(items);
      const headings = groupsOf(items).map((group) => group.group);
      expect(new Set(headings).size, `${panel}: a heading twice`).toBe(headings.length);
    }
    const tabs = (roles: string[]) => {
      const items = navOf('admin', context({ agency_roles: roles as SessionContext['agency_roles'] }));
      return tabsOf('admin', items).map((item) => item.key);
    };
    for (const role of ['agency_owner', 'campaign_manager', 'reviewer', 'finance', 'community']) {
      expect(tabs([role]).length, role).toBe(4);
      expect(tabs([role])[0], role).toBe('');
    }
  });
});
