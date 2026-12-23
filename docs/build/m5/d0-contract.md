# D0 contract — database of Module 5 (code against this file)

**Part 1 (D0a): links, submission, social accounts** — migration `20261222001800_clip_submission.sql`. **Part 2 (D0b): review, the client's opinion, resubmission, expiry, the readers of clips** — migration `20261222001900_clip_review.sql`, below. Both are complete; the grant block stands once, at the end of 0019.
Types regenerated in `lib/supabase/database.types.ts` (the generator types every column of a function's table as non-null; treat the columns marked "nullable" below as nullable).
A refused command reaches supabase-js as `error.message === '<CODE>'` (P0001) with `error.details` = the detail; a missing grant as `error.code === '42501'`. "Signed-in" = role `authenticated`; "valid session" = `authz.uid()` not null. `anon` can call nothing below.

## Schema
- `clips` + `resubmitted_at timestamptz` (null), `resubmission_count int not null default 0`, `resubmit_note text` (null), `review_started_by uuid` (null) → `profiles`, `review_started_at timestamptz` (null), `link_named_account boolean not null default false` (did the pasted address carry the account's handle — a hint for the reviewer, never a proof). Indexes `clips_status_submitted (status, submitted_at)`, `clips_fix_due (fix_deadline) where status = 'needs_changes'`.
- `social_accounts` + `check_requested_at`, `checked_at` (timestamptz, null), `check_note text` (null). Index `social_accounts_waiting`.
- `rejection_reasons`: `R7`, kind `reject`, «منشور من غير الحساب الموثَّق» / "Not published from the verified account", active, sort 95 (between R6 = 90 and X1 = 100).
- `settings`: `social_account_claim_hours` 72 · `social_accounts_max` 10 · `rate_limits.social_account_add` `{max 10, window_minutes 1440}` · `rate_limits.clip_submit_attempt` `{max 120, window_minutes 60}` (for the server action's `countAttempt`; the database does not use it) · existing `rate_limits.clip_submit` 30/60 and `fix_window_hours` 72 are used.

## What is read directly (CHANGED — read this before writing a loader)
- `clip_reviews` (Part 2): **agency staff only** (any agency role, second step done). A clipper or a client's member gets `[]` from `.from('clip_reviews')` — not an error; they read decisions through `clip_detail`, `clipper_clips`, `brand_clips`.
- `clips`: the table grant to `authenticated` is now a **list of columns**: every column except `review_started_by` and `resubmit_note`. Consequences: `select=*` / `.select('*')` / `.select()` on `clips` through the Data API is refused whole (42501) — always name columns; a column added to `clips` by a later migration is readable by nobody until that migration grants it; the two hidden columns come only from `clip_review_queue` / `clip_detail` (Part 2), to the people they are for. Row visibility (policy `clips_read`) is unchanged.
- `social_accounts`: `verified_by` is no longer readable (Module 1 had granted it; the clipper must not learn who checked). `check_requested_at`, `checked_at`, `check_note` are not granted: only the two readers below hand them out. Readable as before: `id, clipper_id, platform, handle, platform_user_id, verification, verification_code, verified_at, created_at, updated_at`.
- `service_role` reads everything, as before. All eight columns are in `hiddenColumns` of `access-matrix.ts`.

## The address of a clip — `internal.parse_clip_url(p_url text) returns table (platform platform_t, video_id text, handle text, problem text)` (immutable, granted to nobody)
One row always. Either `problem` is null and `platform`, `video_id` are set (`handle` lower-cased, null when the form names nobody), or `problem` is set and the rest is null. **The TypeScript reader must give the same answer for every row of `supabase/tests/clip-links.ts`** (150 rows: `clipLinks`, plus `clipLinkHandles`; row L139 has `input: null` and `sqlOnly`).
1. Trim ASCII space, tab, CR, LF at both ends. Empty, longer than 500 characters, any character outside `!`–`~`, or a backslash → `CLIP_LINK_INVALID`.
2. Drop a leading `http://` or `https://` (any case); no other scheme is known (so `ftp://…`, `javascript:…`, `//host/…` end as an unknown host → `CLIP_LINK_UNSUPPORTED`). Host = everything before the first `/`, `?` or `#`, lower-cased, compared **whole** against the lists below (a port, `user@`, a trailing dot, another subdomain → `CLIP_LINK_UNSUPPORTED`). The fragment is dropped. Path = up to `?`, split on `/`, empty parts dropped (so trailing and doubled slashes vanish); a part starting with `%40` is read as starting with `@`. Path words are compared as written (lower case); ids byte for byte.
3. Short links → `CLIP_LINK_SHORT`: hosts `vm.tiktok.com`, `vt.tiktok.com`, `t.snapchat.com`, `t.co` (any path); path `t/<something>` on TikTok and Snapchat hosts; path `share` or `share/…` on Instagram hosts.
4. A listed host whose path is none of the forms → `CLIP_LINK_INVALID`.

| Platform | Hosts | Forms (H = `[A-Za-z0-9._-]{1,60}`) | Id |
|---|---|---|---|
| tiktok | `www.tiktok.com`, `m.tiktok.com`, `tiktok.com` | `@H/video/ID` (handle) · `v/ID.html` · `embed/ID` · `embed/v2/ID` · `player/v1/ID` · `share/video/ID` | `[1-9][0-9]{14,19}` |
| instagram | `www.instagram.com`, `m.instagram.com`, `instagram.com`, `instagr.am` | `reel|reels|p|tv/ID` with optional `/embed` · `H/reel/ID`, `H/p/ID` (handle) | `[A-Za-z0-9_-]{8,40}` |
| youtube | `www.`, `m.`, `music.` + `youtube.com`, `youtube.com`, `www.youtube-nocookie.com`, `youtube-nocookie.com`; `youtu.be` (only `ID`) | `shorts|embed|live|v|e/ID` · `watch` with the query parameter `v=ID` written exactly once (name in lower case; parameters split on `&`) | 10 of `[A-Za-z0-9_-]` then one of `AEIMQUYcgkosw048` |
| snapchat | `www.snapchat.com`, `snapchat.com` | `spotlight/ID` · `@H/spotlight/ID` (handle) | `[A-Za-z0-9_-]{16,128}` |
| x | `x.com`, `www.x.com`, `mobile.x.com`, `twitter.com`, `www.twitter.com`, `mobile.twitter.com`, `m.twitter.com` | `H/status/ID`, `H/statuses/ID` (handle; `i` as H names nobody) · `i/web/status/ID` — each with optional `/video/N` or `/photo/N`, N = 1–4 | `[1-9][0-9]{0,18}` |

Stored address — `internal.clip_canonical_url(platform, video_id, handle)` with the **verified account's** handle as written: `https://www.tiktok.com/@h/video/ID` · `https://www.instagram.com/reel/ID/` · `https://www.youtube.com/watch?v=ID` · `https://www.snapchat.com/spotlight/ID` · `https://x.com/h/status/ID`. Nothing of the pasted text is kept.
Forms written from knowledge, not checked against the platforms (hosts strict, lengths loose): TikTok `player/v1/` and `share/video/`, id 15–20 digits; Instagram code 8–40; Snapchat `@H/spotlight/`, id 16–128, `t.snapchat.com` and `/t/`; `www.youtube-nocookie.com`; X `/video|photo/1–4`.

## Handles and account states (internal, granted to nobody)
- `internal.clean_handle(platform, value) returns text` — trim; if the value contains `/` or `:` it must be that platform's profile address (scheme optional, query/fragment/trailing slash dropped): `tiktok.com/@h` (`www.`, `m.`) · `instagram.com/h` (`www.`) · `youtube.com/@h` (`www.`, `m.`) · `snapchat.com/add/h` or `/@h` (`www.`) · `x.com/h` (`www.`, `mobile.`), `twitter.com/h` (`www.`, `mobile.`); one leading `@` removed; must match `^[A-Za-z0-9._-]{2,60}$`, else `VALIDATION_FAILED` detail `handle`. Case kept as typed; uniqueness is on `(platform, lower(handle))`.
- `internal.social_profile_url(platform, handle)`: `https://www.tiktok.com/@h` · `https://www.instagram.com/h/` · `https://www.youtube.com/@h` · `https://www.snapchat.com/add/h` · `https://x.com/h`.
- `internal.social_account_state(social_accounts) returns text`: `verified` (`verification <> 'unverified'`) · `unverified` (never asked) · `waiting` (`checked_at` null or `< check_requested_at`) · `refused` (otherwise).

## States of a clip (for D0b and Module 6)
- Trigger `clips_guard` (before update, for everyone incl. the database owner). Frozen: `campaign_id, clipper_id, social_account_id, platform, platform_video_id, url, terms_version` → `IMMUTABLE_RECORD`. Arrows, else `INVALID_TRANSITION` detail `<old> -> <new>`: `submitted → in_review` · `in_review → approved | needs_changes | rejected` · `needs_changes → in_review | rejected` · `approved → suspended` · `suspended → approved | reversed` · `rejected → approved` · `reversed → approved`. An update that keeps the status passes; inserts are not checked.
- **Left out against the brief, because BR-3 does not draw them:** `submitted → needs_changes | approved | rejected`, and `approved → reversed`.
- `internal.clip_transition(p_clip uuid, p_to clip_status) returns public.clips` — the only statement that changes `clips.status`. Locks the clip `for update` itself (`NOT_FOUND` when absent). **From `submitted` to a decision it writes `in_review` first, in the same call** — so `cmd_clip_review` may decide a clip nobody opened. `decided_at` = `clock_timestamp()` for `approved`/`rejected`, kept for `suspended`/`reversed`, null otherwise; `fix_deadline` = `clock_timestamp()` + `fix_window_hours` for `needs_changes`, else null; `submitted_at` never touched; then `clip_stats_refresh`. Carries `-- Module 6: reserve / release / accrue here`. The caller checks who is asking and writes review row, audit, notification, `review_started_*`, `resubmit*`.
- `internal.clip_stats_refresh(p_campaign, p_clipper)` — recounts `campaign_stats.clips_submitted` (all clips), `.clips_approved`, `clipper_stats.clips_approved`; locks each stats row first.
- `internal.notify_awaiting_opinion(p_campaign)` — nothing unless `client_can_review`; kind `clip.awaiting_opinion`, «مقاطع بانتظار رأيك» / "Clips are awaiting your opinion", link `/brand/clips?campaign=<id>&show=awaiting`; to active people of the active client who are `brand_owner` or hold `review_clips`; skipped for a person with an unread row of that kind and link (advisory lock per campaign).
- `internal.require_approved_clipper() returns uuid` (not in the brief) — "CLIPPER": `UNAUTHENTICATED` → `NOT_FOUND` (no clipper profile) → `CLIPPER_NOT_APPROVED`; returns the caller.

## Commands (signed-in; errors in the order checked)
- `cmd_clip_submit(p_campaign uuid, p_social_account uuid, p_url text) returns jsonb` `{ clip_id, platform, url }` (`url` = the stored address) — approved clipper.
  CLIPPER · `NOT_FOUND` (campaign absent, or the caller has no participant row and the campaign is not `active`) · `NOT_JOINED` (no row, `left`, `removed`) · `SUBMISSIONS_CLOSED` detail `paused` → `ended` (status not `active`, or `now() >= ends_at`, or `now() < starts_at`) → `closed` (`submissions_closed_at` set) · `TERMS_OUTDATED` · `NOT_FOUND` (account absent or not theirs) · `ACCOUNT_NOT_VERIFIED` · `CLIP_LINK_INVALID` / `CLIP_LINK_SHORT` / `CLIP_LINK_UNSUPPORTED` · `PLATFORM_NOT_IN_CAMPAIGN` · `ACCOUNT_MISMATCH` detail `platform`, then `handle` · `RATE_LIMITED` detail = seconds to wait (bucket `clip_submit`; counts **accepted** clips — a refusal rolls its count back) · `CLIP_DUPLICATE` detail `own` (the caller's own clip) or none.
  Effects: campaign row locked `for update`, account `for share`; clip inserted `submitted`, `submitted_at = clock_timestamp()`, `terms_version` = the version in force, `link_named_account`; the unique key `(platform, platform_video_id)` decides duplicates; stats; audit `clip.submitted` (entity `clips`; after: `campaign_id, platform, terms_version`); `notify_awaiting_opinion`. No notification to the agency.
- `cmd_social_account_add(p_platform platform_t, p_handle text, p_consent_version text) returns jsonb` `{ account_id, verification_code }` (`CM-` + 6 upper-case hex) — approved clipper.
  CLIPPER · `VALIDATION_FAILED` detail `platform` / `handle` / `consent_version` (blank; over 40 has no detail) · `TOO_MANY_ACCOUNTS` · `RATE_LIMITED` detail seconds (bucket `social_account_add`) · `ACCOUNT_TAKEN` detail `own` or none.
  A lapsed claim of another clipper (state `unverified` or `refused`, the later of `created_at` and `checked_at` at least `social_account_claim_hours` ago, no clip uses it) is deleted first: audit `social_account.claim_lapsed` (before: `clipper_id, platform, handle`), notification `social_account.claim_lapsed` to its holder. Audit `social_account.added` (after: `platform, handle, consent_at, consent_version`).
- `cmd_social_account_request_check(p_account uuid) returns void` — its clipper. `UNAUTHENTICATED` · `NOT_FOUND` · `CLIPPER_NOT_APPROVED` · `INVALID_STATE` (verified or waiting). Sets `check_requested_at`; audit `social_account.check_requested`.
- `cmd_social_account_verify(p_account uuid, p_verified boolean, p_note text default null) returns void` — reviewer, community, owner (second step done). `UNAUTHENTICATED` · `NOT_FOUND` (not staff) · `FORBIDDEN` (other agency roles) · `NOT_FOUND` (account) · `VALIDATION_FAILED` (`p_verified` null; note over 500) · `INVALID_STATE` (not waiting; the second of two answers lands here) · `REASON_REQUIRED` (refusing with a note under 3 characters).
  Verified: `verification = 'manual'`, `verified_by/at`, code cleared; audit + notification `social_account.verified`. Refused: `checked_at`, `check_note`, the code stays; audit (after includes `note`) + notification `social_account.refused`.
- `cmd_social_account_remove(p_account uuid) returns void` — its clipper, in any standing. `UNAUTHENTICATED` · `NOT_FOUND` · `ACCOUNT_IN_USE` (a clip refers to it). Audit `social_account.removed` (before: `platform, handle`).

Notifications (titles only, link `/clipper/accounts`): `social_account.verified` «وُثّق حسابك» / "Your account was verified" · `social_account.refused` «لم يجتز حسابك التحقق» / "Your account did not pass the check" · `social_account.claim_lapsed` «انتهت مهلة توثيق حساب أضفته» / "The time to verify an account you added ran out".

## Readers (signed-in; `sql stable security definer`; no row outside the audience; at most 200 rows)
- `my_social_accounts()` — the caller's own accounts, in any clipper standing; ordered by `created_at`, then `id`.
  `account_id uuid, platform platform_t, handle text, profile_url text, state text` (`unverified | waiting | refused | verified`)`, verification_code text` (nullable: null once verified)`, check_note text` (nullable: only in state `refused`)`, check_requested_at, checked_at, verified_at timestamptz` (all nullable)`, in_use boolean` (a clip refers to it: cannot be removed)`, created_at timestamptz`.
- `social_accounts_queue()` — reviewer, community, owner (as they are now; second step done). Accounts in state `waiting`, oldest request first.
  `account_id uuid, clipper_name text` (the clipper's display name)`, platform, handle, profile_url, verification_code text` (the code to look for; nullable only for rows written outside the commands)`, check_requested_at timestamptz, clipper_accounts int` (verified accounts that clipper already has).

## Grants
One complete revoke/grant block, at the end of **0019** (0018 has none any more). `access-matrix.ts` `callable` holds every name of both parts.

## Differences from Part D0 of the brief (each with its reason)
1. Guard arrows `submitted → decision` and `approved → reversed` left out (BR-3 has neither); `clip_transition` passes through `in_review`.
2. Column grants on `clips` (hides `review_started_by`, `resubmit_note`) and `social_accounts` (`verified_by` revoked; three new columns not granted): a policy filters rows, not columns, and the rule is that no clipper or client learns the reviewer's identity by reading the table directly.
3. `decided_at` is kept, not nulled, on `suspended` / `reversed` (the moment of the decision stays known; Module 6 decides what it needs).
4. `clip_transition` takes the row lock itself (the brief: "the caller holds it") — harmless to a caller that already holds it.
5. `VALIDATION_FAILED` of `cmd_social_account_add` carries a detail naming the field. Two advisory locks (per clipper on add, per campaign on the awaiting-opinion notification) keep a limit and a "once" true for two sessions.
6. Host `www.youtube-nocookie.com` accepted next to `youtube-nocookie.com`; link rows carry `handle` and refusals a `why`.
7. Helper `internal.require_approved_clipper()` added.
8. Outside the slice's files: three reads of `clips` in `tests/stack/direct-api.test.ts` name a column (`select=id`), because of 2.

---

# Part 2 (D0b) — review, the client's opinion, resubmission, expiry, readers of clips

Migration `20261222001900_clip_review.sql`. Signatures and shapes below are copied from the regenerated `lib/supabase/database.types.ts` and the migration. Commands returning `void` come back as `data: null`. Test file: `supabase/tests/clip-review.test.ts` (21).

## Schema and policy
- `clip_reviews.reviewer_id` is **nullable** (type `string | null`): null only on the row the expiry task writes. Check `clip_reviews_reviewer_present`: `reviewer_id is not null or (reviewer_side = 'agency' and decision = 'reject' and reason_code = 'R6')`. Column default of `at` is `clock_timestamp()`. Still append-only.
- Policy `clip_reviews_read` recreated: `(select authz.is_agency())` only (it was: staff, the clip's clipper, the client's members). Access matrix line: `[[AGENCY, 'all']]`, labelled by clip and side; the test world holds one `brand` row on clip X.
- No new table, column, enum value, setting or reason code in this part. Settings used: `fix_window_hours` (72).
- Job `clipmode-clips-due`, `*/5 * * * *`, `select internal.clips_run_due()` — created only where `pg_cron` is available (same guarded block as `clipmode-campaigns-due`); `cron.schedule` by name replaces, so one job. On the local stack: 1 row in `cron.job`. The plain test database has no `pg_cron`: there, and until a scheduler exists, the application's `upkeep()` calls `cmd_run_due_clips()`.

## Words used below
- **Round** = everything since `coalesce(resubmitted_at, submitted_at)` (`waiting_since` in the lists).
- **opinion** = decision (`approve` | `reject`) of the client's latest `brand` row of the current round, else null.
- **reason_code** (lists) = `reason_code` of the latest `agency` row (the expiry row counts: `R6`), null for an acceptance and while there is none. After a resubmission it is still the change request's code until the next decision.
- `p_show`: `all` · `waiting` (`submitted` + `in_review`) · `needs_changes` · `approved` · `rejected` · and for `brand_clips` only `awaiting`. Any other word, `''` or null → no row. `suspended` / `reversed` clips appear under `all` only.

## Commands (signed-in; errors in the order checked)
"ROLE(a, b)" = `UNAUTHENTICATED` → `NOT_FOUND` (not staff, or staff without the second step) → `FORBIDDEN` (another agency role); the owner passes.

- `cmd_clip_start_review(p_clip uuid) returns void` — Args `{ p_clip }`. ROLE(`reviewer`, `campaign_manager`) · `NOT_FOUND` · `INVALID_STATE` (not `submitted` / `in_review`).
  `submitted` → `in_review`, `review_started_by` = caller, `review_started_at`; `in_review` with nobody on it: sets the two columns ("take it"); both write audit `clip.review_started` (before/after `{status}`). `in_review` with somebody on it: succeeds, writes nothing. A soft claim: it blocks no decision. No notification.
- `cmd_clip_review(p_clip uuid, p_decision review_decision, p_reason_code text default null, p_note text default null) returns void` — Args `{ p_clip, p_decision, p_reason_code?, p_note? }`.
  ROLE(`reviewer`, `campaign_manager`) · `NOT_FOUND` · `VALIDATION_FAILED` detail `decision` (null, `suspend`, `reinstate`), no detail (note over 1000) · for `request_changes` / `reject`: `REASON_REQUIRED` (code null or blank; note under 3 characters after trimming) → `REASON_INVALID` (code unknown, switched off, `R6`, or wrong kind: `request_changes` needs `fixable`; `reject` needs `reject` or `fraud`) · `INVALID_STATE` (status not `submitted` / `in_review` — the second of two reviewers lands here).
  The code is compared **as sent** (`' R1'` and `'r1'` are `REASON_INVALID`): send the value of the chosen option untouched. `approve`: the code is ignored and stored null; the note is optional and **is shown to the clipper** like every agency note.
  Effects: review row (caller, side `agency`); status → `approved` / `needs_changes` (sets `fix_deadline` = now + `fix_window_hours`; clears `review_started_*`) / `rejected`; audit `clip.approved` / `clip.changes_requested` / `clip.rejected` (before `{status}`, after `{status, reason_code}`); one notification to the clip's clipper, kind = the same three names, link `/clipper/clips/<id>`: «قُبل مقطعك» / "Your clip was accepted" · «مقطعك بحاجة لتعديل» / "Your clip needs a change" · «رُفض مقطعك» / "Your clip was rejected". No undo.
- `cmd_clip_client_review(p_clip uuid, p_decision review_decision, p_reason_code text default null, p_note text default null) returns void` — Args as above.
  `UNAUTHENTICATED` · `NOT_FOUND` (clip absent; caller neither a member of the campaign's **active** client nor agency staff) · `FORBIDDEN` (a member who is not `brand_owner` and has no `review_clips`; agency staff, even when also a member; anyone who takes or took part in the campaign as a clipper) · `CLIENT_REVIEW_OFF` (campaign's `client_can_review` false) · `VALIDATION_FAILED` detail `decision` (anything but `approve` / `reject`), no detail (note over 1000) · for `reject`: `REASON_REQUIRED` → `REASON_INVALID` (must be active, kind `reject`, not `R6`) · `INVALID_STATE` (status not `submitted` / `in_review`: the agency has decided, or the clip awaits its fix).
  Effects: review row (caller, side `brand`); **the clip's status never changes**; audit `clip.client_opinion` (after `{decision, reason_code}`); no notification. A later opinion in the same round replaces the earlier one (both rows stay).
- `cmd_clip_resubmit(p_clip uuid, p_note text default null) returns void` — Args `{ p_clip, p_note? }`. The clip's clipper.
  `UNAUTHENTICATED` · `NOT_FOUND` (absent or not theirs) · `CLIPPER_NOT_APPROVED` · `INVALID_STATE` (not `needs_changes`) · `FIX_WINDOW_CLOSED` (`fix_deadline <= now`, whether or not the task ran) · `VALIDATION_FAILED` (note over 1000).
  Effects: status → `in_review`; `resubmitted_at`, `resubmission_count + 1`, `resubmit_note` (blank → null), `review_started_*` and `fix_deadline` cleared; `submitted_at`, `url`, `terms_version` untouched. Allowed whatever the campaign's state and after leaving it. Audit `clip.resubmitted` (after `{status, resubmission_count}`); `clip.awaiting_opinion` to the client as on submission; nothing to the agency.
- `cmd_rejection_reason_save(p_code text, p_kind reason_kind, p_label_ar text, p_label_en text, p_active boolean, p_sort int) returns void` — all six required. ROLE(`campaign_manager`) · `VALIDATION_FAILED` detail `code` (not `^[A-Z][0-9]{1,2}$`), no detail (kind, active or sort null; a label over 120), detail `label_ar` / `label_en` (blank or under 3 characters) · `INVALID_STATE` detail `kind` (the kind of `R6`, or of a code some review row carries, would change), detail `active` (`R6` switched off). Upsert; audit `rejection_reason.saved` (entity `rejection_reasons`, no entity id; before = the old row or null, after = the new values). No screen in this module.
- `cmd_run_due_clips() returns int` — **`service_role` only** (call it from a named function of `lib/supabase/system.ts`). Runs `internal.clips_run_due()` and returns how many clips it closed.

`internal.clips_run_due() returns int`: every `needs_changes` clip with `fix_deadline <= now()`, whatever its campaign's state → review row (reviewer null, side `agency`, `reject`, `R6`, note = R6's Arabic label), status `rejected`, audit `clip.expired` (actor null), notification `clip.expired` «انتهت مهلة تعديل مقطعك» / "The time to fix your clip ran out", link `/clipper/clips/<id>`. A second run returns 0. A clip locked by a resubmission at that moment is passed over.

## Readers (signed-in, `stable security definer`; nobody outside the audience gets a row; `anon` cannot call them)
**None has a limit of its own** (unlike the two account readers): ask for a page with `.range()`; use `clip_counts` for totals. The generator types every column non-null: the nullable ones are named.

- `clip_review_queue(p_show text default 'waiting', p_campaign uuid default null, p_platform platform_t default null)` — Args `{ p_show?, p_campaign?, p_platform? }`. Audience: reviewer, campaign manager, owner (as they are now); every other caller: `[]`. Ordered `waiting_since` ascending, then id.
  `clip_id uuid, status clip_status, platform platform_t, url text, campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text` (nullable)`, clipper_name text` (display name)`, handle text, submitted_at timestamptz, waiting_since timestamptz, resubmission_count int, review_started_at timestamptz` (nullable)`, review_started_by_name text` (nullable; full name)`, review_started_by_me boolean, fix_deadline timestamptz` (nullable)`, decided_at timestamptz` (nullable)`, client_can_review boolean, opinion review_decision` (nullable)`, reason_code text` (nullable).
- `clip_detail(p_clip uuid) returns jsonb` — `Json`; **null** for everyone outside the two audiences (the client included, finance and community too) and for an unknown id. Timestamps are ISO strings.
  Common keys: `audience` (`'agency'` | `'clipper'`) · `clip` `{ id, status, platform, url, submitted_at, resubmitted_at|null, resubmission_count, fix_deadline|null, decided_at|null, terms_version, is_demo }` · `campaign` `{ id, title_ar, title_en|null, status, platforms[] }` · `account` `{ id, platform, handle, profile_url }` · `instructions` `{ campaign_id, version, body_ar, body_en|null, requirements, change_note|null, published_at }` (the clip's own version; never the commercial terms) · `resubmit_note` (string|null) · `rounds`: review rows oldest first, each `{ at, side, decision, reason_code|null, reason_label_ar|null, reason_label_en|null, note|null, by_name|null, by_system }` with `side` = `'agency'` | `'brand'` | `'system'` (`'system'` and `by_system` true for the expiry row).
  **`audience: 'clipper'`** (the clip's clipper, in any standing): `rounds` holds only `agency` / `system` rows, `by_name` always null; plus `fix_window_hours` (int) and `can_resubmit` (boolean: `needs_changes`, deadline ahead, clipper approved). No other key.
  **`audience: 'agency'`** (reviewer, campaign manager, owner): every row, `by_name` = the writer's full name (the client's people included); `campaign` also has `code`, `client_can_review`; `account` also `verified_at|null`; plus `clipper` `{ id, display_name, status }`, `link_named_account` (boolean), `review_started_at|null`, `review_started_by_name|null`, `review_started_by_me`, `opinion|null`.
- `clipper_clips(p_show text default 'all', p_campaign uuid default null)` — Args `{ p_show?, p_campaign? }`. The caller's own clips, in any clipper standing, also of cancelled campaigns. Ordered `submitted_at` descending.
  `clip_id, status, platform, url, handle, campaign_id, campaign_title_ar, campaign_title_en` (nullable)`, submitted_at, waiting_since, fix_deadline` (nullable)`, decided_at` (nullable)`, reason_code` (nullable).
- `brand_clips(p_org uuid, p_show text default 'all', p_campaign uuid default null)` — Args `{ p_org, p_show?, p_campaign? }`. Members of that client while it is active (any member; no permission needed to read); `[]` otherwise. Ordered `waiting_since` descending.
  `clip_id, status, platform, url, handle` (the visible handle: all there is of the clipper)`, campaign_id, campaign_title_ar, campaign_title_en` (nullable)`, client_can_review boolean, submitted_at, waiting_since, decided_at` (nullable)`, reason_code` (nullable)`, opinion review_decision` (nullable)`, awaiting_opinion boolean` (= `client_can_review` and status `submitted` / `in_review` and `opinion` null). `p_show = 'awaiting'` filters on it. No note, no account id, no person.
- `clip_counts(p_side text, p_campaign uuid default null, p_org uuid default null) returns jsonb` — Args `{ p_side, p_campaign?, p_org? }`. `{ total, waiting, needs_changes, approved, rejected, awaiting_opinion }` (numbers; `suspended` / `reversed` only in `total`; `awaiting_opinion` 0 except for `brand`), or **null** when the caller is not on that side: `'agency'` any agency role · `'brand'` a member of at least one active client (null too when `p_org` is given and is not one of theirs) — clips of their clients · `'clipper'` has a clipper profile — own clips. `p_campaign` and `p_org` narrow on every side. Any other side → null.

## Who decides, who reads (as tested)
| | start / decide | opinion | resubmit | queue · detail(agency) | detail(clipper) · clipper_clips | brand_clips |
|---|---|---|---|---|---|---|
| reviewer, campaign manager, owner (second step) | yes | `FORBIDDEN` | `NOT_FOUND` | yes | – | `[]` |
| finance, community | `FORBIDDEN` | `FORBIDDEN` | `NOT_FOUND` | `[]` · null | – | `[]` |
| client owner, member with `review_clips` | `NOT_FOUND` | yes | `NOT_FOUND` | `[]` · null | – | yes |
| other member of the client | `NOT_FOUND` | `FORBIDDEN` | `NOT_FOUND` | `[]` · null | – | yes |
| the clip's clipper | `NOT_FOUND` | `NOT_FOUND` | yes (approved only) | `[]` | yes, in any standing | `[]` |
| another clipper, another client, an applicant | `NOT_FOUND` | `NOT_FOUND` | `NOT_FOUND` | `[]` · null | null · own only | `[]` |
Everything is asked of the membership and role as they are now: a reviewer who left the agency, a member removed from the client, and every member of a client on hold get `NOT_FOUND` / `[]` / null.

## Differences from Part D0 of the brief (each with its reason)
9. Policy `clip_reviews_read`: agency only (lead-notes, point 2), not "client members as today, the clipper only agency rows".
10. No `limit` inside the four list readers (the brief: the application pages with ranges); `clip_detail` is `plpgsql`, not `sql` (two audiences are clearer as branches).
11. A reason code is compared as sent, never trimmed or upper-cased (lean rule: never guess what a person typed). `VALIDATION_FAILED` carries detail `decision` / `code` / `label_ar` / `label_en`; `INVALID_STATE` of `cmd_rejection_reason_save` carries `kind` / `active`.
12. Labels of a reason must be at least 3 characters (R6's label is the note of an expired clip, and the table requires 3).
13. `clips_run_due` locks the counters' rows of everything it will close before closing the first clip (a run over several clips could otherwise wait in a circle with a decision on one of them); helpers `internal.clip_opinion`, `clip_reason`, `clip_show_statuses`, `clip_reason_for` added (granted to nobody).
14. `clip_counts`: `p_org` narrows on every side, and a `brand` call naming a client that is not the caller's is null.
15. Test files: `clip-review.test.ts` (as assigned); in `clip-submission.test.ts` one assertion ("nothing goes to the agency or the clipper for a submitted clip") is now scoped to the test world's people, because this half's two-session tests commit decision notifications while that file runs.
16. Not enforced, as the brief has it: `review_started_*` is kept after an acceptance or a rejection (cleared on a change request and on resubmission).

## For the application's engineers
- Reason lists (P37) come from the table `rejection_reasons` (readable by every signed-in person): change request = active `fixable`; rejection = active `reject` + `fraud` without `R6`; the client's rejection = active `reject` without `R6`. The database refuses anything else.
- The client reads **only** through `brand_clips` and `clip_counts('brand', …)`; there is no client page for one clip (`clip_detail` is null for a client).
- `clips.clipper_id` and `clips.social_account_id` are still directly readable by the client's members as ids (Module 1's grant; they resolve to nothing a client can read). Flagged to the lead: closing it would move every direct read of `clips` to readers.
- `runDueClips` in `lib/supabase/system.ts` → `cmd_run_due_clips()`; put it beside the campaigns' task in `upkeep()`.
