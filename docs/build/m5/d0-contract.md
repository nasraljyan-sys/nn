# D0 contract — database of Module 5 (code against this file)

**Part 1 (D0a): links, submission, social accounts.** Migration NEW `20261222001800_clip_submission.sql`. Part 2 (D0b: review, resubmission, expiry, the readers of clips) is appended below by its engineer.
Types regenerated in `lib/supabase/database.types.ts` (the generator types every column of a function's table as non-null; treat the columns marked "nullable" below as nullable).
A refused command reaches supabase-js as `error.message === '<CODE>'` (P0001) with `error.details` = the detail; a missing grant as `error.code === '42501'`. "Signed-in" = role `authenticated`; "valid session" = `authz.uid()` not null. `anon` can call nothing below.

## Schema
- `clips` + `resubmitted_at timestamptz` (null), `resubmission_count int not null default 0`, `resubmit_note text` (null), `review_started_by uuid` (null) → `profiles`, `review_started_at timestamptz` (null), `link_named_account boolean not null default false` (did the pasted address carry the account's handle — a hint for the reviewer, never a proof). Indexes `clips_status_submitted (status, submitted_at)`, `clips_fix_due (fix_deadline) where status = 'needs_changes'`.
- `social_accounts` + `check_requested_at`, `checked_at` (timestamptz, null), `check_note text` (null). Index `social_accounts_waiting`.
- `rejection_reasons`: `R7`, kind `reject`, «منشور من غير الحساب الموثَّق» / "Not published from the verified account", active, sort 95 (between R6 = 90 and X1 = 100).
- `settings`: `social_account_claim_hours` 72 · `social_accounts_max` 10 · `rate_limits.social_account_add` `{max 10, window_minutes 1440}` · `rate_limits.clip_submit_attempt` `{max 120, window_minutes 60}` (for the server action's `countAttempt`; the database does not use it) · existing `rate_limits.clip_submit` 30/60 and `fix_window_hours` 72 are used.

## What is read directly (CHANGED — read this before writing a loader)
- `clips`: the table grant to `authenticated` is now a **list of columns**: every column except `review_started_by` and `resubmit_note`. Consequences: `select=*` / `.select('*')` / `.select()` on `clips` through the Data API is refused whole (42501) — always name columns; a column added to `clips` by a later migration is readable by nobody until that migration grants it; the two hidden columns come only from D0b's readers, to the people they are for. Row visibility (policy `clips_read`) is unchanged.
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
| youtube | `www.`, `m.`, `music.` + `youtube.com`, `youtube.com`, `www.youtube-nocookie.com`, `youtube-nocookie.com`; `youtu.be` (only `ID`) | `shorts|embed|live|v|e/ID` · `watch` with the query parameter `v=ID` written exactly once (name in lower case; parameters split on `&`) | exactly 11 of `[A-Za-z0-9_-]` |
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
The complete revoke/grant block is at the end of 0018, extended under `-- clips and social accounts` with the five commands and two readers above (to `authenticated`). **D0b moves the whole block to the end of 0019 and deletes it from 0018.** `access-matrix.ts` `callable.authenticated` holds the seven names.

## Differences from Part D0 of the brief (each with its reason)
1. Guard arrows `submitted → decision` and `approved → reversed` left out (BR-3 has neither); `clip_transition` passes through `in_review`.
2. Column grants on `clips` (hides `review_started_by`, `resubmit_note`) and `social_accounts` (`verified_by` revoked; three new columns not granted): a policy filters rows, not columns, and the rule is that no clipper or client learns the reviewer's identity by reading the table directly.
3. `decided_at` is kept, not nulled, on `suspended` / `reversed` (the moment of the decision stays known; Module 6 decides what it needs).
4. `clip_transition` takes the row lock itself (the brief: "the caller holds it") — harmless to a caller that already holds it.
5. `VALIDATION_FAILED` of `cmd_social_account_add` carries a detail naming the field. Two advisory locks (per clipper on add, per campaign on the awaiting-opinion notification) keep a limit and a "once" true for two sessions.
6. Host `www.youtube-nocookie.com` accepted next to `youtube-nocookie.com`; link rows carry `handle` and refusals a `why`.
7. Helper `internal.require_approved_clipper()` added.
8. Outside the slice's files: three reads of `clips` in `tests/stack/direct-api.test.ts` name a column (`select=id`), because of 2.

## For D0b
- Use `internal.clip_transition`, `clip_stats_refresh`, `notify_awaiting_opinion`, `require_approved_clipper`; set `review_started_*` / `resubmit*` in your own update (the guard lets a status-keeping update pass).
- `clip_detail` / `clip_review_queue` are the only way `review_started_by` (as a name, to staff) and `resubmit_note` (to staff and the clip's clipper) leave the table.
- BR-1.3 (triggers of migration 0010) already keeps staff and clippers apart: nobody can check their own account or review their own clip.
- Tests of this half: `supabase/tests/clip-submission.test.ts` (38). R7 is seeded and asserted; rejecting with it is yours.
