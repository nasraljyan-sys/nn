-- Clip Mode · 0014 · Campaign content: private file storage, uploads and links.
--
-- A campaign's content is either a file kept in a private bucket or a link to where the
-- long video already lives. Files follow SECURITY-PLAN §3.5:
--   * the bucket is private; a file is reached only through a signed link that expires;
--   * the stored name is random — nothing a person typed is part of the path;
--   * a file is registered only after the application server has read its first bytes and
--     confirmed what it is (`cmd_file_attest`, callable by the server alone), so calling
--     the database directly cannot register a file whose content was never looked at;
--   * size limits per kind of file are settings.
-- There is no virus scan yet: `files.scan_status` stays 'pending' (a known gap, listed in
-- SECURITY-PLAN). Files are downloaded, never displayed from the application's own address.

insert into public.settings (key, value) values
  ('upload_limits_mb', '{"video": 1024, "image": 20, "document": 20}');

insert into storage.buckets (id, name, public, allowed_mime_types)
values ('campaign-assets', 'campaign-assets', false,
        array['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

-- ── Tables ─────────────────────────────────────────────────────────────────
-- A content item is a stored file or a link, never both.
alter table public.campaign_assets
  alter column file_id drop not null,
  add column url text,
  add column added_by uuid references public.profiles (id),
  add constraint campaign_assets_one_source check ((file_id is null) <> (url is null)),
  add constraint campaign_assets_file_once unique (file_id);

-- What the server found when it looked inside an uploaded file. A row here is the proof
-- that `cmd_campaign_add_asset` asks for; it is used once and removed.
create table internal.upload_checks (
  bucket     text not null,
  path       text not null,
  mime       text not null,
  size_bytes bigint not null check (size_bytes > 0),
  checked_at timestamptz not null default now(),
  primary key (bucket, path)
);

-- A client asks for a running campaign to be paused; the campaign manager decides (BR-2.11).
alter table public.campaigns
  add column pause_requested_at timestamptz,
  add column pause_requested_by uuid references public.profiles (id),
  add column pause_request_note text;

-- ── Helpers ────────────────────────────────────────────────────────────────
create function internal.setting_json(p_key text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select s.value from public.settings s where s.key = p_key
$$;

-- 'video' | 'image' | 'document' for an accepted type, null for anything else.
create function internal.upload_class(p_mime text) returns text
language sql immutable set search_path = '' as $$
  select case
    when p_mime in ('video/mp4', 'video/quicktime') then 'video'
    when p_mime in ('image/jpeg', 'image/png', 'image/webp') then 'image'
    when p_mime = 'application/pdf' then 'document'
  end
$$;

create function internal.upload_limit_bytes(p_mime text) returns bigint
language sql stable security definer set search_path = '' as $$
  select (coalesce((internal.setting_json('upload_limits_mb') ->> internal.upload_class(p_mime))::bigint, 20)) * 1024 * 1024
$$;

-- On whose side does the caller act on this campaign?
--   'agency' : the owner or a campaign manager (also when working on the client's behalf, D3)
--   'brand'  : the client's owner, or a member allowed to request campaigns
-- Anyone else is refused: FORBIDDEN when they can see the campaign, NOT_FOUND when they cannot.
create function internal.campaign_actor(p_campaign uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid;
begin
  if authz.uid() is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select c.org_id into v_org from public.campaigns c where c.id = p_campaign;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if authz.has_agency_role('campaign_manager') then
    return 'agency';
  end if;
  if v_org = any (authz.brand_orgs_with('request_campaign')) then
    return 'brand';
  end if;
  if authz.is_agency() or v_org = any (authz.brand_orgs()) then
    perform internal.fail('FORBIDDEN');
  end if;
  perform internal.fail('NOT_FOUND');
  return null;
end $$;

-- Content can be added until the campaign is over.
create function internal.campaign_takes_content(p_status public.campaign_status) returns boolean
language sql immutable set search_path = '' as $$
  select p_status in ('draft', 'in_review', 'approved', 'active', 'paused')
$$;

-- One notification inside the system. Emails and templates arrive with Module 10.
create function internal.notify(p_user uuid, p_kind text, p_title_ar text, p_title_en text, p_link text default null)
returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title_ar, title_en, link)
  select p_user, p_kind, p_title_ar, p_title_en, p_link
   where p_user is not null
$$;

-- The same notification to every active person holding one of these agency roles (and the owner).
create function internal.notify_agency(p_roles public.member_role[], p_kind text, p_title_ar text, p_title_en text, p_link text default null)
returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title_ar, title_en, link)
  select m.user_id, p_kind, p_title_ar, p_title_en, p_link
    from public.memberships m
    join public.organizations o on o.id = m.org_id and o.type = 'agency'
    join public.profiles p on p.id = m.user_id and p.status = 'active'
   where m.roles && (p_roles || 'agency_owner'::public.member_role)
     and m.user_id is distinct from auth.uid()
$$;

-- … and to the client's owner and the members who may request campaigns.
create function internal.notify_brand(p_org uuid, p_kind text, p_title_ar text, p_title_en text, p_link text default null)
returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, title_ar, title_en, link)
  select m.user_id, p_kind, p_title_ar, p_title_en, p_link
    from public.memberships m
    join public.profiles p on p.id = m.user_id and p.status = 'active'
   where m.org_id = p_org
     and ('brand_owner' = any (m.roles) or (m.permissions ->> 'request_campaign') = 'true')
     and m.user_id is distinct from auth.uid()
$$;

-- ── Who may read content ───────────────────────────────────────────────────
-- A clipper works with a campaign's content while they are in it, approved, and it is running.
create function authz.clipper_active_in_campaign(p_campaign uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.campaign_participants p
      join public.campaigns c on c.id = p.campaign_id
      join public.clipper_profiles k on k.user_id = p.clipper_id
     where p.campaign_id = p_campaign and p.clipper_id = authz.uid()
       and p.status = 'joined' and k.status = 'approved' and c.status in ('active', 'paused'))
$$;

create function authz.clipper_file(p_file uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.campaign_assets a
     where a.file_id = p_file and a.visible_to_clippers and authz.clipper_active_in_campaign(a.campaign_id))
$$;

-- May the caller upload to this path? Used by the storage policy, so it answers and never raises.
-- A path is "<campaign id>/<random id>".
create function authz.can_upload_asset(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid;
  v_status public.campaign_status;
begin
  if p_name is null or p_name !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  select c.org_id, c.status into v_org, v_status
    from public.campaigns c where c.id = split_part(p_name, '/', 1)::uuid;
  if not found or not internal.campaign_takes_content(v_status) then
    return false;
  end if;
  return authz.has_agency_role('campaign_manager') or v_org = any (authz.brand_orgs_with('request_campaign'));
end $$;

drop policy files_read on public.files;
create policy files_read on public.files for select to authenticated using (
  owner_user_id = (select authz.uid())
  or (select authz.is_agency())
  or org_id = any ((select authz.brand_orgs())::uuid[])
  or authz.clipper_file(id)
);

drop policy campaign_assets_read on public.campaign_assets;
create policy campaign_assets_read on public.campaign_assets for select to authenticated using (
  (select authz.is_agency())
  or authz.brand_campaign(campaign_id)
  or (visible_to_clippers and authz.clipper_active_in_campaign(campaign_id))
);

-- The bucket itself. Uploading needs the right to add content to that campaign; reading
-- follows the `files` table, so a signed link can be made only by someone who may see the file.
create policy campaign_assets_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'campaign-assets' and authz.can_upload_asset(name));
create policy campaign_assets_download on storage.objects for select to authenticated
  using (bucket_id = 'campaign-assets'
         and exists (select 1 from public.files f where f.bucket = 'campaign-assets' and f.path = name));

-- ── Commands ───────────────────────────────────────────────────────────────
-- Step 1 of an upload: may this person add this kind of file to this campaign? Returns the
-- random path to upload to. The application then asks storage for a signed upload link.
create function public.cmd_campaign_prepare_upload(p_campaign uuid, p_mime text, p_size bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_side text := internal.campaign_actor(p_campaign);
  v_status public.campaign_status;
begin
  select c.status into v_status from public.campaigns c where c.id = p_campaign;
  if not internal.campaign_takes_content(v_status) then
    perform internal.fail('INVALID_STATE');
  end if;
  if internal.upload_class(p_mime) is null then
    perform internal.fail('FILE_TYPE_NOT_ALLOWED');
  end if;
  if p_size is null or p_size < 1 or p_size > internal.upload_limit_bytes(p_mime) then
    perform internal.fail('FILE_TOO_LARGE');
  end if;
  if (select count(*) from public.campaign_assets a where a.campaign_id = p_campaign) >= 50 then
    perform internal.fail('TOO_MANY_FILES');
  end if;
  return jsonb_build_object(
    'bucket', 'campaign-assets',
    'path', p_campaign::text || '/' || gen_random_uuid()::text,
    'max_bytes', internal.upload_limit_bytes(p_mime));
end $$;

-- Step 2, the application server only: "I read the start of this file; it is a <mime> of
-- <size> bytes". Refused for a type or size that is not accepted, or a file that is not there.
create function public.cmd_file_attest(p_bucket text, p_path text, p_mime text, p_size bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if internal.upload_class(p_mime) is null then
    perform internal.fail('FILE_TYPE_NOT_ALLOWED');
  end if;
  if p_size is null or p_size < 1 or p_size > internal.upload_limit_bytes(p_mime) then
    perform internal.fail('FILE_TOO_LARGE');
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = p_bucket and o.name = p_path) then
    perform internal.fail('UPLOAD_NOT_FOUND');
  end if;
  insert into internal.upload_checks (bucket, path, mime, size_bytes)
  values (p_bucket, p_path, p_mime, p_size)
  on conflict (bucket, path) do update set mime = excluded.mime, size_bytes = excluded.size_bytes, checked_at = now();
end $$;

-- Content present when the agency reviews the campaign is covered by its approval, so raw
-- content starts visible to clippers. What a client adds after approval starts hidden,
-- until the agency shows it.
create function internal.asset_starts_visible(p_kind public.asset_kind, p_side text, p_status public.campaign_status)
returns boolean
language sql immutable set search_path = '' as $$
  select p_kind = 'raw' and (p_side = 'agency' or p_status in ('draft', 'in_review'))
$$;

-- Step 3: the person who uploaded the file attaches it to the campaign.
create function public.cmd_campaign_add_asset(p_campaign uuid, p_path text, p_kind public.asset_kind, p_title text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_side text := internal.campaign_actor(p_campaign);
  v_campaign public.campaigns;
  v_check internal.upload_checks;
  v_file uuid;
  v_asset uuid;
begin
  select * into v_campaign from public.campaigns c where c.id = p_campaign for update;
  if not internal.campaign_takes_content(v_campaign.status) then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_kind is null or p_path is null or split_part(p_path, '/', 1) <> p_campaign::text
     or not exists (select 1 from storage.objects o
                     where o.bucket_id = 'campaign-assets' and o.name = p_path and o.owner_id = auth.uid()::text) then
    perform internal.fail('UPLOAD_NOT_FOUND');
  end if;
  delete from internal.upload_checks u where u.bucket = 'campaign-assets' and u.path = p_path returning * into v_check;
  if not found then
    perform internal.fail('UPLOAD_NOT_FOUND');   -- nobody has looked inside this file
  end if;
  if (select count(*) from public.campaign_assets a where a.campaign_id = p_campaign) >= 50 then
    perform internal.fail('TOO_MANY_FILES');
  end if;

  insert into public.files (bucket, path, owner_user_id, org_id, campaign_id, mime, size_bytes, purpose)
  values ('campaign-assets', p_path, authz.uid(), v_campaign.org_id, p_campaign, v_check.mime, v_check.size_bytes, 'campaign_asset')
  returning id into v_file;
  insert into public.campaign_assets (campaign_id, file_id, kind, title, visible_to_clippers, added_by, created_at)
  values (p_campaign, v_file, p_kind, internal.clean_text(p_title, 160),
          internal.asset_starts_visible(p_kind, v_side, v_campaign.status), authz.uid(), clock_timestamp())
  returning id into v_asset;
  perform internal.audit_write('campaign.asset_added', 'campaign_assets', v_asset, null,
    jsonb_build_object('campaign_id', p_campaign, 'kind', p_kind, 'mime', v_check.mime, 'size_bytes', v_check.size_bytes, 'side', v_side));
  return v_asset;
end $$;

-- A link to content that lives elsewhere (a published episode, a shared folder).
create function public.cmd_campaign_add_link(p_campaign uuid, p_url text, p_kind public.asset_kind, p_title text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_side text := internal.campaign_actor(p_campaign);
  v_status public.campaign_status;
  v_url text := btrim(coalesce(p_url, ''));
  v_asset uuid;
begin
  select c.status into v_status from public.campaigns c where c.id = p_campaign for update;
  if not internal.campaign_takes_content(v_status) then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_kind is null or not internal.is_http_url(v_url) then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  if (select count(*) from public.campaign_assets a where a.campaign_id = p_campaign) >= 50 then
    perform internal.fail('TOO_MANY_FILES');
  end if;
  insert into public.campaign_assets (campaign_id, url, kind, title, visible_to_clippers, added_by, created_at)
  values (p_campaign, v_url, p_kind, internal.clean_text(p_title, 160),
          internal.asset_starts_visible(p_kind, v_side, v_status), authz.uid(), clock_timestamp())
  returning id into v_asset;
  perform internal.audit_write('campaign.asset_added', 'campaign_assets', v_asset, null,
    jsonb_build_object('campaign_id', p_campaign, 'kind', p_kind, 'link', true, 'side', v_side));
  return v_asset;
end $$;

-- Removes a content item. The client may do so while the campaign is still their draft;
-- the agency until the campaign is over. Returns where the file was, so the application
-- can delete it from storage (see cmd_file_release).
create function public.cmd_campaign_remove_asset(p_asset uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_asset public.campaign_assets;
  v_side text;
  v_status public.campaign_status;
  v_file public.files;
begin
  select * into v_asset from public.campaign_assets a where a.id = p_asset;
  if not found then
    if authz.uid() is null then
      perform internal.fail('UNAUTHENTICATED');
    end if;
    perform internal.fail('NOT_FOUND');
  end if;
  v_side := internal.campaign_actor(v_asset.campaign_id);
  select c.status into v_status from public.campaigns c where c.id = v_asset.campaign_id for update;
  if not internal.campaign_takes_content(v_status) or (v_side = 'brand' and v_status <> 'draft') then
    perform internal.fail('INVALID_STATE');
  end if;
  delete from public.campaign_assets a where a.id = p_asset;
  if v_asset.file_id is not null then
    delete from public.files f where f.id = v_asset.file_id returning * into v_file;
  end if;
  perform internal.audit_write('campaign.asset_removed', 'campaign_assets', p_asset,
    jsonb_build_object('campaign_id', v_asset.campaign_id, 'kind', v_asset.kind, 'title', v_asset.title), null);
  return case when v_file.id is null then null
              else jsonb_build_object('bucket', v_file.bucket, 'path', v_file.path) end;
end $$;

-- The agency decides what clippers see.
create function public.cmd_campaign_set_asset_visibility(p_asset uuid, p_visible boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_campaign uuid;
begin
  select a.campaign_id into v_campaign from public.campaign_assets a where a.id = p_asset;
  if not found then
    if authz.uid() is null then
      perform internal.fail('UNAUTHENTICATED');
    end if;
    perform internal.fail('NOT_FOUND');
  end if;
  if internal.campaign_actor(v_campaign) <> 'agency' then
    perform internal.fail('FORBIDDEN');
  end if;
  if p_visible is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  update public.campaign_assets set visible_to_clippers = p_visible where id = p_asset;
  perform internal.audit_write('campaign.asset_visibility', 'campaign_assets', p_asset, null,
    jsonb_build_object('campaign_id', v_campaign, 'visible_to_clippers', p_visible));
end $$;

-- The application server asks before deleting an object from storage: true when no record
-- points at it any more (an upload that failed its check, or a removed item).
create function public.cmd_file_release(p_bucket text, p_path text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.files f where f.bucket = p_bucket and f.path = p_path) then
    return false;
  end if;
  delete from internal.upload_checks u where u.bucket = p_bucket and u.path = p_path;
  return true;
end $$;

-- A campaign's content with who added it, for the agency and the client (the client sees
-- what was done on their behalf, and by whom).
create function public.campaign_content(p_campaign uuid)
returns table (
  id uuid, kind public.asset_kind, title text, url text, file_id uuid, mime text, size_bytes bigint,
  visible_to_clippers boolean, created_at timestamptz, added_by_name text, added_by_side text
)
language sql stable security definer set search_path = '' as $$
  select a.id, a.kind, a.title, a.url, a.file_id, f.mime, f.size_bytes, a.visible_to_clippers, a.created_at,
         p.full_name,
         case when a.added_by is null then null
              when exists (select 1 from public.memberships m
                            where m.user_id = a.added_by and m.org_id = authz.agency_org()) then 'agency'
              else 'brand' end
    from public.campaign_assets a
    left join public.files f on f.id = a.file_id
    left join public.profiles p on p.id = a.added_by
   where a.campaign_id = p_campaign
     and (authz.is_agency() or authz.brand_campaign(p_campaign))
   order by a.created_at, a.id
$$;
