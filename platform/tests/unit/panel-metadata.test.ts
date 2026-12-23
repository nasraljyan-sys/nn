import { createTranslator } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionContext } from '@/lib/auth/context';
import { messages } from '@/lib/i18n/messages';

vi.mock('server-only', () => ({}));
vi.mock('next-intl/server', () => ({ getTranslations: async ({ locale }: { locale: 'ar' | 'en' }) => createTranslator({ locale, messages: messages[locale] }) }));
let person: SessionContext | null = null;
vi.mock('@/lib/auth/context', async (original) => ({ ...(await original<typeof import('@/lib/auth/context')>()), getSessionContext: async () => person }));
const { namedIn, panelMetadata, plannedMetadata } = await import('@/lib/panel/metadata');

const who = (change: Partial<SessionContext>) => ({ user_id: 'u', agency_roles: [], brands: [], clipper: null, ...change }) as SessionContext;
const at = <P extends object>(page: P) => ({ params: Promise.resolve(page) });
const campaigns = panelMetadata<{ id: string }>({ panel: 'admin', section: 'campaigns' }, ({ params }) => (params.id === 'seen' ? 'A campaign' : null));

describe('the browser-tab title of a dashboard page', () => {
  beforeEach(() => {
    person = who({ agency_roles: ['finance'] });
  });

  it('is what the page is about, then the product', async () => {
    expect(await campaigns(at({ locale: 'en', id: 'seen' }))).toEqual({ title: 'A campaign — Clip Mode' });
    expect(await panelMetadata(null, ({ t }) => t('account.eyebrow'))(at({ locale: 'ar' }))).toEqual({ title: `${messages.ar.account.eyebrow} — Clip Mode` });
  });

  it('names nothing the person may not open, nor what is not there', async () => {
    expect(await campaigns(at({ locale: 'en', id: 'hidden' }))).toEqual({});
    for (const other of [null, who({}), who({ agency_roles: ['reviewer'] })]) {
      person = other;
      expect(await campaigns(at({ locale: 'en', id: 'seen' }))).toEqual({});
    }
    expect(await campaigns(at({ locale: 'fr', id: 'seen' }))).toEqual({});
  });

  it('a section not built yet has its name; a built or unknown one is left to its own page', async () => {
    person = who({ agency_roles: ['agency_owner'] });
    const section = plannedMetadata('admin');
    expect(await section(at({ locale: 'en', section: 'support' }))).toEqual({ title: `${messages.en.panel.admin.sections.support.nav} — Clip Mode` });
    for (const key of ['campaigns', 'review', 'nothing-here', 'constructor']) expect(await section(at({ locale: 'en', section: key })), key).toEqual({});
  });

  it('a name follows the language of the page, and falls back to the Arabic', () => {
    expect(namedIn('en', { ar: 'AR', en: 'EN' })).toBe('EN');
    expect(namedIn('en', { ar: 'AR', en: ' ' })).toBe('AR');
    expect(namedIn('ar', { ar: 'AR', en: 'EN' })).toBe('AR');
    expect(namedIn('ar', null)).toBeNull();
  });
});
