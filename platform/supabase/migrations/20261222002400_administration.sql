-- Clip Mode · 0024 · The agency's administration (Module 8).
--
--   1. the settings of BUSINESS-RULES §11, changed by the owner through one command;
--   2. how views below the minimum count is part of what a campaign agreed to, so changing
--      the setting never changes a campaign that already runs;
--   3. proofs of views are removed some months after the campaign is settled (§10);
--   4. the audit log, read by the owner;
--   5. a clipper's file, and the permanent stop (BR-7.3);
--   6. the operations room;
--   7. who runs a campaign.

-- ── 1. Settings ────────────────────────────────────────────────────────────

-- What may be changed on the settings screen, and within which limits. A setting that is not
-- here is not changed through the API: the ledger's mode and the payment provider (D7), and
-- whatever belongs to a part of the system that does not exist yet. Module 9 adds the
-- settings of withdrawals to this list.
--   int:     { min, max }           decimal: two places at most      bool
--   choice:  { options, null_ok }   map: { keys, min, max }          limits: { }
create function internal.setting_rules() returns table (key text, kind text, rule jsonb)
language sql immutable set search_path = '' as $$
  values
    ('require_dual_control',        'bool',   '{}'::jsonb),
    ('close_submissions_pct',       'int',    '{"min":1,"max":100}'),
    ('earning_window_days',         'int',    '{"min":1,"max":365}'),
    ('hold_days',                   'int',    '{"min":0,"max":90}'),
    ('min_views_mode',              'choice', '{"options":["threshold","excess"]}'),
    ('fix_window_hours',            'int',    '{"min":1,"max":720}'),
    ('appeal_window_days',          'int',    '{"min":1,"max":90}'),
    ('fraud_thresholds',            'map',    '{"keys":["view_jump_pct"],"min":1,"max":100000,"null_ok":true}'),
    ('evidence_retention_months',   'int',    '{"min":1,"max":120}'),
    ('vat_rate',                    'decimal','{"min":0,"max":100}'),
    ('vat_base',                    'choice', '{"options":["fee_only","full"],"null_ok":true}'),
    ('clipper_signup',              'choice', '{"options":["application","invite_only"]}'),
    ('clipper_min_age',             'int',    '{"min":13,"max":99}'),
    ('social_accounts_max',         'int',    '{"min":1,"max":50}'),
    ('social_account_claim_hours',  'int',    '{"min":1,"max":720}'),
    ('campaign_content_max_items',  'int',    '{"min":1,"max":500}'),
    ('upload_limits_mb',            'map',    '{"keys":["video","image","document"],"min":1,"max":5120}'),
    ('invite_ttl_days',             'int',    '{"min":1,"max":30}'),
    ('reauth_window_minutes',       'int',    '{"min":5,"max":120}'),
    ('session_idle_minutes_agency', 'int',    '{"min":15,"max":1440}'),
    ('session_idle_minutes_other',  'int',    '{"min":60,"max":129600}'),
    ('rate_limits',                 'limits', '{"max":100000,"minutes":43200}')
$$;

-- A whole number inside the limits, or nothing that is one.
create function internal.whole_between(p_value jsonb, p_min bigint, p_max bigint) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p_value) = 'number'
              then (p_value #>> '{}')::numeric = trunc((p_value #>> '{}')::numeric)
                   and (p_value #>> '{}')::numeric between p_min and p_max
              else false end
$$;

-- The new value of a setting, or a refusal. For the settings that hold several figures
-- (`map`, `limits`) only the ones given change; an unknown name among them is refused.
create function internal.setting_checked(p_key text, p_current jsonb, p_value jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_kind text;
  v_rule jsonb;
  v_ok boolean := false;
  v_entry record;
begin
  select r.kind, r.rule into v_kind, v_rule from internal.setting_rules() r where r.key = p_key;
  if not found then
    perform internal.fail(case when exists (select 1 from public.settings s where s.key = p_key) then 'SETTING_LOCKED' else 'NOT_FOUND' end);
  end if;
  if p_value is null or (jsonb_typeof(p_value) = 'null' and v_kind <> 'choice') then
    perform internal.fail('VALIDATION_FAILED', 'value');
  end if;
  if v_kind = 'bool' then
    v_ok := jsonb_typeof(p_value) = 'boolean';
  elsif v_kind = 'int' then
    v_ok := internal.whole_between(p_value, (v_rule ->> 'min')::bigint, (v_rule ->> 'max')::bigint);
  elsif v_kind = 'decimal' then
    if jsonb_typeof(p_value) = 'number' then
      v_ok := (p_value #>> '{}')::numeric between (v_rule ->> 'min')::numeric and (v_rule ->> 'max')::numeric
              and round((p_value #>> '{}')::numeric, 2) = (p_value #>> '{}')::numeric;
    end if;
  elsif v_kind = 'choice' then
    v_ok := case when jsonb_typeof(p_value) = 'null' then coalesce((v_rule ->> 'null_ok')::boolean, false)
                 else jsonb_typeof(p_value) = 'string' and v_rule -> 'options' @> p_value end;
  elsif jsonb_typeof(p_value) = 'object' and p_value <> '{}'::jsonb then
    v_ok := true;
    for v_entry in select e.key, e.value from jsonb_each(p_value) e loop
      if v_kind = 'map' then
        v_ok := v_ok and v_rule -> 'keys' ? v_entry.key
                and case when jsonb_typeof(v_entry.value) = 'null' then coalesce((v_rule ->> 'null_ok')::boolean, false)
                         else internal.whole_between(v_entry.value, (v_rule ->> 'min')::bigint, (v_rule ->> 'max')::bigint) end;
      else
        v_ok := v_ok and coalesce(p_current, '{}'::jsonb) ? v_entry.key and jsonb_typeof(v_entry.value) = 'object'
                and internal.whole_between(v_entry.value -> 'max', 1, (v_rule ->> 'max')::bigint)
                and internal.whole_between(v_entry.value -> 'window_minutes', 1, (v_rule ->> 'minutes')::bigint)
                and (select count(*) from jsonb_object_keys(v_entry.value)) = 2;
      end if;
    end loop;
  end if;
  if not coalesce(v_ok, false) then
    perform internal.fail('VALIDATION_FAILED', 'value');
  end if;
  return case when v_kind in ('map', 'limits') then coalesce(p_current, '{}'::jsonb) || p_value else p_value end;
end $$;

-- The owner, with a recent proof of who they are, as for the agency's team.
create function public.cmd_setting_update(p_key text, p_value jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_before jsonb;
  v_after jsonb;
begin
  perform internal.require_agency_role('agency_owner');
  if not authz.recent_auth(make_interval(mins => internal.setting_int('reauth_window_minutes', 15))) then
    perform internal.fail('REAUTH_REQUIRED');
  end if;
  select s.value into v_before from public.settings s where s.key = p_key for update;
  v_after := internal.setting_checked(p_key, v_before, p_value);
  if v_after = v_before then
    return;
  end if;
  insert into public.settings (key, value, updated_by, updated_at) values (p_key, v_after, authz.uid(), now())
  on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  perform internal.audit_write('setting.updated', 'settings', null,
    jsonb_build_object('key', p_key, 'value', v_before), jsonb_build_object('key', p_key, 'value', v_after));
end $$;

-- For the owner's screen: every setting, its limits where it can be changed (null: it cannot),
-- and who changed it last.
create function public.settings_list()
returns table (key text, value jsonb, kind text, rule jsonb, updated_at timestamptz, updated_by_name text)
language sql stable security definer set search_path = '' as $$
  select s.key, s.value, r.kind, r.rule, case when s.updated_by is not null then s.updated_at end, p.full_name
    from public.settings s
    left join internal.setting_rules() r on r.key = s.key
    left join public.profiles p on p.id = s.updated_by
   where (select authz.is_owner())
   order by s.key
$$;

-- ── 2. What a campaign agreed to ───────────────────────────────────────────
-- How views below the minimum count (BR-5.3) is settled when a campaign is approved, like its
-- prices, and every version of its instructions carries it from then on. Changing the setting
-- reaches campaigns approved afterwards.
alter table public.campaigns add column min_views_mode text check (min_views_mode in ('threshold', 'excess'));
update public.campaigns
   set min_views_mode = coalesce(internal.setting_json('min_views_mode') #>> '{}', 'threshold')
 where status not in ('draft', 'in_review');

create function internal.campaign_fix_views_mode() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.min_views_mode := coalesce(internal.setting_json('min_views_mode') #>> '{}', 'threshold');
  return new;
end $$;
create trigger campaigns_fix_views_mode before update on public.campaigns
  for each row when (old.status = 'in_review' and new.status = 'approved')
  execute function internal.campaign_fix_views_mode();


create or replace function internal.campaign_terms_snapshot(p_campaign uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'pricing_model', c.pricing_model, 'rate_per_1000', c.rate_per_1000, 'fixed_reward', c.fixed_reward,
    'min_views', c.min_views, 'clip_cap', c.clip_cap, 'clipper_cap', c.clipper_cap,
    'earning_window_days', c.earning_window_days, 'hold_days', c.hold_days,
    'rewards_budget', c.rewards_budget, 'fee_amount', c.fee_amount,
    'starts_at', c.starts_at, 'ends_at', c.ends_at,
    'min_views_mode', coalesce(c.min_views_mode, internal.setting_json('min_views_mode') #>> '{}', 'threshold'))
    from public.campaigns c where c.id = p_campaign
$$;

-- As in 0021; `p_mode` now only speaks for a version written before versions carried their own.
create or replace function internal.reward_target(p_terms jsonb, p_views bigint, p_accepted boolean, p_mode text, p_room bigint) returns bigint
language plpgsql immutable set search_path = '' as $$
declare
  v_model text := p_terms ->> 'pricing_model';
  v_min bigint := coalesce((p_terms ->> 'min_views')::bigint, 0);
  v_counting numeric := case when p_views < v_min then 0 when coalesce(p_terms ->> 'min_views_mode', p_mode) = 'excess' then p_views - v_min else p_views end;
  v_target bigint := 0;
begin
  if v_model in ('cpm', 'hybrid') then
    v_target := floor(v_counting * coalesce((p_terms ->> 'rate_per_1000')::bigint, 0) / 1000)::bigint;
  end if;
  if v_model in ('fixed', 'hybrid') and p_accepted then
    v_target := v_target + coalesce((p_terms ->> 'fixed_reward')::bigint, 0);
  end if;
  v_target := least(v_target, (p_terms ->> 'clip_cap')::bigint);     -- least() passes over a null
  if p_room is not null then
    v_target := least(v_target, p_room);
  end if;
  return greatest(v_target, 0);
end $$;

-- As in 0015, and how views below the minimum count: a clipper reads it before joining (BR-8.3).
create or replace view public.clipper_campaigns with (security_barrier = true) as
select c.id, c.code, c.title_ar, c.title_en, c.objective, c.audience_note, c.category, c.status,
       c.platforms, c.pricing_model, c.rate_per_1000, c.fixed_reward, c.min_views, c.clip_cap,
       c.clipper_cap, c.earning_window_days, c.hold_days, c.audience_rule, c.starts_at, c.ends_at,
       c.submissions_closed_at, c.current_terms_version, c.is_demo,
       o.name_ar as brand_name_ar, o.name_en as brand_name_en,
       coalesce(p.status = 'joined', false) as joined,
       (select greatest(0, least(100, floor(b.balance * 100.0 / c.rewards_budget)))::int
          from public.ledger_accounts a join public.ledger_balances b on b.account_id = a.id
         where a.kind = 'campaign_budget' and a.campaign_id = c.id and c.rewards_budget > 0) as budget_remaining_pct,
       p.accepted_terms_version,
       p.status as participation,
       coalesce(c.min_views_mode, (select s.value #>> '{}' from public.settings s where s.key = 'min_views_mode'), 'threshold') as min_views_mode
  from public.campaigns c
  join public.organizations o on o.id = c.org_id
  left join public.campaign_participants p
    on p.campaign_id = c.id and p.clipper_id = authz.clipper_id()
 where authz.clipper_id() is not null
   and (
     (c.status = 'active' and authz.clipper_approved())
     or (p.clipper_id is not null and c.status in ('active', 'paused', 'completed', 'settled'))
   );

-- ── 3. Proofs are not kept for ever (BUSINESS-RULES §10) ────────────────────
-- The row stays, so the reading still says that it had a proof and who looked at it; the file
-- itself is deleted by the server, which then says so here.
alter table public.files add column removed_at timestamptz;

create function public.expired_proofs() returns table (file_id uuid, bucket text, path text)
language sql stable security definer set search_path = '' as $$
  select f.id, f.bucket, f.path
    from public.files f
    join public.view_snapshots s on s.evidence_file_id = f.id
    join public.clips k on k.id = s.clip_id
    join public.campaigns c on c.id = k.campaign_id
   where f.bucket = 'view-proofs' and f.removed_at is null
     and c.settled_at < now() - make_interval(months => internal.setting_int('evidence_retention_months', 6))
     and not exists (select 1 from public.appeals a where a.clip_id = k.id and a.status = 'open')
   order by c.settled_at, f.id
   limit 50
$$;

-- Only what the list above names can be recorded as removed.
create function public.cmd_proof_removed(p_file uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.expired_proofs() e where e.file_id = p_file) then
    return false;
  end if;
  update public.files set removed_at = clock_timestamp() where id = p_file;
  perform internal.audit_write('file.expired', 'files', p_file, null,
    jsonb_build_object('months', internal.setting_int('evidence_retention_months', 6)));
  return true;
end $$;

-- As before, and a file that was removed is not found.
create or replace function public.cmd_file_open(p_file uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_file public.files;
  v_title text;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select f.* into v_file
    from public.files f
   where f.id = p_file and f.removed_at is null
     and ((f.owner_user_id = authz.uid() and f.purpose <> 'campaign_asset')
          or authz.is_agency()
          or f.org_id = any (authz.brand_orgs())
          or authz.clipper_file(f.id));
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  select a.title into v_title from public.campaign_assets a where a.file_id = v_file.id;
  perform internal.audit_write('file.opened', 'files', v_file.id, null,
    jsonb_build_object('campaign_id', v_file.campaign_id, 'purpose', v_file.purpose));
  return jsonb_build_object(
    'bucket', v_file.bucket, 'path', v_file.path, 'mime', v_file.mime, 'size_bytes', v_file.size_bytes,
    'title', v_title, 'campaign_id', v_file.campaign_id);
end $$;

-- As in 0022, with the mode of the clip's own version and without the proofs that were removed.
create or replace function public.clip_reward_detail(p_clip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_campaign public.campaigns;
  v_terms jsonb;
  v_mode text := coalesce(internal.setting_json('min_views_mode') #>> '{}', 'threshold');
  v_room bigint;
  v_end timestamptz;
  v_acc public.reward_accruals;
begin
  if authz.uid() is null or not authz.has_agency_role('reviewer', 'campaign_manager') then
    return null;
  end if;
  select * into v_clip from public.clips k where k.id = p_clip;
  if not found then
    return null;
  end if;
  select * into v_campaign from public.campaigns c where c.id = v_clip.campaign_id;
  select * into v_acc from public.reward_accruals r where r.clip_id = p_clip;
  v_terms := internal.reward_terms(v_clip.campaign_id, v_clip.terms_version);
  v_room := internal.reward_room(v_clip.campaign_id, v_clip.clipper_id, p_clip, (v_terms ->> 'clipper_cap')::bigint);
  v_end := internal.clip_window_end(p_clip);
  return jsonb_build_object(
    'clip', jsonb_build_object('id', v_clip.id, 'status', v_clip.status, 'platform', v_clip.platform, 'url', v_clip.url,
      'submitted_at', v_clip.submitted_at, 'decided_at', v_clip.decided_at, 'terms_version', v_clip.terms_version,
      'window_ends_at', v_end, 'window_open', v_end > now() and v_campaign.settled_at is null),
    'campaign', jsonb_build_object('id', v_campaign.id, 'code', v_campaign.code, 'title_ar', v_campaign.title_ar,
      'title_en', v_campaign.title_en, 'status', v_campaign.status, 'settled_at', v_campaign.settled_at),
    'clipper', (select jsonb_build_object('id', p.user_id, 'display_name', p.display_name, 'status', p.status)
                  from public.clipper_profiles p where p.user_id = v_clip.clipper_id),
    'account', (select jsonb_build_object('handle', a.handle, 'profile_url', internal.social_profile_url(a.platform, a.handle))
                  from public.social_accounts a where a.id = v_clip.social_account_id),
    'terms', case when v_terms is not null then jsonb_build_object('pricing_model', v_terms -> 'pricing_model',
      'rate_per_1000', v_terms -> 'rate_per_1000', 'fixed_reward', v_terms -> 'fixed_reward', 'min_views', v_terms -> 'min_views',
      'min_views_mode', coalesce(v_terms ->> 'min_views_mode', v_mode), 'clip_cap', v_terms -> 'clip_cap', 'clipper_cap', v_terms -> 'clipper_cap',
      'hold_days', v_terms -> 'hold_days', 'earning_window_days', v_terms -> 'earning_window_days') end,
    'approved_views', v_clip.approved_views,
    'reward', jsonb_build_object(
      'target', case when v_terms is not null and v_clip.status not in ('rejected', 'reversed')
                     then internal.reward_target(v_terms, v_clip.approved_views, true, v_mode, v_room) end,
      'reserved', coalesce(v_acc.reserved, 0), 'held', coalesce(v_acc.accrued - v_acc.released - v_acc.reversed, 0),
      'released', coalesce(v_acc.released, 0), 'reversed', coalesce(v_acc.reversed, 0), 'uncovered', coalesce(v_acc.uncovered, 0),
      'clipper_room', v_room, 'budget_left', internal.ledger_balance_of('campaign_budget', null, v_clip.campaign_id),
      'is_simulated', internal.ledger_is_simulated()),
    'readings', coalesce((
      select jsonb_agg(jsonb_build_object('snapshot_id', s.id, 'views', s.views, 'source', s.source, 'status', s.status,
               'counted', s.counted, 'captured_at', s.captured_at, 'recorded_at', s.created_at, 'recorded_by_name', w.full_name,
               'recorded_by_me', coalesce(s.recorded_by = authz.uid(), false), 'in_window', s.captured_at <= v_end,
               'can_decide', s.status = 'recorded' and authz.has_agency_role('reviewer')
                             and (s.recorded_by is distinct from authz.uid() or not internal.dual_control_on()),
               'proof', case when f.id is not null and f.removed_at is null then jsonb_build_object('file_id', f.id, 'mime', f.mime, 'size_bytes', f.size_bytes) end,
               'decided_at', s.approved_at, 'decided_by_name', d.full_name, 'note', s.note) order by s.created_at desc, s.id)
        from public.view_snapshots s
        left join public.files f on f.id = s.evidence_file_id
        left join public.profiles w on w.id = s.recorded_by
        left join public.profiles d on d.id = s.approved_by
       where s.clip_id = p_clip), '[]'::jsonb),
    'holds', coalesce((
      select jsonb_agg(jsonb_build_object('hold_id', h.id, 'amount', h.amount, 'status', h.status, 'release_at', h.release_at,
               'released_at', h.released_at, 'views', s.views, 'captured_at', s.captured_at,
               'blocked', case when h.status = 'held' then internal.hold_block(h.clip_id, h.clipper_id) end) order by h.created_at desc, h.id)
        from public.reward_holds h left join public.view_snapshots s on s.id = h.snapshot_id
       where h.clip_id = p_clip), '[]'::jsonb),
    'flags', coalesce((
      select jsonb_agg(jsonb_build_object('flag_id', f.id, 'signal', f.signal, 'severity', f.severity, 'status', f.status,
               'created_at', f.created_at, 'raised_by_name', w.full_name, 'raised_by_me', coalesce(f.raised_by = authz.uid(), false),
               'details', f.details, 'resolved_at', f.resolved_at, 'resolved_by_name', d.full_name, 'resolution_note', f.resolution_note,
               'reversal_id', (select r.id from public.reward_reversals r where r.flag_id = f.id)) order by f.created_at desc, f.id)
        from public.fraud_flags f
        left join public.profiles w on w.id = f.raised_by
        left join public.profiles d on d.id = f.resolved_by
       where f.clip_id = p_clip), '[]'::jsonb),
    'can', jsonb_build_object('record', authz.has_agency_role('reviewer'), 'raise', true,
      'manage', authz.has_agency_role('campaign_manager'), 'dual_control', internal.dual_control_on()));
end $$;

-- ── 4. The audit log ───────────────────────────────────────────────────────
create index audit_log_group on public.audit_log (split_part(action, '.', 1), id);

-- For the owner alone. The newest first, 50 and one more; `p_before` continues a list.
create function public.audit_entries(
  p_group text default null, p_actor uuid default null, p_entity uuid default null,
  p_from timestamptz default null, p_to timestamptz default null, p_before bigint default null
) returns table (
  id bigint, at timestamptz, actor_id uuid, actor_name text, actor_role text, action text,
  entity text, entity_id uuid, before jsonb, after jsonb, ip text
)
language sql stable security definer set search_path = '' as $$
  select a.id, a.at, a.actor_id, p.full_name, a.actor_role, a.action, a.entity, a.entity_id, a.before, a.after, host(a.ip)
    from public.audit_log a left join public.profiles p on p.id = a.actor_id
   where (select authz.is_owner())
     and (p_group is null or split_part(a.action, '.', 1) = p_group)
     and (p_actor is null or a.actor_id = p_actor)
     and (p_entity is null or a.entity_id = p_entity)
     and (p_from is null or a.at >= p_from) and (p_to is null or a.at < p_to)
     and (p_before is null or a.id < p_before)
   order by a.id desc
   limit 51
$$;

-- ── 5. A clipper's file ────────────────────────────────────────────────────

-- BR-7.3, the last step: a permanent stop, decided by a campaign manager. What was released to
-- the clipper before it does not lapse (BR-8.4).
create function public.cmd_clipper_ban(p_clipper uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clipper_status;
  v_reason text;
begin
  perform internal.require_agency_role('campaign_manager');
  v_reason := internal.required_reason(p_reason);
  select k.status into v_status from public.clipper_profiles k where k.user_id = p_clipper for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status not in ('approved', 'suspended') then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.clipper_profiles set status = 'banned', suspension_reason = v_reason where user_id = p_clipper;
  perform internal.audit_write('clipper.banned', 'clipper_profiles', p_clipper,
    jsonb_build_object('status', v_status), jsonb_build_object('status', 'banned', 'reason', v_reason));
  perform internal.notify(p_clipper, 'clipper.banned', 'أُوقف حسابك نهائياً', 'Your account was permanently stopped', '/clipper');
end $$;

-- For a mistake. The owner alone, and only as far as "suspended": activating the account
-- again is then the usual step, taken and recorded on its own.
create function public.cmd_clipper_unban(p_clipper uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clipper_status;
  v_reason text;
begin
  perform internal.require_agency_role('agency_owner');
  v_reason := internal.required_reason(p_reason);
  select k.status into v_status from public.clipper_profiles k where k.user_id = p_clipper for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status <> 'banned' then
    perform internal.fail('INVALID_STATE');
  end if;
  update public.clipper_profiles set status = 'suspended' where user_id = p_clipper;
  perform internal.audit_write('clipper.unbanned', 'clipper_profiles', p_clipper,
    jsonb_build_object('status', v_status), jsonb_build_object('status', 'suspended', 'reason', v_reason));
end $$;

-- Everything the people who look after clippers need on one page. What concerns flags is for
-- campaign managers only. Null for everybody else.
create function public.clipper_file(p_clipper uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_manager boolean := authz.has_agency_role('campaign_manager');
begin
  if authz.uid() is null or not authz.has_agency_role('community', 'campaign_manager') then
    return null;
  end if;
  return (
    select jsonb_build_object(
      'clipper', jsonb_build_object('id', k.user_id, 'display_name', k.display_name, 'full_name', p.full_name, 'email', u.email,
        'phone', p.phone, 'country', k.country, 'city', k.city, 'bio', k.bio, 'status', k.status, 'reason', k.suspension_reason,
        'approved_at', k.approved_at, 'approved_by_name', b.full_name, 'created_at', k.created_at),
      'money', jsonb_build_object('available', coalesce(s.available, 0), 'pending', coalesce(s.pending, 0),
        'paid', coalesce(s.paid_total, 0), 'is_simulated', internal.ledger_is_simulated()),
      'views', internal.views_figure(array(select distinct c.campaign_id from public.clips c where c.clipper_id = p_clipper), p_clipper),
      'clips', (select jsonb_build_object('total', count(*), 'approved', count(*) filter (where c.status = 'approved'),
                         'rejected', count(*) filter (where c.status = 'rejected'),
                         'waiting', count(*) filter (where c.status in ('submitted', 'in_review', 'needs_changes')),
                         'reversed', count(*) filter (where c.status = 'reversed'),
                         'suspended', count(*) filter (where c.status = 'suspended'))
                  from public.clips c where c.clipper_id = p_clipper),
      'flags', case when v_manager then (select jsonb_build_object('open', count(*) filter (where f.status = 'open'),
                         'confirmed', count(*) filter (where f.status = 'confirmed')) from public.fraud_flags f where f.clipper_id = p_clipper) end,
      'accounts', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'platform', a.platform, 'handle', a.handle,
                         'verified', a.verified_at is not null, 'profile_url', internal.social_profile_url(a.platform, a.handle)) order by a.created_at, a.id)
                  from public.social_accounts a where a.clipper_id = p_clipper), '[]'::jsonb),
      'campaigns', coalesce((select jsonb_agg(x.item order by x.at desc) from (
                  select jsonb_build_object('id', c.id, 'code', c.code, 'title_ar', c.title_ar, 'title_en', c.title_en, 'status', c.status,
                           'joined_at', j.joined_at, 'participation', j.status,
                           'clips', (select count(*) from public.clips x where x.campaign_id = c.id and x.clipper_id = p_clipper)) as item,
                         j.joined_at as at
                    from public.campaign_participants j join public.campaigns c on c.id = j.campaign_id
                   where j.clipper_id = p_clipper order by j.joined_at desc limit 20) x), '[]'::jsonb),
      'recent', coalesce((select jsonb_agg(x.item order by x.at desc) from (
                  select jsonb_build_object('id', c.id, 'platform', c.platform, 'status', c.status, 'submitted_at', c.submitted_at,
                           'campaign_code', g.code, 'campaign_title_ar', g.title_ar, 'campaign_title_en', g.title_en) as item, c.submitted_at as at
                    from public.clips c join public.campaigns g on g.id = c.campaign_id
                   where c.clipper_id = p_clipper order by c.submitted_at desc limit 10) x), '[]'::jsonb),
      'history', coalesce((select jsonb_agg(jsonb_build_object('at', l.at, 'action', l.action, 'actor_name', w.full_name,
                           'note', coalesce(l.after ->> 'reason', l.after ->> 'note')) order by l.id desc)
                  from public.audit_log l left join public.profiles w on w.id = l.actor_id
                 where l.action like 'clipper.%'
                   and ((l.entity = 'clipper_profiles' and l.entity_id = p_clipper)
                     or (l.entity = 'clipper_applications' and l.entity_id in (select a.id from public.clipper_applications a where a.user_id = p_clipper)))), '[]'::jsonb),
      'can', jsonb_build_object('manage', v_manager, 'unban', authz.is_owner()))
      from public.clipper_profiles k
      join public.profiles p on p.id = k.user_id
      join auth.users u on u.id = k.user_id
      left join public.profiles b on b.id = k.approved_by
      left join public.clipper_stats s on s.clipper_id = k.user_id
     where k.user_id = p_clipper);
end $$;

-- ── 6. The operations room ─────────────────────────────────────────────────
-- What waits for the agency, each queue only for the roles that work it: how many, and since
-- when the longest has waited. A queue that is not the caller's is absent, not zero.
create function public.operations_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_manager boolean := authz.has_agency_role('campaign_manager');
  v_reviewer boolean := authz.has_agency_role('reviewer');
  v_community boolean := authz.has_agency_role('community');
  v_finance boolean := authz.has_agency_role('finance');
  q jsonb := '[]'::jsonb;
begin
  if authz.uid() is null or not authz.is_agency() then
    return null;
  end if;
  if v_reviewer or v_manager then
    q := q || (select jsonb_build_object('queue', 'clips', 'count', count(*), 'since', min(coalesce(k.resubmitted_at, k.submitted_at)))
                 from public.clips k where k.status = any (internal.clip_show_statuses('waiting')));
  end if;
  if v_reviewer then
    q := q || (select jsonb_build_object('queue', 'readings', 'count', count(*), 'since', min(s.created_at))
                 from public.view_snapshots s where s.status = 'recorded');
  end if;
  if v_reviewer or v_community then
    q := q || (select jsonb_build_object('queue', 'accounts', 'count', count(*), 'since', min(a.check_requested_at))
                 from public.social_accounts a where a.verification = 'unverified' and a.check_requested_at is not null);
  end if;
  if v_manager or v_reviewer then
    q := q || (select jsonb_build_object('queue', 'flags', 'count', count(*), 'since', min(f.created_at))
                 from public.fraud_flags f where f.status = 'open');
  end if;
  if v_manager then
    q := q || (select jsonb_build_object('queue', 'appeals', 'count', count(*), 'since', min(a.created_at))
                 from public.appeals a where a.status = 'open')
           || (select jsonb_build_object('queue', 'campaigns', 'count', count(*), 'since',
                        min((select max(e.at) from public.campaign_state_events e where e.campaign_id = c.id and e.to_status = 'in_review')))
                 from public.campaigns c where c.status = 'in_review')
           || (select jsonb_build_object('queue', 'pauses', 'count', count(*), 'since', min(c.pause_requested_at))
                 from public.campaigns c where c.pause_requested_at is not null and c.status = 'active');
  end if;
  if v_manager or v_finance then
    q := q || (select jsonb_build_object('queue', 'funding', 'count', count(*), 'since',
                        min((select max(e.at) from public.campaign_state_events e where e.campaign_id = c.id and e.to_status = 'approved')))
                 from public.campaigns c
                where c.status = 'approved' and internal.campaign_funded_txn(c.id) is null);
  end if;
  if v_community or v_manager then
    q := q || (select jsonb_build_object('queue', 'applications', 'count', count(*), 'since', min(a.created_at))
                 from public.clipper_applications a where a.status = 'pending')
           || (select jsonb_build_object('queue', 'requests', 'count', count(*), 'since', min(i.created_at))
                 from public.inquiries i where i.status = 'new');
  end if;
  return jsonb_build_object(
    'queues', q,
    -- Clips received on each of the last fourteen days, in the agency's own time.
    'daily', case when v_reviewer or v_manager then (
      select jsonb_agg(jsonb_build_object('day', d.day, 'clips', (
               select count(*) from public.clips k
                where k.submitted_at >= (d.day::timestamp at time zone 'Asia/Riyadh')
                  and k.submitted_at < ((d.day + 1)::timestamp at time zone 'Asia/Riyadh'))) order by d.day)
        from (select ((now() at time zone 'Asia/Riyadh')::date - n) as day from generate_series(0, 13) n) d) end,
    'running', case when v_manager or v_finance then coalesce((
      select jsonb_agg(x.item order by x.ends_at, x.id) from (
        select jsonb_build_object('id', c.id, 'code', c.code, 'title_ar', c.title_ar, 'title_en', c.title_en,
                 'client_ar', o.name_ar, 'client_en', o.name_en, 'status', c.status, 'ends_at', c.ends_at, 'manager_name', m.full_name,
                 'budget', c.rewards_budget, 'spent', coalesce(s.spent, 0), 'reserved', coalesce(s.reserved, 0),
                 'remaining', coalesce(s.remaining, 0), 'is_simulated', internal.ledger_is_simulated()) as item, c.ends_at, c.id
          from public.campaigns c join public.organizations o on o.id = c.org_id
          left join public.campaign_stats s on s.campaign_id = c.id
          left join public.profiles m on m.id = c.managed_by
         where c.status in ('active', 'paused') order by c.ends_at, c.id limit 8) x), '[]'::jsonb) end);
end $$;

-- ── 7. Who runs a campaign ─────────────────────────────────────────────────
create function public.campaign_managers() returns table (user_id uuid, full_name text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name
    from public.memberships m join public.profiles p on p.id = m.user_id
   where authz.has_agency_role('campaign_manager') and m.org_id = authz.agency_org()
     and m.roles && array['campaign_manager', 'agency_owner']::public.member_role[] and p.status = 'active'
   order by p.full_name, p.id
$$;

create function public.cmd_campaign_assign_manager(p_campaign uuid, p_manager uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.campaigns := internal.campaign_for_manager(p_campaign);
begin
  if v_row.status in ('settled', 'cancelled') then
    perform internal.fail('INVALID_STATE');
  end if;
  if not exists (select 1 from public.campaign_managers() m where m.user_id = p_manager) then
    perform internal.fail('VALIDATION_FAILED', 'manager');
  end if;
  if v_row.managed_by is not distinct from p_manager then
    return;
  end if;
  update public.campaigns set managed_by = p_manager where id = p_campaign;
  perform internal.audit_write('campaign.manager_assigned', 'campaigns', p_campaign,
    jsonb_build_object('managed_by', v_row.managed_by), jsonb_build_object('managed_by', p_manager));
  if p_manager <> authz.uid() then
    perform internal.notify(p_manager, 'campaign.assigned', 'أُسندت إليك الحملة: ' || v_row.code, 'A campaign was assigned to you: ' || v_row.code,
      internal.campaign_link('admin', p_campaign));
  end if;
end $$;

-- ── 5. Who may call what ───────────────────────────────────────────────────
-- The whole list, restated: a migration that adds or replaces a function ends with it.
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
revoke all on all functions in schema authz    from public, anon;

grant execute on function
  authz.clipper_active_in_campaign(uuid), authz.clipper_file(uuid), authz.can_upload_asset(text), authz.can_upload_proof(text)
to authenticated, service_role;

grant execute on function
  public.session_context(),
  public.cmd_complete_signup(text, text, text, text),
  public.cmd_update_profile(text, text, text),
  public.cmd_invite_member(uuid, text, public.member_role[], jsonb),
  public.cmd_revoke_invite(uuid),
  public.cmd_accept_invite(text, text),
  public.cmd_update_member(uuid, public.member_role[], jsonb),
  public.cmd_remove_member(uuid),
  public.team_members(uuid),
  public.cmd_update_inquiry(uuid, text, text),
  public.cmd_submit_clipper_application(text, text, text, text, jsonb, text[], boolean, boolean),
  public.clipper_application_options(),
  -- campaign content
  public.upload_rules(),
  public.cmd_campaign_prepare_upload(uuid, text, bigint),
  public.cmd_campaign_add_asset(uuid, text, public.asset_kind, text),
  public.cmd_campaign_add_link(uuid, text, public.asset_kind, text),
  public.cmd_campaign_remove_asset(uuid),
  public.cmd_campaign_set_asset_visibility(uuid, boolean),
  public.cmd_file_open(uuid),
  public.campaign_content(uuid),
  -- campaign lifecycle
  public.cmd_campaign_create_draft(uuid, text, text, text, text, text, public.platform_t[], bigint),
  public.cmd_campaign_update_draft(uuid, text, text, text, text, text, public.platform_t[], bigint),
  public.cmd_campaign_submit(uuid),
  public.cmd_campaign_return(uuid, text),
  public.cmd_campaign_set_terms(uuid, jsonb),
  public.cmd_campaign_publish_terms(uuid, text, text, jsonb, text, jsonb),
  public.cmd_campaign_approve(uuid),
  public.cmd_campaign_activate(uuid),
  public.cmd_campaign_pause(uuid, text),
  public.cmd_campaign_resume(uuid),
  public.cmd_campaign_request_pause(uuid, text),
  public.cmd_campaign_dismiss_pause_request(uuid),
  public.cmd_campaign_complete(uuid),
  public.cmd_campaign_cancel(uuid, text),
  public.cmd_campaign_settle(uuid),
  public.cmd_campaign_join(uuid, int),
  public.cmd_campaign_leave(uuid),
  public.cmd_campaign_remove_participant(uuid, uuid, text),
  public.campaign_timeline(uuid),
  public.campaign_participants_list(uuid),
  -- clients, clippers, funding
  public.cmd_client_create(text, text, text, text, text),
  public.cmd_client_update(uuid, text, text, text, text, text),
  public.cmd_client_set_status(uuid, public.org_status, text),
  public.cmd_clipper_decide_application(uuid, text, text),
  public.cmd_clipper_suspend(uuid, text),
  public.cmd_clipper_reinstate(uuid),
  public.clipper_applications_list(public.application_status),
  public.campaign_funding(uuid),
  public.cmd_funding_record(uuid, bigint, public.funding_method, text, text),
  public.cmd_funding_confirm(uuid),
  -- clips and social accounts
  public.cmd_clip_submit(uuid, uuid, text),
  public.cmd_clip_resubmit(uuid, text),
  public.cmd_clip_start_review(uuid),
  public.cmd_clip_review(uuid, public.review_decision, text, text),
  public.cmd_clip_client_review(uuid, public.review_decision, text, text),
  public.cmd_rejection_reason_save(text, public.reason_kind, text, text, boolean, int),
  public.cmd_social_account_add(public.platform_t, text, text),
  public.cmd_social_account_request_check(uuid),
  public.cmd_social_account_verify(uuid, boolean, text),
  public.cmd_social_account_remove(uuid),
  public.my_social_accounts(),
  public.social_accounts_queue(),
  public.clip_review_queue(text, uuid, public.platform_t),
  public.clip_detail(uuid),
  public.clipper_clips(text, uuid),
  public.brand_clips(uuid, text, uuid),
  public.clip_counts(text, uuid, uuid),
  -- views, rewards, flags
  public.cmd_view_proof_prepare(uuid, text, bigint),
  public.cmd_view_reading_record(uuid, bigint, text, text),
  public.cmd_view_reading_approve(uuid, text),
  public.cmd_view_reading_reject(uuid, text),
  public.view_readings_queue(text, uuid),
  public.clips_due_reading(uuid),
  public.view_reading_counts(),
  public.reward_holds_list(text, uuid),
  public.reward_totals(uuid),
  public.cmd_fraud_flag_raise(uuid, text, public.flag_severity, text),
  public.cmd_fraud_flag_escalate(uuid, public.flag_severity, text),
  public.cmd_fraud_flag_resolve(uuid, text, text),
  public.cmd_clip_suspend(uuid, text),
  public.cmd_clip_reinstate(uuid, text),
  public.cmd_clip_reverse(uuid, text, text, text),
  public.fraud_flags_queue(text, uuid),
  public.clip_reward_detail(uuid),
  -- results and appeals
  public.clip_figures(text, uuid[]),
  public.clipper_overview(),
  public.clipper_rewards(text),
  public.clipper_clip_results(uuid),
  public.brand_performance(uuid, uuid),
  public.cmd_appeal_open(uuid, text),
  public.cmd_appeal_withdraw(uuid),
  public.cmd_appeal_decide(uuid, text, text),
  public.appeals_queue(text),
  -- administration
  public.cmd_setting_update(text, jsonb),
  public.settings_list(),
  public.audit_entries(text, uuid, uuid, timestamptz, timestamptz, bigint),
  public.cmd_clipper_ban(uuid, text),
  public.cmd_clipper_unban(uuid, text),
  public.clipper_file(uuid),
  public.operations_overview(),
  public.campaign_managers(),
  public.cmd_campaign_assign_manager(uuid, uuid)
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text),
  public.cmd_file_attest(text, text, text, bigint),
  public.cmd_file_release(text, text),
  public.upload_orphans(interval),
  public.cmd_run_due_campaigns(),
  public.cmd_run_due_clips(),
  public.cmd_run_due_rewards(),
  public.expired_proofs(),
  public.cmd_proof_removed(uuid)
to service_role;

