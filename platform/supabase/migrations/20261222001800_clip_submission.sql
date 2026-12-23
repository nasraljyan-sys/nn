-- Clip Mode · 0018 · Clips: links, submission, social accounts (first half of the clip module).
--
-- BUSINESS-RULES §3. A clipper links a social account, the agency checks by eye that it is
-- theirs, and the clipper then submits the address of a clip published from that account.
--
--   1. columns, indexes, a reason code and settings that the specifications did not foresee;
--   2. what a clipper and a client may read directly of the new columns;
--   3. the address of a clip: one function turns it into (platform, clip id) or refuses it;
--   4. handles of social accounts, and the state of an account;
--   5. the states of a clip, enforced on the table itself, and the one place that changes them;
--   6. the commands: submit a clip; add, ask to check, check and remove an account;
--   7. the two readers of social accounts.
--
-- The review of a clip (decisions, resubmission, expiry, the readers of clips) is the next
-- migration. A submitted address is text and nothing else: nothing here or in the application
-- ever opens it (SECURITY-PLAN §3.4).

-- ── 1. Columns, indexes, reference data ────────────────────────────────────
alter table public.clips
  add column resubmitted_at     timestamptz,
  add column resubmission_count int not null default 0 check (resubmission_count >= 0),
  add column resubmit_note      text,
  add column review_started_by  uuid references public.profiles (id),
  add column review_started_at  timestamptz,
  -- Did the submitted address carry the handle of the account? A hint for the reviewer,
  -- never a proof: the platforms find a clip by its id, whatever handle the address shows.
  add column link_named_account boolean not null default false;

-- The review queue across campaigns, oldest first; and the clips whose time to fix runs out.
create index clips_status_submitted on public.clips (status, submitted_at);
create index clips_fix_due on public.clips (fix_deadline) where status = 'needs_changes';

alter table public.social_accounts
  add column check_requested_at timestamptz,   -- the clipper said the code is in place
  add column checked_at         timestamptz,   -- the agency looked
  add column check_note         text;          -- why the check did not pass
create index social_accounts_waiting on public.social_accounts (check_requested_at)
  where verification = 'unverified' and check_requested_at is not null;

-- BR-3.3: publishing from another account is a reason for rejection, and had no code.
insert into public.rejection_reasons (code, kind, label_ar, label_en, sort) values
  ('R7', 'reject', 'منشور من غير الحساب الموثَّق', 'Not published from the verified account', 95);

-- Starting proposals, editable like every other setting (D6).
insert into public.settings (key, value) values
  ('social_account_claim_hours', '72'),   -- an unverified claim on a handle lapses after this
  ('social_accounts_max',        '10');   -- accounts one clipper may link
update public.settings
   set value = value || '{"social_account_add":{"max":10,"window_minutes":1440},"clip_submit_attempt":{"max":120,"window_minutes":60}}'::jsonb
 where key = 'rate_limits';

-- ── 2. What is read directly ───────────────────────────────────────────────
-- A clipper reads their own clips and a client's members read their campaigns' clips, row by
-- row (policy `clips_read`). Two of the new columns are not theirs to read: who at the agency
-- opened the clip, and the note the clipper wrote to the reviewer. A policy filters rows, not
-- columns, so the table's grant becomes a list of columns; the readers of the next migration
-- hand those two out to the people they are for.
revoke select on public.clips from authenticated;
grant select (id, campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version,
              status, submitted_at, published_at, decided_at, fix_deadline, approved_views, last_snapshot_at,
              is_demo, created_at, updated_at, resubmitted_at, resubmission_count, review_started_at,
              link_named_account)
  on public.clips to authenticated;

-- The same for a social account: its clipper reads the row, and must not learn from it who
-- at the agency checked the account. The three new columns are given by my_social_accounts()
-- and social_accounts_queue() only (the note, for one, only while it is the current answer).
revoke select (verified_by) on public.social_accounts from authenticated;

-- ── 3. The address of a clip ───────────────────────────────────────────────
-- BR-3.2: an address becomes (platform, clip id), and that pair is the system-wide key that
-- refuses a second submission. So the id is read here, in the database, from the text the
-- clipper sent: a command that took an id as an argument could be handed an invented one.
--
-- One row, always. `problem` is null, or:
--   CLIP_LINK_INVALID      not an address, or an address of a supported platform that is not a clip;
--   CLIP_LINK_SHORT        a short link: its id is not in its text, and nothing here opens a link;
--   CLIP_LINK_UNSUPPORTED  any other host.
-- Strict about hosts (compared whole, so a port, a user name, a trailing dot or a look-alike
-- never matches), tolerant about the length of an id. Nothing is repaired: an address that is
-- not in one of the forms below is refused, never read as some other clip. The id is kept
-- byte for byte (three of the platforms tell upper case from lower); the host and the handle
-- are lower-cased. `handle` is null when the form carries none.
create function internal.parse_clip_url(p_url text)
returns table (platform public.platform_t, video_id text, handle text, problem text)
language plpgsql immutable set search_path = '' as $$
declare
  v text := btrim(coalesce(p_url, ''), E' \t\r\n');
  v_host text;
  v_path text;
  v_query text;
  v_m text[];
  v_values text[];
  c_handle constant text := '([A-Za-z0-9._-]{1,60})';
  c_tiktok constant text := '([1-9][0-9]{14,19})';
  c_instagram constant text := '([A-Za-z0-9_-]{8,40})';
  c_youtube constant text := '([A-Za-z0-9_-]{11})';
  c_snapchat constant text := '([A-Za-z0-9_-]{16,128})';
  c_x constant text := '([1-9][0-9]{0,18})';
begin
  -- Visible ASCII only ("!" to "~"), no backslash, at most 500 characters: letters of another
  -- script that look like Latin ones, other digits and line breaks stop here, before any host
  -- is compared.
  if v = '' or length(v) > 500 or v !~ '^[!-~]+$' or position('\' in v) > 0 then
    problem := 'CLIP_LINK_INVALID';
    return next;
    return;
  end if;

  -- People paste addresses without the scheme. The host is everything up to the first "/",
  -- "?" or "#"; the fragment is dropped; empty parts of the path (and so a trailing slash) too.
  v := regexp_replace(v, '^https?://', '', 'i');
  v_host := lower(substring(v from '^[^/?#]*'));
  v := split_part(substr(v, length(v_host) + 1), '#', 1);
  v_path := split_part(v, '?', 1);
  v_query := substr(v, length(v_path) + 2);
  v_path := array_to_string(array_remove(string_to_array(v_path, '/'), ''), '/');
  v_path := regexp_replace(v_path, '(^|/)%40', '\1@', 'g');   -- "@" written as %40

  if v_host in ('vm.tiktok.com', 'vt.tiktok.com', 't.snapchat.com', 't.co') then
    problem := 'CLIP_LINK_SHORT';

  elsif v_host in ('www.tiktok.com', 'm.tiktok.com', 'tiktok.com') then
    if v_path ~ '^t/.' then
      problem := 'CLIP_LINK_SHORT';
    else
      v_m := regexp_match(v_path, '^@' || c_handle || '/video/' || c_tiktok || '$');
      if v_m is not null then
        platform := 'tiktok'; handle := lower(v_m[1]); video_id := v_m[2];
      else
        v_m := regexp_match(v_path, '^(?:v/' || c_tiktok || '\.html|(?:embed|embed/v2|player/v1|share/video)/' || c_tiktok || ')$');
        if v_m is not null then
          platform := 'tiktok'; video_id := coalesce(v_m[1], v_m[2]);
        end if;
      end if;
    end if;

  elsif v_host in ('www.instagram.com', 'm.instagram.com', 'instagram.com', 'instagr.am') then
    if v_path ~ '^share(/|$)' then
      problem := 'CLIP_LINK_SHORT';
    else
      -- The same code under /reel, /reels, /p or /tv is the same post.
      v_m := regexp_match(v_path, '^(?:reel|reels|p|tv)/' || c_instagram || '(?:/embed)?$');
      if v_m is not null then
        platform := 'instagram'; video_id := v_m[1];
      else
        v_m := regexp_match(v_path, '^' || c_handle || '/(?:reel|p)/' || c_instagram || '$');
        if v_m is not null then
          platform := 'instagram'; handle := lower(v_m[1]); video_id := v_m[2];
        end if;
      end if;
    end if;

  elsif v_host = 'youtu.be' then   -- short, but the id is in its text
    v_m := regexp_match(v_path, '^' || c_youtube || '$');
    if v_m is not null then
      platform := 'youtube'; video_id := v_m[1];
    end if;

  elsif v_host in ('www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube.com',
                   'www.youtube-nocookie.com', 'youtube-nocookie.com') then
    if v_path = 'watch' then
      -- The one place where the query matters: `v`, written once.
      select array_agg(substr(q, 3)) into v_values from unnest(string_to_array(v_query, '&')) q where left(q, 2) = 'v=';
      if cardinality(v_values) = 1 and v_values[1] ~ ('^' || c_youtube || '$') then
        platform := 'youtube'; video_id := v_values[1];
      end if;
    else
      v_m := regexp_match(v_path, '^(?:shorts|embed|live|v|e)/' || c_youtube || '$');
      if v_m is not null then
        platform := 'youtube'; video_id := v_m[1];
      end if;
    end if;

  elsif v_host in ('www.snapchat.com', 'snapchat.com') then
    if v_path ~ '^t/.' then
      problem := 'CLIP_LINK_SHORT';
    else
      v_m := regexp_match(v_path, '^(?:@' || c_handle || '/)?spotlight/' || c_snapchat || '$');
      if v_m is not null then
        platform := 'snapchat'; handle := lower(v_m[1]); video_id := v_m[2];
      end if;
    end if;

  elsif v_host in ('x.com', 'www.x.com', 'mobile.x.com',
                   'twitter.com', 'www.twitter.com', 'mobile.twitter.com', 'm.twitter.com') then
    v_m := regexp_match(v_path, '^(?:' || c_handle || '/status(?:es)?|i/web/status)/' || c_x || '(?:/(?:video|photo)/[1-4])?$');
    if v_m is not null then
      -- "/i/status/…" names nobody.
      platform := 'x'; handle := nullif(lower(v_m[1]), 'i'); video_id := v_m[2];
    end if;

  else
    problem := 'CLIP_LINK_UNSUPPORTED';
  end if;

  -- A supported host, and not one of its clip forms: a profile, a story, a picture post…
  if problem is null and video_id is null then
    problem := 'CLIP_LINK_INVALID';
  end if;
  return next;
end $$;

-- The one address that is stored and opened for a clip: built from the id and the verified
-- account's handle, so nothing of what was pasted (tracking parameters can name the person
-- who shared) is kept.
create function internal.clip_canonical_url(p_platform public.platform_t, p_video_id text, p_handle text) returns text
language sql immutable set search_path = '' as $$
  select case p_platform
    when 'tiktok'    then 'https://www.tiktok.com/@' || p_handle || '/video/' || p_video_id
    when 'instagram' then 'https://www.instagram.com/reel/' || p_video_id || '/'
    when 'youtube'   then 'https://www.youtube.com/watch?v=' || p_video_id
    when 'snapchat'  then 'https://www.snapchat.com/spotlight/' || p_video_id
    when 'x'         then 'https://x.com/' || p_handle || '/status/' || p_video_id
  end
$$;

-- ── 4. Social accounts ─────────────────────────────────────────────────────
-- The handle as it is stored: what the clipper typed, without the leading "@". A pasted
-- profile address is accepted only as its platform writes it; anything else is refused, never
-- cut down to something that looks like a handle. Upper and lower case are kept as typed (the
-- unique index compares lower case). One rule for the five platforms: 2 to 60 of
-- A-Z a-z 0-9 . _ - (as the application form of migration 0013).
create function internal.clean_handle(p_platform public.platform_t, p_value text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := btrim(coalesce(p_value, ''), E' \t\r\n');
  v_host text;
  v_path text;
  v_m text[];
begin
  if v ~ '[/:]' then
    v := regexp_replace(v, '^https?://', '', 'i');
    v_host := lower(substring(v from '^[^/?#]*'));
    v_path := split_part(split_part(substr(v, length(v_host) + 1), '#', 1), '?', 1);
    v_path := array_to_string(array_remove(string_to_array(v_path, '/'), ''), '/');
    v_m := case
      when p_platform = 'tiktok' and v_host in ('tiktok.com', 'www.tiktok.com', 'm.tiktok.com')
        then regexp_match(v_path, '^(@[^/]+)$')
      when p_platform = 'instagram' and v_host in ('instagram.com', 'www.instagram.com')
        then regexp_match(v_path, '^([^/@][^/]*)$')
      when p_platform = 'youtube' and v_host in ('youtube.com', 'www.youtube.com', 'm.youtube.com')
        then regexp_match(v_path, '^(@[^/]+)$')
      when p_platform = 'snapchat' and v_host in ('snapchat.com', 'www.snapchat.com')
        then regexp_match(v_path, '^(?:add/([^/@][^/]*)|(@[^/]+))$')
      when p_platform = 'x' and v_host in ('x.com', 'www.x.com', 'mobile.x.com', 'twitter.com', 'www.twitter.com', 'mobile.twitter.com')
        then regexp_match(v_path, '^([^/@][^/]*)$')
    end;
    v := coalesce(v_m[1], v_m[2], '');
  end if;
  v := regexp_replace(v, '^@', '');
  if v !~ '^[A-Za-z0-9._-]{2,60}$' then
    perform internal.fail('VALIDATION_FAILED', 'handle');
  end if;
  return v;
end $$;

-- Where the account is, for the person who checks it by eye.
create function internal.social_profile_url(p_platform public.platform_t, p_handle text) returns text
language sql immutable set search_path = '' as $$
  select case p_platform
    when 'tiktok'    then 'https://www.tiktok.com/@' || p_handle
    when 'instagram' then 'https://www.instagram.com/' || p_handle || '/'
    when 'youtube'   then 'https://www.youtube.com/@' || p_handle
    when 'snapchat'  then 'https://www.snapchat.com/add/' || p_handle
    when 'x'         then 'https://x.com/' || p_handle
  end
$$;

-- unverified → (the clipper asks) waiting → verified, or refused → (asks again) waiting …
create function internal.social_account_state(p_account public.social_accounts) returns text
language sql stable set search_path = '' as $$
  select case
    when (p_account).verification <> 'unverified' then 'verified'
    when (p_account).check_requested_at is null then 'unverified'
    when (p_account).checked_at is null or (p_account).checked_at < (p_account).check_requested_at then 'waiting'
    else 'refused'
  end
$$;

-- ── 5. The states of a clip ────────────────────────────────────────────────
-- The arrows of BUSINESS-RULES §3, and no other:
--
--   submitted     → in_review                           (the diagram)
--   in_review     → approved, needs_changes, rejected   (BR-3.5: the three decisions)
--   needs_changes → in_review (resubmitted), rejected   (BR-3.6)
--   approved      → suspended                           (BR-3.9)
--   suspended     → approved, reversed                  (BR-3.9)
--   rejected      → approved                            (BR-7.7: an accepted appeal)
--   reversed      → approved                            (BR-7.5, BR-7.7: the same, for a reversal)
--
-- The rules draw no arrow from `submitted` straight to a decision, and none from `approved`
-- straight to `reversed`; neither is here. A decision on a clip nobody opened passes through
-- `in_review` (internal.clip_transition does both steps). What a clip is — its campaign, its
-- clipper, its account, its address and the version of the instructions it was submitted
-- under (BR-3.4, BR-2.12) — never changes. Both hold for whoever writes, the database owner
-- included.
create function internal.clips_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.campaign_id is distinct from old.campaign_id
     or new.clipper_id is distinct from old.clipper_id
     or new.social_account_id is distinct from old.social_account_id
     or new.platform is distinct from old.platform
     or new.platform_video_id is distinct from old.platform_video_id
     or new.url is distinct from old.url
     or new.terms_version is distinct from old.terms_version then
    raise exception 'IMMUTABLE_RECORD'
      using detail = 'the campaign, clipper, account, address and instructions version of a clip never change';
  end if;
  if new.status is distinct from old.status and not (
       (old.status = 'submitted'     and new.status = 'in_review')
    or (old.status = 'in_review'     and new.status in ('approved', 'needs_changes', 'rejected'))
    or (old.status = 'needs_changes' and new.status in ('in_review', 'rejected'))
    or (old.status = 'approved'      and new.status = 'suspended')
    or (old.status = 'suspended'     and new.status in ('approved', 'reversed'))
    or (old.status = 'rejected'      and new.status = 'approved')
    or (old.status = 'reversed'      and new.status = 'approved')) then
    raise exception 'INVALID_TRANSITION' using detail = old.status::text || ' -> ' || new.status::text;
  end if;
  return new;
end $$;
create trigger clips_guard before update on public.clips
  for each row execute function internal.clips_guard();

-- The counters of a campaign and of a clipper, recounted. Each row is locked before it is
-- counted for, so two decisions taken at the same moment cannot each miss the other's clip.
create function internal.clip_stats_refresh(p_campaign uuid, p_clipper uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.campaign_stats (campaign_id) values (p_campaign) on conflict (campaign_id) do nothing;
  perform 1 from public.campaign_stats s where s.campaign_id = p_campaign for update;
  update public.campaign_stats
     set clips_submitted = (select count(*) from public.clips k where k.campaign_id = p_campaign),
         clips_approved = (select count(*) from public.clips k where k.campaign_id = p_campaign and k.status = 'approved'),
         updated_at = now()
   where campaign_id = p_campaign;

  insert into public.clipper_stats (clipper_id) values (p_clipper) on conflict (clipper_id) do nothing;
  perform 1 from public.clipper_stats s where s.clipper_id = p_clipper for update;
  update public.clipper_stats
     set clips_approved = (select count(*) from public.clips k where k.clipper_id = p_clipper and k.status = 'approved'),
         updated_at = now()
   where clipper_id = p_clipper;
end $$;

-- The only statement that changes the state of a clip. The caller has checked who is asking,
-- and writes the review row, the audit row and the notification.
--   decided_at    the moment of an approval or a rejection; cleared when the clip is open again;
--   fix_deadline  set by a change request from the setting `fix_window_hours` (BR-3.6), else cleared.
-- `submitted_at` is never touched: the earning window runs from the first submission (BR-4.5).
create function internal.clip_transition(p_clip uuid, p_to public.clip_status) returns public.clips
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.clips;
begin
  select * into v_row from public.clips k where k.id = p_clip for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  -- BR-3 has no arrow from `submitted` to a decision: the clip is in review for the length
  -- of this step.
  if v_row.status = 'submitted' and p_to in ('approved', 'needs_changes', 'rejected') then
    update public.clips set status = 'in_review' where id = p_clip;
  end if;
  -- Module 6: reserve / release / accrue here
  update public.clips
     set status = p_to,
         decided_at = case when p_to in ('approved', 'rejected') then clock_timestamp()
                           when p_to in ('suspended', 'reversed') then decided_at end,
         fix_deadline = case when p_to = 'needs_changes'
                             then clock_timestamp() + make_interval(hours => internal.setting_int('fix_window_hours', 72)) end
   where id = p_clip
  returning * into v_row;
  perform internal.clip_stats_refresh(v_row.campaign_id, v_row.clipper_id);
  return v_row;
end $$;

-- BR §9: the client is told that clips await its opinion — where the campaign asks for one,
-- and only the people who may give it: the owner and the members who review clips. One
-- unread notification per campaign and person, however many clips arrive.
create function internal.notify_awaiting_opinion(p_campaign uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid;
  v_link text := '/brand/clips?campaign=' || p_campaign::text || '&show=awaiting';
begin
  select c.org_id into v_org from public.campaigns c where c.id = p_campaign and c.client_can_review;
  if not found then
    return;
  end if;
  -- Two clips arriving together would each find nothing unread.
  perform pg_advisory_xact_lock(hashtextextended('clip.awaiting_opinion:' || p_campaign::text, 0));
  insert into public.notifications (user_id, kind, title_ar, title_en, link)
  select m.user_id, 'clip.awaiting_opinion', 'مقاطع بانتظار رأيك', 'Clips are awaiting your opinion', v_link
    from public.memberships m
    join public.organizations o on o.id = m.org_id and o.type = 'brand' and o.status = 'active'
    join public.profiles p on p.id = m.user_id and p.status = 'active'
   where m.org_id = v_org
     and ('brand_owner' = any (m.roles) or (m.permissions ->> 'review_clips') = 'true')
     and not exists (select 1 from public.notifications n
                      where n.user_id = m.user_id and n.kind = 'clip.awaiting_opinion'
                        and n.link = v_link and n.read_at is null);
end $$;

-- ── 6. Commands ────────────────────────────────────────────────────────────
-- The caller, as a clipper who may work (BR-8.1, BR-8.4). The row is read "for share": a
-- suspension being written at this moment is waited for, not raced.
create function internal.require_approved_clipper() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_status public.clipper_status;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select k.status into v_status from public.clipper_profiles k where k.user_id = v_uid for share;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_status <> 'approved' then
    perform internal.fail('CLIPPER_NOT_APPROVED');
  end if;
  return v_uid;
end $$;

-- BR-3.1 – BR-3.4. Takes the address as the clipper pasted it and nothing that could stand in
-- for it: the platform, the id and the stored address are worked out here.
-- Returns { clip_id, platform, url } — `url` is the stored address.
create function public.cmd_clip_submit(p_campaign uuid, p_social_account uuid, p_url text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := internal.require_approved_clipper();
  v_row public.campaigns;
  v_part public.campaign_participants;
  v_account public.social_accounts;
  v_link record;
  v_limit jsonb;
  v_url text;
  v_clip uuid;
  v_constraint text;
  v_own boolean;
begin
  -- "for update", not "for share": the rewards module reserves budget under this lock, and
  -- two submitters upgrading a shared lock would wait for each other for ever.
  select * into v_row from public.campaigns c where c.id = p_campaign for update;
  select * into v_part from public.campaign_participants p where p.campaign_id = p_campaign and p.clipper_id = v_uid;
  -- A campaign that is not open does not exist for someone who was never in it.
  if v_row.id is null or (v_part.id is null and v_row.status <> 'active') then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_part.id is null or v_part.status <> 'joined' then
    perform internal.fail('NOT_JOINED');
  end if;
  if v_row.status = 'paused' then
    perform internal.fail('SUBMISSIONS_CLOSED', 'paused');   -- BR-2.5
  end if;
  if v_row.status <> 'active' or now() >= v_row.ends_at or now() < v_row.starts_at then
    perform internal.fail('SUBMISSIONS_CLOSED', 'ended');    -- BR-2.7, BR-2.10
  end if;
  if v_row.submissions_closed_at is not null then
    perform internal.fail('SUBMISSIONS_CLOSED', 'closed');   -- BR-2.13
  end if;
  -- BR-3.4, BR-8.2: the clip is bound to the version in force, which the clipper must have
  -- accepted. The version is read under the lock that publishing a new one takes.
  if v_part.accepted_terms_version is distinct from v_row.current_terms_version then
    perform internal.fail('TERMS_OUTDATED');
  end if;

  -- Held until the end, so the account cannot be removed under the clip.
  select * into v_account from public.social_accounts a
   where a.id = p_social_account and a.clipper_id = v_uid for share;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if v_account.verification = 'unverified' then
    perform internal.fail('ACCOUNT_NOT_VERIFIED');
  end if;

  select * into v_link from internal.parse_clip_url(p_url);
  if v_link.problem is not null then
    perform internal.fail(v_link.problem);
  end if;
  if not (v_link.platform = any (v_row.platforms)) then
    perform internal.fail('PLATFORM_NOT_IN_CAMPAIGN');
  end if;
  -- BR-3.3, as far as text can tell: an address of another platform, or one that names
  -- another account, is not a clip of this account. An address that names nobody is taken,
  -- and the reviewer looks (BR-7.4: nothing here judges a clip).
  if v_account.platform <> v_link.platform then
    perform internal.fail('ACCOUNT_MISMATCH', 'platform');
  end if;
  if v_link.handle is not null and v_link.handle <> lower(v_account.handle) then
    perform internal.fail('ACCOUNT_MISMATCH', 'handle');
  end if;

  -- The limit is kept here, so that a direct call meets it too. It counts accepted clips: a
  -- refusal below undoes this count with everything else.
  v_limit := public.cmd_rate_limit('clip_submit', v_uid::text);
  if not (v_limit ->> 'allowed')::boolean then
    perform internal.fail('RATE_LIMITED', v_limit ->> 'retry_after_seconds');
  end if;

  v_url := internal.clip_canonical_url(v_link.platform, v_link.video_id, v_account.handle);
  begin
    insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id,
                              terms_version, status, submitted_at, link_named_account)
    values (p_campaign, v_uid, v_account.id, v_link.platform, v_url, v_link.video_id,
            v_row.current_terms_version, 'submitted', clock_timestamp(), v_link.handle is not null)
    returning id into v_clip;
  exception when unique_violation then
    -- BR-3.2. The unique key decides, not a look beforehand: of two people sending the same
    -- clip at the same moment, the second waits here and is refused.
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint <> 'clips_platform_platform_video_id_key' then
      raise;
    end if;
    select k.clipper_id = v_uid into v_own from public.clips k
     where k.platform = v_link.platform and k.platform_video_id = v_link.video_id;
    -- 'own' tells a double click from somebody else's clip; whose it is, is never said.
    perform internal.fail('CLIP_DUPLICATE', case when v_own then 'own' end);
  end;

  perform internal.clip_stats_refresh(p_campaign, v_uid);
  perform internal.audit_write('clip.submitted', 'clips', v_clip, null,
    jsonb_build_object('campaign_id', p_campaign, 'platform', v_link.platform, 'terms_version', v_row.current_terms_version));
  perform internal.notify_awaiting_opinion(p_campaign);
  return jsonb_build_object('clip_id', v_clip, 'platform', v_link.platform, 'url', v_url);
end $$;

-- A clipper links a social account. The consent they ticked is recorded with its moment and
-- the version of its text (SECURITY-PLAN §4). A handle belongs to one clipper in the whole
-- system; a claim nobody proved lapses, so that typing a handle first does not keep it for
-- ever from its real holder. Returns { account_id, verification_code }: the code goes into
-- the account's public description, where the agency looks for it.
create function public.cmd_social_account_add(p_platform public.platform_t, p_handle text, p_consent_version text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := internal.require_approved_clipper();
  v_handle text;
  v_consent text;
  v_limit jsonb;
  v_old public.social_accounts;
  v_id uuid;
  v_code text;
  v_constraint text;
begin
  if p_platform is null then
    perform internal.fail('VALIDATION_FAILED', 'platform');
  end if;
  v_handle := internal.clean_handle(p_platform, p_handle);
  v_consent := internal.clean_text(p_consent_version, 40);
  if v_consent is null then
    perform internal.fail('VALIDATION_FAILED', 'consent_version');
  end if;

  -- One of this clipper's additions at a time, so that two together cannot both fit under the limit.
  perform pg_advisory_xact_lock(hashtextextended('social_accounts:' || v_uid::text, 0));
  if (select count(*) from public.social_accounts a where a.clipper_id = v_uid) >= internal.setting_int('social_accounts_max', 10) then
    perform internal.fail('TOO_MANY_ACCOUNTS');
  end if;
  v_limit := public.cmd_rate_limit('social_account_add', v_uid::text);
  if not (v_limit ->> 'allowed')::boolean then
    perform internal.fail('RATE_LIMITED', v_limit ->> 'retry_after_seconds');
  end if;

  select * into v_old from public.social_accounts a
   where a.platform = p_platform and lower(a.handle) = lower(v_handle) for update;
  if found then
    if v_old.clipper_id = v_uid then
      perform internal.fail('ACCOUNT_TAKEN', 'own');
    end if;
    -- A lapsed claim: never verified, no check waiting, older than the setting counted from
    -- its creation or its last refused check, and used by no clip. Anything else stands.
    if internal.social_account_state(v_old) not in ('unverified', 'refused')
       or greatest(v_old.created_at, coalesce(v_old.checked_at, v_old.created_at))
          > now() - make_interval(hours => internal.setting_int('social_account_claim_hours', 72))
       or exists (select 1 from public.clips k where k.social_account_id = v_old.id) then
      perform internal.fail('ACCOUNT_TAKEN');
    end if;
    delete from public.social_accounts where id = v_old.id;
    perform internal.audit_write('social_account.claim_lapsed', 'social_accounts', v_old.id,
      jsonb_build_object('clipper_id', v_old.clipper_id, 'platform', v_old.platform, 'handle', v_old.handle), null);
    perform internal.notify(v_old.clipper_id, 'social_account.claim_lapsed',
      'انتهت مهلة توثيق حساب أضفته', 'The time to verify an account you added ran out', '/clipper/accounts');
  end if;

  v_code := 'CM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  begin
    insert into public.social_accounts (clipper_id, platform, handle, verification_code)
    values (v_uid, p_platform, v_handle, v_code)
    returning id into v_id;
  exception when unique_violation then
    -- Two people claiming the same handle at the same moment: the index keeps one.
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint <> 'social_accounts_platform_handle' then
      raise;
    end if;
    perform internal.fail('ACCOUNT_TAKEN');
  end;
  perform internal.audit_write('social_account.added', 'social_accounts', v_id, null,
    jsonb_build_object('platform', p_platform, 'handle', v_handle, 'consent_at', now(), 'consent_version', v_consent));
  return jsonb_build_object('account_id', v_id, 'verification_code', v_code);
end $$;

-- "I placed the code": the account joins the agency's queue. Also after a refused check.
create function public.cmd_social_account_request_check(p_account uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_row public.social_accounts;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_row from public.social_accounts a where a.id = p_account and a.clipper_id = v_uid for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if not authz.clipper_approved() then
    perform internal.fail('CLIPPER_NOT_APPROVED');
  end if;
  if internal.social_account_state(v_row) in ('verified', 'waiting') then
    perform internal.fail('INVALID_STATE');
  end if;
  -- clock_timestamp(): a request and its answer keep their order inside one transaction too.
  update public.social_accounts set check_requested_at = clock_timestamp() where id = p_account;
  perform internal.audit_write('social_account.check_requested', 'social_accounts', p_account, null,
    jsonb_build_object('platform', v_row.platform, 'handle', v_row.handle));
end $$;

-- The agency looked at the account (the manual path of SYSTEM-ARCHITECTURE §7.1). The answer
-- is given once per request: the row is locked and must still be waiting, so the second of
-- two people answering at the same moment is refused.
create function public.cmd_social_account_verify(p_account uuid, p_verified boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_row public.social_accounts;
  v_note text;
begin
  perform internal.require_agency_role('reviewer', 'community');
  select * into v_row from public.social_accounts a where a.id = p_account for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if p_verified is null then
    perform internal.fail('VALIDATION_FAILED');
  end if;
  v_note := internal.clean_text(p_note, 500);
  if internal.social_account_state(v_row) <> 'waiting' then
    perform internal.fail('INVALID_STATE');
  end if;
  if p_verified then
    update public.social_accounts
       set verification = 'manual', verified_by = authz.uid(), verified_at = now(),
           checked_at = clock_timestamp(), check_note = null, verification_code = null
     where id = p_account;
    perform internal.audit_write('social_account.verified', 'social_accounts', p_account,
      jsonb_build_object('verification', v_row.verification),
      jsonb_build_object('verification', 'manual', 'platform', v_row.platform, 'handle', v_row.handle));
    perform internal.notify(v_row.clipper_id, 'social_account.verified',
      'وُثّق حسابك', 'Your account was verified', '/clipper/accounts');
  else
    if v_note is null or length(v_note) < 3 then
      perform internal.fail('REASON_REQUIRED');
    end if;
    -- The code stays, so the clipper can put it right and ask again.
    update public.social_accounts set checked_at = clock_timestamp(), check_note = v_note where id = p_account;
    perform internal.audit_write('social_account.refused', 'social_accounts', p_account, null,
      jsonb_build_object('platform', v_row.platform, 'handle', v_row.handle, 'note', v_note));
    perform internal.notify(v_row.clipper_id, 'social_account.refused',
      'لم يجتز حسابك التحقق', 'Your account did not pass the check', '/clipper/accounts');
  end if;
end $$;

-- A clipper takes an account off their list, whatever their standing — unless a clip was
-- submitted from it: the clip's record keeps its account.
create function public.cmd_social_account_remove(p_account uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := authz.uid();
  v_row public.social_accounts;
begin
  if v_uid is null then
    perform internal.fail('UNAUTHENTICATED');
  end if;
  select * into v_row from public.social_accounts a where a.id = p_account and a.clipper_id = v_uid for update;
  if not found then
    perform internal.fail('NOT_FOUND');
  end if;
  if exists (select 1 from public.clips k where k.social_account_id = p_account) then
    perform internal.fail('ACCOUNT_IN_USE');
  end if;
  delete from public.social_accounts where id = p_account;
  perform internal.audit_write('social_account.removed', 'social_accounts', p_account,
    jsonb_build_object('platform', v_row.platform, 'handle', v_row.handle), null);
end $$;

-- ── 7. Readers ─────────────────────────────────────────────────────────────
-- The caller's own accounts, in any standing. The code while it is still needed; the note
-- only while it is the current answer.
create function public.my_social_accounts()
returns table (account_id uuid, platform public.platform_t, handle text, profile_url text, state text,
               verification_code text, check_note text, check_requested_at timestamptz, checked_at timestamptz,
               verified_at timestamptz, in_use boolean, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.id, a.platform, a.handle, internal.social_profile_url(a.platform, a.handle), s.state,
         case when s.state <> 'verified' then a.verification_code end,
         case when s.state = 'refused' then a.check_note end,
         a.check_requested_at, a.checked_at, a.verified_at,
         exists (select 1 from public.clips k where k.social_account_id = a.id),
         a.created_at
    from public.social_accounts a
   cross join lateral (select internal.social_account_state(a) as state) s
   where a.clipper_id = authz.uid()
   order by a.created_at, a.id
   limit 200
$$;

-- The accounts waiting for a check, oldest request first, for the people who check them.
-- `clipper_accounts`: how many verified accounts that clipper already has.
create function public.social_accounts_queue()
returns table (account_id uuid, clipper_name text, platform public.platform_t, handle text, profile_url text,
               verification_code text, check_requested_at timestamptz, clipper_accounts int)
language sql stable security definer set search_path = '' as $$
  select a.id, k.display_name, a.platform, a.handle, internal.social_profile_url(a.platform, a.handle),
         a.verification_code, a.check_requested_at,
         (select count(*)::int from public.social_accounts v
           where v.clipper_id = a.clipper_id and v.verification <> 'unverified')
    from public.social_accounts a
    join public.clipper_profiles k on k.user_id = a.clipper_id
   where authz.has_agency_role('reviewer', 'community')
     and a.verification = 'unverified' and a.check_requested_at is not null
     and internal.social_account_state(a) = 'waiting'
   order by a.check_requested_at, a.id
   limit 200
$$;

-- ── Who may call what ──────────────────────────────────────────────────────
-- The whole list, restated: a migration that adds or replaces a function ends with it.
revoke all on all functions in schema public   from public, anon, authenticated;
revoke all on all functions in schema internal from public, anon, authenticated;
revoke all on all functions in schema authz    from public, anon;

grant execute on function
  authz.clipper_active_in_campaign(uuid), authz.clipper_file(uuid), authz.can_upload_asset(text)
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
  public.cmd_social_account_add(public.platform_t, text, text),
  public.cmd_social_account_request_check(uuid),
  public.cmd_social_account_verify(uuid, boolean, text),
  public.cmd_social_account_remove(uuid),
  public.my_social_accounts(),
  public.social_accounts_queue()
to authenticated;
grant execute on function public.invite_preview(text), public.signup_options() to anon, authenticated;
grant execute on function
  public.cmd_rate_limit(text, text),
  public.cmd_submit_inquiry(text, text, text, text, text, jsonb, text),
  public.cmd_file_attest(text, text, text, bigint),
  public.cmd_file_release(text, text),
  public.upload_orphans(interval),
  public.cmd_run_due_campaigns()
to service_role;
