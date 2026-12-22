// BR-6.13 (no overspend under concurrency) and BR-6.14 (no double posting).
// These tests commit for real, on many connections at once — the only honest way to test locking.
import { afterAll, describe, expect, it } from 'vitest';
import { account, balance, closePool, committed, createBrand, createCampaign, getPool, key, one, reconcile, transfer } from './helpers';

afterAll(closePool);

async function fundedCampaign(amount: number) {
  return committed(async (db) => {
    const org = await createBrand(db);
    const campaign = await createCampaign(db, org);
    const external = await account(db, 'external');
    const funding = await account(db, 'client_funding', { org });
    const budget = await account(db, 'campaign_budget', { campaign });
    const fees = await account(db, 'agency_fees');
    await transfer(db, external, funding, amount, { kind: 'funding_recorded' });
    await transfer(db, funding, budget, amount);
    return { org, campaign, external, funding, budget, fees };
  });
}

describe('concurrency', () => {
  it('never overspends a budget: 50 simultaneous payments against funds for 10', async () => {
    const { budget, fees } = await fundedCampaign(1_000);
    const feesBefore = await balance(getPool() as never, fees);

    const results = await Promise.allSettled(
      Array.from({ length: 50 }, () => committed((db) => transfer(db, budget, fees, 100, { kind: 'reward_accrued' }))),
    );

    const succeeded = results.filter((r) => r.status === 'fulfilled').length;
    const failures = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(succeeded).toBe(10);
    expect(failures).toHaveLength(40);
    for (const failure of failures) expect(String(failure.reason)).toMatch(/INSUFFICIENT_BALANCE/);

    const db = getPool();
    expect(await balance(db as never, budget)).toBe(0);
    expect(await balance(db as never, fees)).toBe(feesBefore + 1_000);
    expect(await reconcile(db as never)).toEqual([]);
  });

  it('posts once when the same request arrives 20 times at the same moment', async () => {
    const { budget, fees } = await fundedCampaign(5_000);
    const idempotencyKey = key('concurrent-replay');

    const results = await Promise.all(
      Array.from({ length: 20 }, () =>
        committed((db) => transfer(db, budget, fees, 700, { kind: 'reward_accrued', idempotencyKey })),
      ),
    );

    expect(new Set(results).size).toBe(1);
    const db = getPool();
    const posted = await one<{ n: number }>(
      db as never,
      'select count(*)::int as n from public.ledger_transactions where idempotency_key = $1',
      [idempotencyKey],
    );
    expect(posted.n).toBe(1);
    expect(await balance(db as never, budget)).toBe(4_300);
    expect(await reconcile(db as never)).toEqual([]);
  });

  it('does not deadlock when two accounts pay each other at the same time', async () => {
    const a = await fundedCampaign(100_000);
    const b = await fundedCampaign(100_000);

    const results = await Promise.allSettled(
      Array.from({ length: 40 }, (_, i) =>
        committed((db) => (i % 2 === 0 ? transfer(db, a.budget, b.budget, 10) : transfer(db, b.budget, a.budget, 10))),
      ),
    );

    expect(results.filter((r) => r.status === 'rejected')).toEqual([]);
    const db = getPool();
    expect(await balance(db as never, a.budget)).toBe(100_000);
    expect(await balance(db as never, b.budget)).toBe(100_000);
  });

  it('creates one account when many requests ask for the same new account together', async () => {
    const org = await committed((db) => createBrand(db));
    const ids = await Promise.all(
      Array.from({ length: 20 }, () => committed((db) => account(db, 'client_refundable', { org }))),
    );
    expect(new Set(ids).size).toBe(1);
  });
});
