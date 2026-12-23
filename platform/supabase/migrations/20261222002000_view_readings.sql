-- Clip Mode · 0020 · Readings of a clip's views, and who approves them (BUSINESS-RULES §4).
--
-- A reviewer enters what they saw on the platform, with a proof; somebody else approves it.
-- Nothing counts before that. The approved views of a clip are its highest approved reading,
-- and what follows from them is reckoned by internal.reward_recompute (0021).
--
--   1. proofs: a private bucket of their own, and the one-time path a proof is sent to;
--   2. what a reading holds and who may read it;
--   3. the commands: prepare a proof, record, approve, reject;
--   4. the readers for the agency.
--
-- LOCK ORDER of everything that touches views, rewards or flags (0020 to 0022):
--   the clip → its campaign → the reading → flags (by id) → reward_accruals → reward_holds
--   (by id) → ledger balances (internal.ledger_post) → campaign_stats → clipper_stats.
-- A command that starts from a reading or a flag looks up its clip without a lock, locks the
-- clip, and reads the row again.

-- ── 1. Proofs ──────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public) values ('view-proofs', 'view-proofs', false)
on conflict (id) do update set public = false;

create function internal.proof_types() returns text[]
language sql immutable set search_path = '' as $$
  select array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']
$$;

create or replace function internal.upload_bucket_sync() returns void
language sql security definer set search_path = '' as $$
  update storage.buckets
     set allowed_mime_types = internal.upload_types(),
         file_size_limit = greatest(internal.upload_limit_mb('video'), internal.upload_limit_mb('image'),
                                    internal.upload_limit_mb('document')) * 1024 * 1024
   where id = 'campaign-assets';
  update storage.buckets
     set allowed_mime_types = internal.proof_types(),
         file_size_limit = greatest(internal.upload_limit_mb('video'), internal.upload_limit_mb('image')) * 1024 * 1024
   where id = 'view-proofs'
$$;
select internal.upload_bucket_sync();

-- A path somebody was given to send one proof to. Used up when the reading is recorded.
create table internal.proof_tickets (
  path       text primary key,
  clip_id    uuid not null references public.clips (id) on delete restrict,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  mime       text not null,
  size_bytes bigint not null check (size_bytes > 0),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index proof_tickets_clip on internal.proof_tickets (clip_id);

-- Storage asks this of every upload to the bucket. It never raises: a wrong name is a no.
create function authz.can_upload_proof(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return authz.has_agency_role('reviewer')
     and exists (select 1 from internal.proof_tickets t join public.clips k on k.id = t.clip_id
                  where t.path = p_name and t.user_id = authz.uid() and t.expires_at > now()
                    and k.id = split_part(p_name, '/', 1)::uuid and k.status not in ('rejected', 'reversed'));
end $$;

-- Sending only. Nobody signed in reads, replaces or deletes a proof in storage: a download
-- goes through cmd_file_open, which writes down who opened it.
create policy view_proofs_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'view-proofs' and authz.can_upload_proof(name));

create or replace function public.cmd_file_release(p_bucket text, p_path text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.files f where f.bucket = p_bucket and f.path = p_path) then
    return false;
  end if;
  delete from internal.upload_checks u where u.bucket = p_bucket and u.path = p_path;
  if p_bucket = 'campaign-assets' then
    delete from internal.upload_tickets t where t.path = p_path;
  elsif p_bucket = 'view-proofs' then
    delete from internal.proof_tickets t where t.path = p_path;
  end if;
  return true;
end $$;

create or replace function public.upload_orphans(p_older_than interval default interval '1 day')
returns table (bucket text, path text)
language sql stable security definer set search_path = '' as $$
  select o.bucket_id, o.name
    from storage.objects o
   where o.bucket_id in ('campaign-assets', 'view-proofs')
     and o.created_at < now() - greatest(coalesce(p_older_than, interval '1 day'), interval '1 hour')
     and not exists (select 1 from public.files f where f.bucket = o.bucket_id and f.path = o.name)
   order by o.created_at, o.name
   limit 200
$$;

-- An editable starting value, like the others in this setting (D6).
update public.settings
   set value = value || '{"proof_upload":{"max":120,"window_minutes":60}}'::jsonb
 where key = 'rate_limits';

-- ── 2. Readings ────────────────────────────────────────────────────────────

-- Whether an approved reading was taken inside the earning window (BR-4.5). Null until decided.
alter table public.view_snapshots add column counted boolean;
create unique index view_snapshots_evidence_once on public.view_snapshots (evidence_file_id) where evidence_file_id is not null;
create index view_snapshots_waiting on public.view_snapshots (created_at) where status = 'recorded';

-- The clipper and the client read approved readings only, and of those never who entered or
-- approved them, the proof, or the note.
drop policy view_snapshots_read on public.view_snapshots;
create policy view_snapshots_read on public.view_snapshots for select to authenticated using (
  (select authz.is_agency()) or (status = 'approved' and authz.clip_visible(clip_id))
);
revoke select on public.view_snapshots from authenticated;
grant select (id, clip_id, views, source, captured_at, status, counted, approved_at, created_at)
  on public.view_snapshots to authenticated;

-- BR-1.2: on unless it was turned off on purpose.
create function internal.dual_control_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(internal.setting_json('require_dual_control') <> 'false'::jsonb, true)
$$;

-- The commercial terms a clip was submitted under (BR-5), or null when its version has none.
create function internal.reward_terms(p_campaign uuid, p_version int) returns jsonb
language sql stable security definer set search_path = '' as $$
  select t.terms from public.campaign_terms_versions t
   where t.campaign_id = p_campaign and t.version = p_version and t.terms ->> 'pricing_model' is not null
$$;

-- Until when readings of this clip count (BR-4.5).
create function internal.clip_window_end(p_clip uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select k.submitted_at + make_interval(days => coalesce(
           (internal.reward_terms(k.campaign_id, k.terms_version) ->> 'earning_window_days')::int,
           c.earning_window_days, internal.setting_int('earning_window_days', 30)))
    from public.clips k join public.campaigns c on c.id = k.campaign_id
   where k.id = p_clip
$$;

-- What approved views do to the reward (0021), and what a reading may give away (0022).
create function internal.reward_recompute(p_clip uuid, p_snapshot uuid default null) returns jsonb
language sql security definer set search_path = '' as $$ select '{}'::jsonb $$;
create function internal.reading_signals(p_clip uuid, p_snapshot uuid, p_previous bigint, p_views bigint) returns void
language sql security definer set search_path = '' as $$ select null::void $$;

-- ── 3. Commands ────────────────────────────────────────────────────────────

create function public.cmd_view_proof_prepare(p_clip uuid, p_mime text, p_size bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_status public.clip_status;
  v_path text := p_clip::text || '/' || gen_random_uuid()::text;
  v_expires timestamptz := now() + interval '15 minutes';
begin
  perform internal.require_agency_role('reviewer');
  select k.status into v_status from public.clips k where k.id = p_clip;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_mime is null or not p_mime = any (internal.proof_types()) then
    perform internal.fail('FILE_TYPE_NOT_ALLOWED');
  end if;
  if p_size is null or p_size < 1 or p_size > internal.upload_limit_bytes(p_mime) then
    perform internal.fail('FILE_TOO_LARGE');
  end if;
  delete from internal.proof_tickets t
   where t.clip_id = p_clip and t.user_id = authz.uid() and t.expires_at <= now() - interval '1 day'
     and not exists (select 1 from storage.objects o where o.bucket_id = 'view-proofs' and o.name = t.path);
  insert into internal.proof_tickets (path, clip_id, user_id, mime, size_bytes, expires_at)
  values (v_path, p_clip, authz.uid(), p_mime, p_size, v_expires);
  return jsonb_build_object('bucket', 'view-proofs', 'path', v_path,
                            'max_bytes', internal.upload_limit_bytes(p_mime), 'expires_at', v_expires);
end $$;

-- BR-4.1, 4.2: a new row with its source, time, recorder and proof. It counts for nothing yet.
create function public.cmd_view_reading_record(p_clip uuid, p_views bigint, p_captured_at text, p_path text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_at timestamptz;
  v_check internal.upload_checks;
  v_file uuid;
  v_id uuid;
begin
  perform internal.require_agency_role('reviewer');
  select * into v_clip from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  -- A trillion views is not a business limit: it only keeps a slip of the keyboard out.
  if p_views is null or p_views < 0 or p_views > 1000000000000 then
    perform internal.fail('VALIDATION_FAILED', 'views');
  end if;
  begin
    if p_captured_at !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$' then
      v_at := null;
    else
      v_at := p_captured_at::timestamptz;
    end if;
  exception when others then
    v_at := null;
  end;
  if v_at is null or v_at > now() or v_at < v_clip.submitted_at then
    perform internal.fail('VALIDATION_FAILED', 'captured_at');
  end if;
  if v_clip.status in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE');
  end if;

  if p_path is null or split_part(p_path, '/', 1) <> p_clip::text
     or not exists (select 1 from storage.objects o
                     where o.bucket_id = 'view-proofs' and o.name = p_path and o.owner_id = authz.uid()::text) then
    perform internal.fail('UPLOAD_NOT_FOUND');
  end if;
  delete from internal.proof_tickets t where t.path = p_path and t.user_id = authz.uid() and t.clip_id = p_clip;
  if not found then
    perform internal.fail('UPLOAD_NOT_FOUND');   -- used once already, given back, or somebody else's
  end if;
  delete from internal.upload_checks u where u.bucket = 'view-proofs' and u.path = p_path returning * into v_check;
  if not found then
    perform internal.fail('UPLOAD_NOT_FOUND');   -- nobody has looked inside this file
  end if;
  if not v_check.mime = any (internal.proof_types()) then
    perform internal.fail('FILE_TYPE_NOT_ALLOWED');
  end if;

  -- No owner and no client on the row: only the agency's staff open a proof, as they are then.
  insert into public.files (bucket, path, owner_user_id, org_id, campaign_id, mime, size_bytes, purpose)
  values ('view-proofs', p_path, null, null, v_clip.campaign_id, v_check.mime, v_check.size_bytes, 'view_proof')
  returning id into v_file;
  insert into public.view_snapshots (clip_id, views, source, captured_at, recorded_by, evidence_file_id, created_at)
  values (p_clip, p_views, 'manual', v_at, authz.uid(), v_file, clock_timestamp())
  returning id into v_id;
  perform internal.audit_write('reading.recorded', 'view_snapshots', v_id, null,
    jsonb_build_object('clip_id', p_clip, 'views', p_views, 'captured_at', v_at));
  return jsonb_build_object('snapshot_id', v_id, 'file_id', v_file);
end $$;

-- BR-4.3 to 4.5, BR-1.2. A repeat answers the same and changes nothing.
create function public.cmd_view_reading_approve(p_snapshot uuid, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clip public.clips;
  v_settled timestamptz;
  v_row public.view_snapshots;
  v_note text;
  v_counted boolean;
  v_same boolean;
begin
  perform internal.require_agency_role('reviewer');
  select k.* into v_clip from public.clips k
   where k.id = (select s.clip_id from public.view_snapshots s where s.id = p_snapshot) for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  select c.settled_at into v_settled from public.campaigns c where c.id = v_clip.campaign_id for no key update;
  select * into v_row from public.view_snapshots s where s.id = p_snapshot for update;
  if v_row.status = 'approved' then
    return jsonb_build_object('snapshot_id', v_row.id, 'clip_id', v_row.clip_id, 'status', v_row.status,
                              'counted', v_row.counted, 'approved_views', v_clip.approved_views);
  elsif v_row.status = 'rejected' then
    perform internal.fail('INVALID_STATE');
  end if;
  v_note := internal.clean_text(p_note, 1000);
  v_same := v_row.recorded_by is not distinct from authz.uid();
  if v_same and internal.dual_control_on() then
    perform internal.fail('DUAL_CONTROL_REQUIRED');
  end if;
  if v_clip.status = 'suspended' then
    perform internal.fail('CLIP_SUSPENDED');     -- BR-3.9: counting stands still, the reading waits
  elsif v_clip.status in ('rejected', 'reversed') then
    perform internal.fail('INVALID_STATE', 'clip');
  end if;
  v_counted := v_settled is null and v_row.captured_at <= internal.clip_window_end(v_clip.id);
  if v_counted and internal.reward_terms(v_clip.campaign_id, v_clip.terms_version) is null then
    perform internal.fail('TERMS_INCOMPLETE');
  end if;

  update public.view_snapshots
     set status = 'approved', approved_by = authz.uid(), approved_at = clock_timestamp(), note = v_note, counted = v_counted
   where id = p_snapshot;
  perform internal.reading_signals(v_clip.id, p_snapshot, v_clip.approved_views, v_row.views);
  if v_counted and v_row.views > v_clip.approved_views then
    update public.clips set approved_views = v_row.views, last_snapshot_at = v_row.captured_at where id = v_clip.id;
    perform internal.reward_recompute(v_clip.id, p_snapshot);
  end if;
  perform internal.audit_write('reading.approved', 'view_snapshots', p_snapshot,
    jsonb_build_object('approved_views', v_clip.approved_views),
    jsonb_build_object('clip_id', v_clip.id, 'views', v_row.views, 'counted', v_counted, 'same_person', v_same));
  return jsonb_build_object('snapshot_id', p_snapshot, 'clip_id', v_clip.id, 'status', 'approved', 'counted', v_counted,
    'approved_views', case when v_counted then greatest(v_clip.approved_views, v_row.views) else v_clip.approved_views end);
end $$;

-- A reading is never edited: a slip is rejected, by whoever made it too, and entered again.
create function public.cmd_view_reading_reject(p_snapshot uuid, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clip uuid;
  v_row public.view_snapshots;
  v_note text;
begin
  perform internal.require_agency_role('reviewer');
  select k.id into v_clip from public.clips k
   where k.id = (select s.clip_id from public.view_snapshots s where s.id = p_snapshot) for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  select * into v_row from public.view_snapshots s where s.id = p_snapshot for update;
  if v_row.status = 'approved' then
    perform internal.fail('INVALID_STATE');
  end if;
  if v_row.status = 'recorded' then
    v_note := internal.clean_text(p_note, 1000);
    if v_note is null or length(v_note) < 3 then
      perform internal.fail('REASON_REQUIRED');
    end if;
    update public.view_snapshots
       set status = 'rejected', approved_by = authz.uid(), approved_at = clock_timestamp(), note = v_note, counted = false
     where id = p_snapshot;
    perform internal.audit_write('reading.rejected', 'view_snapshots', p_snapshot, null,
      jsonb_build_object('clip_id', v_clip, 'views', v_row.views, 'note', v_note));
  end if;
  return jsonb_build_object('snapshot_id', p_snapshot, 'clip_id', v_clip, 'status', 'rejected');
end $$;

-- ── 4. Readers, for reviewers and campaign managers ────────────────────────

create function public.view_readings_queue(p_show text default 'waiting', p_campaign uuid default null)
returns table (
  snapshot_id uuid, clip_id uuid, status public.snapshot_status, counted boolean, views bigint,
  source public.snapshot_source, captured_at timestamptz, recorded_at timestamptz, recorded_by_name text, recorded_by_me boolean,
  proof_file_id uuid, proof_mime text, proof_size bigint, decided_at timestamptz, decided_by_name text, note text,
  platform public.platform_t, url text, handle text, clipper_name text, clip_status public.clip_status,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text,
  approved_views bigint, window_ends_at timestamptz, in_window boolean, can_decide boolean
)
language sql stable security definer set search_path = '' as $$
  select s.id, k.id, s.status, s.counted, s.views, s.source, s.captured_at, s.created_at, w.full_name,
         coalesce(s.recorded_by = authz.uid(), false), f.id, f.mime, f.size_bytes, s.approved_at, d.full_name, s.note,
         k.platform, k.url, a.handle, p.display_name, k.status, c.id, c.code, c.title_ar, c.title_en,
         k.approved_views, internal.clip_window_end(k.id), s.captured_at <= internal.clip_window_end(k.id),
         s.status = 'recorded' and authz.has_agency_role('reviewer')
           and (s.recorded_by is distinct from authz.uid() or not internal.dual_control_on())
    from public.view_snapshots s
    join public.clips k on k.id = s.clip_id
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = k.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join public.files f on f.id = s.evidence_file_id
    left join public.profiles w on w.id = s.recorded_by
    left join public.profiles d on d.id = s.approved_by
   where authz.has_agency_role('reviewer', 'campaign_manager')
     and case p_show when 'waiting' then s.status = 'recorded' when 'approved' then s.status = 'approved'
                     when 'rejected' then s.status = 'rejected' when 'all' then true else false end
     and (p_campaign is null or k.campaign_id = p_campaign)
   order by case when p_show = 'waiting' then s.created_at end, s.approved_at desc nulls first, s.id
$$;

-- Clips whose views still count, the one read longest ago first.
create function public.clips_due_reading(p_campaign uuid default null)
returns table (
  clip_id uuid, status public.clip_status, platform public.platform_t, url text, handle text, clipper_name text,
  campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text, submitted_at timestamptz,
  window_ends_at timestamptz, approved_views bigint, approved_reading_at timestamptz, last_recorded_at timestamptz, waiting_readings int
)
language sql stable security definer set search_path = '' as $$
  select k.id, k.status, k.platform, k.url, a.handle, p.display_name, c.id, c.code, c.title_ar, c.title_en, k.submitted_at,
         internal.clip_window_end(k.id), k.approved_views, k.last_snapshot_at, r.last_at, coalesce(r.waiting, 0)
    from public.clips k
    join public.campaigns c on c.id = k.campaign_id
    join public.clipper_profiles p on p.user_id = k.clipper_id
    join public.social_accounts a on a.id = k.social_account_id
    left join lateral (
      select max(s.created_at) as last_at, count(*) filter (where s.status = 'recorded')::int as waiting
        from public.view_snapshots s where s.clip_id = k.id) r on true
   where authz.has_agency_role('reviewer', 'campaign_manager')
     and k.status not in ('rejected', 'reversed') and c.settled_at is null
     and internal.clip_window_end(k.id) > now()
     and (p_campaign is null or k.campaign_id = p_campaign)
   order by r.last_at nulls first, k.submitted_at, k.id
$$;

create function public.view_reading_counts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select case when authz.has_agency_role('reviewer', 'campaign_manager') then jsonb_build_object(
    'waiting', (select count(*) from public.view_snapshots s where s.status = 'recorded'),
    'due', (select count(*) from public.clips_due_reading())) end
$$;

-- Who may call what: the whole list ends 0022, the last migration of this module.
