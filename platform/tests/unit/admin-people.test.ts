import { createElement as h, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Application, ClientRow, ClipperRow, Page } from '@/lib/campaigns/types';
import { messages } from '@/lib/i18n/messages';
import { renderServer } from './server-texts';

vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts);
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND_PAGE');
  },
}));
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return { Link: ({ children, ...props }: { href: string; children?: ReactNode }) => react.createElement('a', props, children) };
});
vi.mock('@/lib/campaigns/people-actions', () => ({
  createClientAction: vi.fn(),
  updateClientAction: vi.fn(),
  setClientStatusAction: vi.fn(),
  decideApplicationAction: vi.fn(),
  suspendClipperAction: vi.fn(),
  reinstateClipperAction: vi.fn(),
}));
// The frame and the team have their own tests; the frame reads the session and the team the database.
vi.mock('@/components/panel/panel-shell', async () => {
  const react = await import('react');
  return {
    PanelShell: ({ children }: { children: ReactNode }) => react.createElement('main', null, children),
    PageHeader: ({ title, lead, chip, action }: { title: ReactNode; lead?: ReactNode; chip?: ReactNode; action?: ReactNode }) =>
      react.createElement('header', null, react.createElement('h1', null, title), chip, lead, action),
    Stage: (await import('@/components/ui/stage')).Stage,
  };
});
const team = vi.hoisted(() => vi.fn<(props: Record<string, unknown>) => null>(() => null));
vi.mock('@/components/team/team-section', () => ({ TeamSection: team }));

const roles = vi.hoisted(() => ({ value: ['campaign_manager'] as string[] }));
const guard = vi.hoisted(() => vi.fn(async (path: string, allowed: string[]) => ({ user_id: 'me', agency_roles: roles.value, path, allowed })));
vi.mock('@/lib/auth/guards', () => ({ requireAgency: guard }));
vi.mock('@/lib/auth/page', () => ({
  pageStart: async (props: { locale: 'ar' | 'en'; id?: string; query?: Record<string, string> }) => ({ locale: props.locale, params: { id: props.id }, query: (name: string) => props.query?.[name] ?? null }),
}));
const people = vi.hoisted(() => ({ listClients: vi.fn(), countClients: vi.fn(), client: vi.fn(), pendingApplications: vi.fn(), listClippers: vi.fn() }));
vi.mock('@/lib/campaigns/people-data', () => people);
const campaigns = vi.hoisted(() => ({ listCampaigns: vi.fn(), countCampaigns: vi.fn() }));
vi.mock('@/lib/campaigns/data', () => campaigns);

const { default: ClientsPage } = await import('@/app/[locale]/(panel)/admin/clients/page');
const { default: ClientPage } = await import('@/app/[locale]/(panel)/admin/clients/[id]/page');
const { default: ClippersPage } = await import('@/app/[locale]/(panel)/admin/clippers/page');

const t = messages.en;
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('&#x27;', "'").replace(/\s+/g, ' ');
const pageOf = <T>(rows: T[]): Page<T> => ({ rows, page: 1, hasPrevious: false, hasNext: false });
const open = (Screen: (props: never) => Promise<unknown>, props: { id?: string; query?: Record<string, string> } = {}) =>
  renderServer('en', h(Screen as unknown as (props: Record<string, unknown>) => null, { locale: 'en', ...props }));

const id = '00000000-0000-4000-8000-000000000001';
const client: ClientRow = { id, name_ar: 'سديم', name_en: 'Sadeem', commercial_reg: null, vat_number: null, billing_email: null, status: 'active', is_demo: false, created_at: '2026-12-23T09:00:00Z' };
const application: Application = {
  id,
  user_id: id,
  display_name: 'Rayan',
  full_name: 'Rayan A',
  email: 'rayan@example.test',
  country: null,
  city: null,
  bio: null,
  answers: { accounts: [{ platform: 'tiktok', handle: 'rayan.clips' }] },
  sample_links: ['https://example.com/a', 'javascript:alert(1)'],
  status: 'pending',
  decision_note: null,
  created_at: '2026-12-23T09:00:00Z',
  decided_at: null,
};
const clipper = (status: ClipperRow['status'], suspension_reason: string | null = null): ClipperRow => ({
  user_id: `${id.slice(0, -1)}${status.length}`,
  display_name: `The ${status} one`,
  status,
  country: null,
  city: null,
  suspension_reason,
  approved_at: null,
  created_at: '2026-12-23T09:00:00Z',
});

beforeEach(() => {
  roles.value = ['campaign_manager'];
  team.mockClear();
  people.listClients.mockResolvedValue(pageOf([client]));
  people.countClients.mockImplementation(async (status: string) => (status === 'active' ? 1 : 0));
  people.client.mockResolvedValue(client);
  people.pendingApplications.mockResolvedValue([application]);
  people.listClippers.mockResolvedValue(pageOf([clipper('approved'), clipper('suspended', 'Asked to explain'), clipper('applied'), clipper('banned')]));
  campaigns.listCampaigns.mockResolvedValue(pageOf([]));
  campaigns.countCampaigns.mockResolvedValue(0);
});

describe('the clients page', () => {
  it('is for campaign managers', async () => {
    await open(ClientsPage);
    expect(guard).toHaveBeenLastCalledWith('/admin/clients', ['campaign_manager']);
  });

  it('counts the clients on hold only when there are some', async () => {
    expect(words(await open(ClientsPage))).not.toContain('And ');
    people.countClients.mockResolvedValue(2);
    expect(words(await open(ClientsPage))).toContain('And 2 suspended.');
  });

  it('tells a list without clients from a filter without results', async () => {
    people.listClients.mockResolvedValue(pageOf([]));
    expect(words(await open(ClientsPage))).toContain(t.adminClients.list.emptyTitle);
    expect(words(await open(ClientsPage, { query: { status: 'suspended' } }))).toContain(t.adminClients.list.noneTitle);
  });
});

describe('one client', () => {
  it('is not found for an address that is no id, before anything is read, nor for an id that is no client', async () => {
    people.client.mockClear();
    const answer = (id: string) => (ClientPage as unknown as (props: object) => Promise<unknown>)({ locale: 'en', id });
    await expect(answer('nobody')).rejects.toThrow('NOT_FOUND_PAGE');
    expect(people.client).not.toHaveBeenCalled();
    people.client.mockResolvedValue(null);
    await expect(answer(id)).rejects.toThrow('NOT_FOUND_PAGE');
  });

  it('can have campaigns and invitations while it is active', async () => {
    const html = await open(ClientPage, { id, query: { done: 'created' } });
    expect(html).toContain(`/admin/campaigns/new?client=${id}`);
    expect(words(html)).toContain(t.adminClients.done.created);
    expect(html).toMatch(/name="status" value="suspended"/);
    expect(team.mock.calls[0]?.[0]).toMatchObject({ orgId: id, kind: 'brand', canEdit: true, canInvite: true, inviteRoles: ['brand_owner', 'brand_member'] });
  });

  it('is offered only its reactivation while it is on hold', async () => {
    people.client.mockResolvedValue({ ...client, status: 'suspended' });
    const html = await open(ClientPage, { id, query: { done: 'created' } });
    expect(html).not.toContain('/admin/campaigns/new');
    expect(html).not.toMatch(/name="status" value="suspended"/);
    // The message would send the reader to invitations that are closed.
    expect(words(html)).not.toContain(t.adminClients.done.created);
    expect(words(html)).toContain(t.adminClients.team.closed);
    expect(words(html)).toContain(t.adminClients.state.activate);
    expect(team.mock.calls[0]?.[0]).toMatchObject({ canEdit: false, canInvite: false });
  });
});

describe('the clippers page', () => {
  it('BR-8.4: offers holding an approved clipper and lifting a hold, and nothing on the others', async () => {
    const html = await open(ClippersPage);
    // Each row is drawn twice: in the table, and as a card.
    expect(html.split(`>${t.adminClippers.suspend.suspend}</button>`)).toHaveLength(3);
    expect(html.split(`>${t.adminClippers.suspend.reinstate}</button>`)).toHaveLength(3);
    expect(words(html)).toContain('Asked to explain');
  });

  it('BR-8.1: lets the community role decide on applications, and not hold anybody', async () => {
    roles.value = ['community'];
    const html = await open(ClippersPage);
    expect(guard).toHaveBeenLastCalledWith('/admin/clippers', ['community', 'campaign_manager']);
    expect(words(html)).toContain(t.adminClippers.applications.accept);
    expect(words(html)).toContain(t.adminClippers.applications.reject);
    expect(words(html)).not.toContain(t.adminClippers.suspend.reinstate);
    expect(html).not.toContain('name="clipper_id"');
  });

  it('makes a link only of an ordinary web address', async () => {
    const html = await open(ClippersPage);
    expect(html).toContain('href="https://example.com/a"');
    expect(html).not.toContain('href="javascript:');
    expect(words(html)).toContain('javascript:alert(1)');
  });

  it('says when nothing is waiting, and when more is waiting than it can show', async () => {
    people.pendingApplications.mockResolvedValue([]);
    people.listClippers.mockResolvedValue(pageOf([]));
    const empty = words(await open(ClippersPage));
    expect(empty).toContain(t.adminClippers.empty.applicationsTitle);
    expect(empty).toContain(t.adminClippers.empty.clippersTitle);
    people.pendingApplications.mockResolvedValue(Array.from({ length: 200 }, (_, index) => ({ ...application, id: `${id.slice(0, -3)}${String(index).padStart(3, '0')}` })));
    const many = words(await open(ClippersPage));
    expect(many).toContain('200 or more applications waiting for a decision');
    expect(many).toContain('Only the oldest 200 applications are shown.');
  });
});
