import { createElement as h, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { MyWithdrawals } from '@/lib/finance/narrow';
import { messages } from '@/lib/i18n/messages';
import { openRequestOf, whyNotWithdraw } from '@/components/rewards/withdraw-state';
import { renderServer } from './server-texts';

vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts);
vi.mock('@/lib/i18n/navigation', async () => {
  const react = await import('react');
  return { Link: ({ children, ...props }: { href: string; children?: ReactNode }) => react.createElement('a', props, children) };
});
vi.mock('@/lib/finance/actions', () => ({ cancelWithdrawalAction: async () => null, requestWithdrawalAction: async () => null }));

const { WithdrawPanel } = await import('@/components/rewards/withdraw-panel');

const now = new Date('2026-12-24T12:00:00Z');
const method = { id: 'm', kind: 'simulated', holder_name: 'Demo', verified: true, usable_from: '2026-12-01T00:00:00Z' } as const;
const request = (status: MyWithdrawals['items'][number]['status']) => ({ id: status, amount: 10_000, status, created_at: '2026-12-20T00:00:00Z', paid_at: null, reference: null, note: null, holder_name: 'Demo', is_simulated: true });
const ready: MyWithdrawals = { available: 50_000, withdrawing: 0, paid: 0, is_simulated: true, minimum: 5_000, frozen: false, approved: true, change_delay_hours: 48, method, refused: null, items: [] };

describe('why a withdrawal cannot be asked for now', () => {
  it('lets a request be sent when nothing stands in its way', () => {
    expect(whyNotWithdraw(ready, now)).toBeNull();
    expect(whyNotWithdraw({ ...ready, items: [request('paid'), request('rejected'), request('cancelled')] }, now)).toBeNull();
  });

  it('takes one open request at a time', () => {
    for (const status of ['requested', 'approved'] as const) {
      expect(openRequestOf({ items: [request('paid'), request(status)] })?.id).toBe(status);
      expect(whyNotWithdraw({ ...ready, items: [request(status)] }, now)).toBe('open');
    }
  });

  it('says the first thing that is missing', () => {
    expect(whyNotWithdraw({ ...ready, approved: false, items: [request('requested')] }, now)).toBe('hold');
    expect(whyNotWithdraw({ ...ready, frozen: true, method: null }, now)).toBe('frozen');
    expect(whyNotWithdraw({ ...ready, method: null }, now)).toBe('noMethod');
    expect(whyNotWithdraw({ ...ready, method: { ...method, verified: false } }, now)).toBe('unverified');
    expect(whyNotWithdraw({ ...ready, method: { ...method, usable_from: '2026-12-26T00:00:00Z' } }, now)).toBe('waiting');
    expect(whyNotWithdraw({ ...ready, available: 4_999 }, now)).toBe('below');
    expect(whyNotWithdraw({ ...ready, minimum: 0, available: 0 }, now)).toBe('below');
  });
});

describe('a request that is on its way', () => {
  const t = messages.ar.clipperWithdrawals;
  const panel = (mine: MyWithdrawals) => renderServer('ar', h(WithdrawPanel, { mine, locale: 'ar' }));

  it('is shown, with the way to cancel it, also to somebody on hold, who is told why no other is taken', async () => {
    const open = { ...ready, items: [request('requested')] };
    const active = await panel(open);
    expect(active).toContain('100.00');
    expect(active).toContain(t.cancel.label);
    expect(active).not.toContain(t.why.hold);
    const held = await panel({ ...open, approved: false });
    expect(held).toContain('100.00');
    expect(held).toContain(t.cancel.label);
    expect(held).toContain(t.why.hold);
  });

  it('leaves only the reason to somebody on hold who has none', async () => {
    const held = await panel({ ...ready, approved: false });
    expect(held).toContain(t.why.hold);
    expect(held).not.toContain(t.cancel.label);
  });
});
