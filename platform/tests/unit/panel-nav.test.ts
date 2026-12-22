import { describe, expect, it, vi } from 'vitest';
import ar from '@/lib/i18n/messages/ar.json';
import en from '@/lib/i18n/messages/en.json';
import type { SessionContext } from '@/lib/auth/context';

vi.mock('server-only', () => ({}));
const { allSections, navOf, plannedKeys, plannedSection } = await import('@/lib/panel/nav');

const panels = ['admin', 'brand', 'clipper'] as const;
type Texts = Record<string, { nav?: string; what?: string }>;

const context = (change: Partial<SessionContext>): SessionContext =>
  ({ user_id: 'u', full_name: 'x', agency_roles: [], brands: [], clipper: null, ...change }) as SessionContext;

describe('dashboard navigation', () => {
  it('has a name for every section, and a description for every section not built yet, in both languages', () => {
    for (const messages of [ar, en]) {
      for (const panel of panels) {
        const texts = messages.panel[panel].sections as Texts;
        for (const item of allSections(panel)) {
          const key = item.key || 'home';
          expect(texts[key]?.nav, `${panel}.${key}.nav`).toBeTruthy();
          if (!item.built && item.key) expect(texts[key]?.what, `${panel}.${key}.what`).toBeTruthy();
          if (item.module) expect((messages.panel.modules as Record<string, string>)[String(item.module)], `module ${item.module}`).toBeTruthy();
        }
      }
    }
  });

  it('treats only unbuilt sections as planned', () => {
    expect(plannedSection('admin', 'campaigns')).toBeTruthy();
    expect(plannedSection('admin', 'team')).toBeNull();
    expect(plannedSection('admin', 'requests')).toBeNull();
    expect(plannedSection('admin', 'nothing')).toBeNull();
    expect(plannedSection('admin', '')).toBeNull();
    expect(plannedKeys('clipper')).not.toContain('application');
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

  it('shows the application to a clipper only while it awaits a decision', () => {
    const keys = (status: string) =>
      navOf('clipper', context({ clipper: { status, display_name: 'x' } as SessionContext['clipper'] })).map((item) => item.key);
    expect(keys('applied')).toContain('application');
    expect(keys('approved')).not.toContain('application');
  });
});
