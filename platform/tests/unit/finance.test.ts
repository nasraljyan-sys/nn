import { describe, expect, it } from 'vitest';
import { csvOf, riyalsOf } from '@/lib/finance/csv';
import { ledgerOverviewOf, myWithdrawalsOf } from '@/lib/finance/narrow';
import { accountKinds, problemKinds, txnKinds } from '@/lib/finance/vocabulary';
import { Constants } from '@/lib/supabase/database.types';
import { settingInput } from '@/lib/validation/administration';
import { adjustInput, refundDoneInput, spanOf, withdrawalInput } from '@/lib/validation/finance';

const id = '0191e000-0000-4000-8000-000000000001';
const key = 'a-key-long-enough';

describe('the exported file', () => {
  it('cannot carry a formula, and keeps commas, quotes and lines inside their cell', () => {
    const file = csvOf(['a', 'b'], [{ a: '=1+1', b: 'x,"y"\nz' }, { a: ' @SUM(A1)', b: null }, { a: 'بودكاست', b: true }, { a: '-5', b: -5 }]);
    expect(file).toBe(`\uFEFFa,b\r\n'=1+1,"x,""y""\nz"\r\n' @SUM(A1),\r\nبودكاست,true\r\n'-5,-5\r\n`);
  });

  it('writes halalas as riyals without floating point', () => {
    expect([0, 5, 100, 123_456_789, 100_000_000_001, -250].map(riyalsOf)).toEqual(['0.00', '0.05', '1.00', '1234567.89', '1000000000.01', '-2.50']);
  });
});

describe('what the database answers', () => {
  it('names every kind of transaction and account there is', () => {
    expect([...txnKinds].sort()).toEqual([...Constants.public.Enums.txn_kind].sort());
    expect([...accountKinds].sort()).toEqual([...Constants.public.Enums.account_kind].sort());
    expect(new Set(problemKinds).size).toBe(problemKinds.length);
  });

  it('reads balances below zero where the ledger has them, and nowhere else', () => {
    const overview = ledgerOverviewOf({ is_simulated: true, balances: { external: -5000, client_funding: 5000 }, transactions: 1, last_run: null });
    expect(overview?.balances).toMatchObject({ external: -5000, client_funding: 5000, agency_fees: 0 });
    const mine = { available: 100, withdrawing: 0, paid: 0, is_simulated: true, minimum: 100, frozen: false, approved: true, change_delay_hours: 24, method: null, refused: null, items: [] };
    expect(myWithdrawalsOf(mine)).toMatchObject({ available: 100, method: null });
    expect(myWithdrawalsOf({ ...mine, available: -1 })).toBeNull();
  });
});

describe('what a form may send', () => {
  it('takes riyals and passes halalas, and refuses what is not plainly an amount', () => {
    const amount = (value: string) => withdrawalInput.safeParse({ amount: value, method_id: id, idempotency_key: key }).data?.amount;
    expect([amount('150'), amount('1,250.50'), amount('١٥٠')]).toEqual([15_000, 125_050, 15_000]);
    for (const wrong of ['', '0', '-5', '1.005', 'abc', '1e5', '1000000000.01']) expect(amount(wrong), wrong).toBeUndefined();
  });

  it('BR-6.15 an adjustment needs its account, its direction and its reason', () => {
    const good = { account: id, direction: 'take', amount: '5', reason: 'a correction', idempotency_key: key };
    expect(adjustInput.safeParse(good).success).toBe(true);
    for (const change of [{ account: 'x' }, { direction: '' }, { reason: 'ab' }, { idempotency_key: 'short' }]) expect(adjustInput.safeParse({ ...good, ...change }).success).toBe(false);
  });

  it('moving a balance needs no reference; one that is given is kept as typed', () => {
    expect(refundDoneInput.safeParse({ refund_id: id }).data?.reference).toBeNull();
    expect(refundDoneInput.safeParse({ refund_id: id, reference: ' SIM-1 ' }).data?.reference).toBe('SIM-1');
  });

  it('a span is two whole days in Riyadh, the last one included', () => {
    expect(spanOf('2026-12-01', '2026-12-01')).toEqual({ from: '2026-12-01T00:00:00+03:00', to: '2026-12-01T21:00:00.000Z' });
    for (const [from, to] of [['2026-12-02', '2026-12-01'], ['2026-02-30', '2026-03-01'], [null, '2026-12-01']] as const) expect(spanOf(from, to)).toBeNull();
  });

  it('the least withdrawal is typed in riyals and saved in halalas', () => {
    expect(settingInput.safeParse({ key: 'min_withdrawal', part: '', value: '100.50' }).data).toMatchObject({ value: 10_050 });
    expect(settingInput.safeParse({ key: 'min_withdrawal', part: '', value: 'abc' }).success).toBe(false);
  });
});
