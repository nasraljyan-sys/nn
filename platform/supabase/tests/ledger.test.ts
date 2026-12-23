// Ledger guarantees G1–G6 (supabase/migrations/…_ledger.sql) and BR-6.13 … BR-6.17.
import { afterAll, describe, expect, it } from 'vitest';
import {
  account,
  balance,
  closePool,
  committed,
  createBrand,
  createCampaign,
  getPool,
  key,
  one,
  reconcile,
  rolledBack,
  transfer,
} from './helpers';

afterAll(closePool);

describe('posting', () => {
  it('moves money between two accounts and keeps the ledger at zero', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      const before = await balance(db, external);

      await transfer(db, external, funding, 1_000_000, { kind: 'funding_recorded' });

      expect(await balance(db, funding)).toBe(1_000_000);
      expect(await balance(db, external)).toBe(before - 1_000_000);
      expect(await reconcile(db)).toEqual([]);
    });
  });

  it('returns the same account for the same scope and a different one for another scope', async () => {
    await rolledBack(async (db) => {
      const orgA = await createBrand(db);
      const orgB = await createBrand(db);
      const a1 = await account(db, 'client_funding', { org: orgA });
      const a2 = await account(db, 'client_funding', { org: orgA });
      const b = await account(db, 'client_funding', { org: orgB });
      expect(a2).toBe(a1);
      expect(b).not.toBe(a1);
      expect(await account(db, 'agency_fees')).toBe(await account(db, 'agency_fees'));
    });
  });

  it('rejects an account whose owner does not match its kind', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      await db.query('savepoint s');
      await expect(account(db, 'campaign_budget', { org })).rejects.toThrow(/ledger_accounts_owner/);
      await db.query('rollback to s');
      await expect(account(db, 'client_funding')).rejects.toThrow(/ledger_accounts_owner/);
    });
  });
});

describe('G1 — a transaction must balance', () => {
  it('refuses to commit entries whose debits and credits differ', async () => {
    const db = await getPool().connect();
    try {
      await db.query('begin');
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      const txn = await one<{ id: string }>(
        db,
        `insert into public.ledger_transactions (kind, idempotency_key, request_hash, is_simulated)
         values ('funding_recorded', $1, 'x', true) returning id`,
        [key()],
      );
      await db.query(
        `insert into public.ledger_entries (txn_id, account_id, direction, amount)
         values ($1, $2, 'debit', 500), ($1, $3, 'credit', 400)`,
        [txn.id, external, funding],
      );
      // The check is deferred: the failure happens at COMMIT, and nothing is stored.
      await expect(db.query('commit')).rejects.toThrow(/LEDGER_UNBALANCED/);
      const left = await one<{ n: number }>(db, 'select count(*)::int as n from public.ledger_transactions where id = $1', [txn.id]);
      expect(left.n).toBe(0);
    } finally {
      await db.query('rollback').catch(() => undefined);
      db.release();
    }
  });

  it('refuses a transaction header with no entries', async () => {
    await expect(
      committed((db) =>
        db.query(
          `insert into public.ledger_transactions (kind, idempotency_key, request_hash, is_simulated)
           values ('funding_recorded', $1, 'x', true)`,
          [key()],
        ),
      ),
    ).rejects.toThrow(/LEDGER_UNBALANCED/);
  });

  it('refuses an unbalanced or single-sided posting through the API', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      const post = (entries: unknown[]) =>
        db.query(`select internal.ledger_post('funding_recorded', $1, $2::jsonb, true)`, [key(), JSON.stringify(entries)]);

      await db.query('savepoint s');
      await expect(
        post([
          { account_id: external, direction: 'debit', amount: 100 },
          { account_id: funding, direction: 'credit', amount: 99 },
        ]),
      ).rejects.toThrow(/LEDGER_UNBALANCED/);
      await db.query('rollback to s');
      await expect(post([{ account_id: funding, direction: 'credit', amount: 100 }])).rejects.toThrow(/LEDGER_UNBALANCED/);
      await db.query('rollback to s');
      await expect(
        post([
          { account_id: external, direction: 'debit', amount: 0 },
          { account_id: funding, direction: 'credit', amount: 0 },
        ]),
      ).rejects.toThrow(/amount/);
    });
  });
});

describe('G2 — no account goes below zero', () => {
  it('rejects spending more than the balance, and leaves the balance untouched', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const campaign = await createCampaign(db, org);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      const budget = await account(db, 'campaign_budget', { campaign });
      await transfer(db, external, funding, 1_000, { kind: 'funding_recorded' });

      await db.query('savepoint s');
      await expect(transfer(db, funding, budget, 1_001)).rejects.toThrow(/INSUFFICIENT_BALANCE/);
      await db.query('rollback to s');

      expect(await balance(db, funding)).toBe(1_000);
      expect(await balance(db, budget)).toBe(0);
      await transfer(db, funding, budget, 1_000);
      expect(await balance(db, funding)).toBe(0);
    });
  });

  it('lets only the external and adjustments accounts go negative', async () => {
    await rolledBack(async (db) => {
      const { rows } = await db.query(
        `select kind::text from public.ledger_accounts where allow_negative order by 1`,
      );
      await account(db, 'external');
      await account(db, 'adjustments');
      await account(db, 'agency_fees');
      const after = await db.query(`select kind::text from public.ledger_accounts where allow_negative order by 1`);
      expect(new Set([...rows, ...after.rows].map((r) => r.kind))).toEqual(new Set(['adjustments', 'external']));
      await expect(
        db.query(`insert into public.ledger_accounts (kind, allow_negative) values ('payout_clearing', true)`),
      ).rejects.toThrow(/ledger_accounts_negative_only_system/);
    });
  });
});

describe('G3 — the ledger is append-only', () => {
  const tables = ['ledger_transactions', 'ledger_entries', 'ledger_accounts'] as const;

  for (const table of tables) {
    it(`rejects UPDATE, DELETE and TRUNCATE on ${table}`, async () => {
      await rolledBack(async (db) => {
        const org = await createBrand(db);
        const external = await account(db, 'external');
        const funding = await account(db, 'client_funding', { org });
        await transfer(db, external, funding, 500, { kind: 'funding_recorded' });

        const attempts = [
          table === 'ledger_entries'
            ? `update public.ledger_entries set amount = amount + 1`
            : table === 'ledger_transactions'
              ? `update public.ledger_transactions set memo = 'changed'`
              : `update public.ledger_accounts set currency = 'SAR'`,
          `delete from public.${table}`,
          `truncate public.${table} cascade`,
        ];
        for (const sql of attempts) {
          await db.query('savepoint s');
          await expect(db.query(sql), sql).rejects.toThrow(/IMMUTABLE_RECORD/);
          await db.query('rollback to s');
        }
      });
    });
  }

  it('rejects changing a balance directly', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const funding = await account(db, 'client_funding', { org });
      for (const sql of [
        `update public.ledger_balances set balance = 999999 where account_id = '${funding}'`,
        `delete from public.ledger_balances where account_id = '${funding}'`,
        `truncate public.ledger_balances`,
      ]) {
        await db.query('savepoint s');
        await expect(db.query(sql), sql).rejects.toThrow(/IMMUTABLE_RECORD/);
        await db.query('rollback to s');
      }
      expect(await balance(db, funding)).toBe(0);
    });
  });
});

describe('G4 — an idempotency key posts once', () => {
  it('returns the original transaction on replay and posts nothing new', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      const idempotencyKey = key('replay');

      const first = await transfer(db, external, funding, 700, { kind: 'funding_recorded', idempotencyKey });
      const second = await transfer(db, external, funding, 700, { kind: 'funding_recorded', idempotencyKey });

      expect(second).toBe(first);
      expect(await balance(db, funding)).toBe(700);
    });
  });

  it('rejects reusing a key for a different transaction', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      const idempotencyKey = key('reuse');
      await transfer(db, external, funding, 700, { kind: 'funding_recorded', idempotencyKey });
      await expect(
        transfer(db, external, funding, 701, { kind: 'funding_recorded', idempotencyKey }),
      ).rejects.toThrow(/IDEMPOTENCY_KEY_REUSED/);
    });
  });
});

describe('G5 — entries belong to the transaction that created their header', () => {
  it('rejects adding entries to a transaction that was committed earlier', async () => {
    const { external, funding, txn } = await committed(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      const txn = await transfer(db, external, funding, 300, { kind: 'funding_recorded' });
      return { external, funding, txn };
    });

    await rolledBack(async (db) => {
      // A perfectly balanced pair — still refused, because the transaction is closed.
      const agency = await account(db, 'agency_fees');
      const payout = await account(db, 'payout_clearing');
      expect([external, funding]).not.toContain(agency);
      await expect(
        db.query(
          `insert into public.ledger_entries (txn_id, account_id, direction, amount)
           values ($1, $2, 'debit', 50), ($1, $3, 'credit', 50)`,
          [txn, agency, payout],
        ),
      ).rejects.toThrow(/LEDGER_TXN_CLOSED/);
    });
  });
});

describe('G6 — no live money before the owner enables it (D7)', () => {
  it('starts in simulated mode', async () => {
    await rolledBack(async (db) => {
      const row = await one<{ value: string }>(db, `select value #>> '{}' as value from public.settings where key = 'ledger_mode'`);
      expect(row.value).toBe('simulated');
    });
  });

  it('rejects a non-simulated transaction while the ledger is in simulated mode', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      await expect(
        transfer(db, external, funding, 100, { kind: 'funding_recorded', simulated: false }),
      ).rejects.toThrow(/LIVE_LEDGER_DISABLED/);
    });
  });

  it('never goes live over simulated entries, and a live ledger takes none', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      await transfer(db, external, funding, 100, { kind: 'funding_recorded' });
      await db.query('savepoint live');
      await expect(db.query(`update public.settings set value = '"live"' where key = 'ledger_mode'`)).rejects.toThrow(/LEDGER_HOLDS_SIMULATION/);
      await db.query('rollback to savepoint live');
      await db.query('alter table public.settings disable trigger settings_ledger_mode_guard');
      await db.query(`update public.settings set value = '"live"' where key = 'ledger_mode'`);
      await expect(transfer(db, external, funding, 100, { kind: 'funding_recorded' })).rejects.toThrow(/SIMULATED_IN_LIVE_LEDGER/);
    });
  });

  it('accepts a non-simulated transaction only after ledger_mode is set to live', async () => {
    await rolledBack(async (db) => {
      await db.query('alter table public.settings disable trigger settings_ledger_mode_guard');   // other files leave simulated entries
      await db.query(`update public.settings set value = '"live"' where key = 'ledger_mode'`);
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      await transfer(db, external, funding, 100, { kind: 'funding_recorded', simulated: false });
      expect(await balance(db, funding)).toBe(100);
    });
  });
});

describe('manual adjustments', () => {
  it('require a written reason and a named actor', async () => {
    await rolledBack(async (db) => {
      const adjustments = await account(db, 'adjustments');
      const fees = await account(db, 'agency_fees');
      await expect(transfer(db, adjustments, fees, 10, { kind: 'manual_adjustment' })).rejects.toThrow(
        /ledger_transactions_adjustment_memo/,
      );
    });
  });
});

describe('BR-6.16 — reconciliation', () => {
  it('stays clean after hundreds of random transfers, including refused ones', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const campaign = await createCampaign(db, org);
      const external = await account(db, 'external');
      const accounts = [
        await account(db, 'client_funding', { org }),
        await account(db, 'campaign_budget', { campaign }),
        await account(db, 'campaign_reserved', { campaign }),
        await account(db, 'agency_fees'),
        await account(db, 'client_refundable', { org }),
      ];
      await transfer(db, external, accounts[0]!, 5_000_000, { kind: 'funding_recorded' });

      // Deterministic pseudo-random sequence, so a failure can be reproduced.
      let seed = 20261222;
      const next = (max: number) => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed % max;
      };
      let refused = 0;
      for (let i = 0; i < 400; i++) {
        const from = accounts[next(accounts.length)]!;
        let to = accounts[next(accounts.length)]!;
        if (to === from) to = external;
        await db.query('savepoint step');
        try {
          await transfer(db, from, to, 1 + next(900_000));
        } catch (error) {
          expect(String(error)).toMatch(/INSUFFICIENT_BALANCE/);
          await db.query('rollback to step');
          refused++;
        }
      }
      expect(refused).toBeGreaterThan(0);

      expect(await reconcile(db)).toEqual([]);
      const totals = await one<{ total: number; negatives: number }>(
        db,
        `select sum(balance)::bigint as total,
                count(*) filter (where balance < 0 and not allow_negative)::int as negatives
           from public.ledger_balances`,
      );
      expect(totals.total).toBe(0);
      expect(totals.negatives).toBe(0);
    });
  });

  it('detects a balance that was corrupted behind the ledger’s back', async () => {
    await rolledBack(async (db) => {
      const org = await createBrand(db);
      const external = await account(db, 'external');
      const funding = await account(db, 'client_funding', { org });
      await transfer(db, external, funding, 1_000, { kind: 'funding_recorded' });

      // Simulate corruption the only way possible: a superuser switching the guard off.
      await db.query('alter table public.ledger_balances disable trigger ledger_balances_guard');
      await db.query('update public.ledger_balances set balance = 1500 where account_id = $1', [funding]);

      const problems = (await reconcile(db)) as Array<{ problem: string; ref: string | null }>;
      expect(problems.map((p) => p.problem).sort()).toEqual(['BALANCE_MISMATCH', 'LEDGER_NOT_ZERO']);
      expect(problems.find((p) => p.problem === 'BALANCE_MISMATCH')?.ref).toBe(funding);
    });
  });
});
