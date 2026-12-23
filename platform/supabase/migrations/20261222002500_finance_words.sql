-- Clip Mode · 0025 · The words Module 9 adds to the ledger and to invoices.
-- Alone in their migration: a new enum value cannot be used in the transaction that adds it.

alter type public.txn_kind add value if not exists 'funding_voided';        -- BR-6.1 entered by mistake
alter type public.txn_kind add value if not exists 'withdrawal_cancelled';  -- by the clipper, before approval
alter type public.txn_kind add value if not exists 'balance_carried';       -- BR-6.12: kept for the next campaign
alter type public.txn_kind add value if not exists 'appeal_settled';        -- BR-7.7: owed after settlement
alter type public.invoice_kind add value if not exists 'campaign';          -- one invoice: rewards budget and fee
