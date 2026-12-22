-- Clip Mode · 0001 · Foundation: extensions, enumerated types, shared helpers.
-- Conventions (docs/specs/DATABASE-SCHEMA.md §1):
--   * money is an integer number of halalas (bigint), currency SAR — never numeric/float
--   * state changes go through SQL command functions, never ad-hoc UPDATEs
--   * financial and audit records are append-only

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext   with schema extensions;

-- Functions that are not part of the public API live here (not exposed by PostgREST).
create schema if not exists internal;

-- ── Identity ──────────────────────────────────────────────────────────────
create type public.user_status        as enum ('active', 'suspended', 'deactivated');
create type public.org_type           as enum ('agency', 'brand');
create type public.org_status         as enum ('active', 'suspended');
create type public.member_role        as enum (
  'agency_owner', 'campaign_manager', 'reviewer', 'finance', 'community',
  'brand_owner', 'brand_member'
);
create type public.clipper_status     as enum ('applied', 'approved', 'suspended', 'banned');
create type public.application_status as enum ('pending', 'approved', 'rejected');
create type public.platform_t         as enum ('tiktok', 'instagram', 'youtube', 'snapchat', 'x');
create type public.verification_t     as enum ('unverified', 'manual', 'oauth');

-- ── Campaigns ─────────────────────────────────────────────────────────────
create type public.campaign_status    as enum (
  'draft', 'in_review', 'approved', 'active', 'paused', 'completed', 'cancelled', 'settled'
);
create type public.pricing_t          as enum ('cpm', 'fixed', 'hybrid');
create type public.asset_kind         as enum ('raw', 'brief', 'brand', 'other');
create type public.participant_status as enum ('joined', 'left', 'removed');

-- ── Clips, review, views ──────────────────────────────────────────────────
create type public.clip_status        as enum (
  'submitted', 'in_review', 'needs_changes', 'approved', 'rejected', 'suspended', 'reversed'
);
create type public.reason_kind        as enum ('fixable', 'reject', 'fraud');
create type public.review_side        as enum ('agency', 'brand');
create type public.review_decision    as enum ('approve', 'request_changes', 'reject', 'suspend', 'reinstate');
create type public.snapshot_source    as enum ('api', 'manual');
create type public.snapshot_status    as enum ('recorded', 'approved', 'rejected');
create type public.flag_severity      as enum ('low', 'medium', 'high');
create type public.flag_status        as enum ('open', 'cleared', 'confirmed');
create type public.appeal_status      as enum ('open', 'upheld', 'overturned', 'withdrawn');

-- ── Money ─────────────────────────────────────────────────────────────────
create type public.account_kind       as enum (
  'client_funding', 'campaign_budget', 'campaign_reserved',
  'clipper_pending', 'clipper_available', 'clipper_withdrawing',
  'agency_fees', 'vat_payable', 'client_refundable', 'payout_clearing',
  'external', 'adjustments'
);
create type public.txn_kind           as enum (
  'funding_recorded', 'campaign_funded', 'reward_reserved', 'reserve_released',
  'reward_accrued', 'reward_released', 'reward_reversed',
  'withdrawal_requested', 'withdrawal_paid', 'withdrawal_rejected',
  'campaign_settled', 'refund_paid', 'manual_adjustment'
);
create type public.entry_direction    as enum ('debit', 'credit');
create type public.funding_method     as enum ('simulated', 'bank_transfer', 'provider');
create type public.funding_status     as enum ('pending', 'confirmed', 'failed');
create type public.payout_kind        as enum ('simulated', 'iban');
create type public.withdrawal_status  as enum ('requested', 'approved', 'paid', 'rejected', 'cancelled');
create type public.invoice_kind       as enum ('fee', 'budget', 'credit_note');
create type public.invoice_status     as enum ('draft', 'issued', 'paid', 'void');

-- ── Operations ────────────────────────────────────────────────────────────
create type public.scan_status          as enum ('pending', 'clean', 'blocked');
create type public.notification_channel as enum ('in_app', 'email');
create type public.ticket_status        as enum ('open', 'pending', 'resolved', 'closed');
create type public.article_audience     as enum ('clipper', 'brand');
create type public.job_status           as enum ('queued', 'running', 'done', 'failed');

-- ── Shared trigger helpers ────────────────────────────────────────────────
create function internal.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Rejects any UPDATE / DELETE / TRUNCATE on append-only tables.
create function internal.forbid_mutation() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'IMMUTABLE_RECORD'
    using detail = format('%s on %I.%I is not allowed; this table is append-only',
                          tg_op, tg_table_schema, tg_table_name),
          errcode = 'P0001';
end $$;
