# What is already built in this module (reports of the finished slices)

Read all of it: the notes "for other slices" are addressed to you. Where a note and the brief
differ, the note describes what really exists in the tree.

## D0a — Module 5 database, first half: links, submission, social accounts — finished

Migration 0018 is written and applies on both databases; everything D0a owns is built and all allowed checks pass (database 948, stack 1,739, typecheck, lint, conventions).

Built: the D0.1 columns, indexes, R7, settings; internal parse_clip_url, clip_canonical_url, clean_handle, social_profile_url, social_account_state, clips_guard (+trigger), clip_transition, clip_stats_refresh, notify_awaiting_opinion; five commands; two readers; the complete grant block at the end of 0018.

Tests: /home/user/nn/platform/supabase/tests/clip-submission.test.ts holds 38, named by rule. Per command/reader:
- cmd_clip_submit 17 (14 of its own + 3 two-session)
- cmd_social_account_add 5 (2 two-session)
- cmd_social_account_verify 4 (1 two-session)
- cmd_social_account_request_check 2
- cmd_social_account_remove 1
- my_social_accounts 3
- social_accounts_queue 2
- internal: parser 2 (+3 through the command), canonical address 1, handles 1, guard 2, clip_transition 1, awaiting-opinion 1, settings 1
- access matrix: 7 new names in callable, 6 new hidden columns (plain PG and through the Data API)

Lead's demands:
- Guard arrows checked word for word against BR-3: two groups of the brief's arrows are left out (see deviations).
- /home/user/nn/platform/supabase/tests/clip-links.ts: 150 rows (L1–L57 as ground §4.4, plus 93), 10 clips, every platform with at least 7 equivalent forms, 76 refusals each with its reason.
- Duplicate rule: every ordered pair of equivalent forms is refused (over 800 pairs); 20 clippers in two campaigns sending equivalent forms together leave exactly one clip; a six-fold double click leaves one, the rest answer `own`.
- One mutation check: with the row lock taken out of cmd_social_account_verify the two-session test fails; restored.

Forms I am unsure of (written from knowledge, not checked online): TikTok `player/v1/` and `share/video/`, id 15–20 digits; Instagram code 8–40; Snapchat `@user/spotlight/`, id 16–128, `t.snapchat.com` and `/t/`; `www.youtube-nocookie.com`; X `/video|photo/1–4`.

Found wrong in the brief: the guard arrows (below). Its "⚠ check" on R7's sort is fine: 95 sits between R6 (90) and X1 (100), asserted.

Memory: no notes existed; nothing here came from memory.

**For other slices:**

- Contract: <scratch>/m5/d0-contract.md — signatures, ordered refusal codes, row shapes with nullability, exact parser rules, guard arrows, grants.
- Every loader: `select *` on clips through the Data API is now refused whole (42501). Name the columns or use a reader. A column a later migration adds to clips is readable by nobody until that migration grants it.
- D0b: move the whole grant block to the end of 0019 and delete it from 0018.
- D0b: change status only through internal.clip_transition; set review_started_* and resubmit* in your own update.
- D0b: review_started_by (as a name, to staff) and resubmit_note (to staff and the clip's clipper) leave the table only through your readers.
- The TypeScript link reader must give the database's answer for every row of clip-links.ts; row L139 has a null input and is marked sqlOnly.
- BR-1.3 (triggers of migration 0010) already keeps staff and clippers apart, so nobody checks their own account or reviews their own clip; no extra guard was added.
- The two-session tests commit for real; they cancel their campaigns and delete their agency memberships afterwards, but their people, accounts and clips stay in clipmode_test until the next reset.
- `npx supabase db reset` and `npm run db:types` made the Supabase CLI try its own telemetry host; the proxy refused it. Nothing of the project was sent by me.

**Deviations from the brief:**

- Guard arrows left out because BR-3 does not draw them: submitted → needs_changes / approved / rejected, and approved → reversed. clip_transition writes in_review first, in the same call, so a decision on an unopened clip still works.
- Column-level grants, stricter than the brief: on clips, review_started_by and resubmit_note are not directly readable; on social_accounts, verified_by (granted by Module 1) is revoked and the three new columns are not granted. Reason: a policy filters rows, not columns, and a clipper or client would otherwise read the reviewer's identity straight from the table.
- Because of that, tests/stack/direct-api.test.ts (not in my file list) got `select=id` in three reads of clips; the assertions on visible rows are unchanged.
- decided_at is kept, not nulled, when a clip becomes suspended or reversed.
- clip_transition takes the row lock itself instead of relying on the caller.
- Added internal.require_approved_clipper(); VALIDATION_FAILED of cmd_social_account_add names the field in its detail; two advisory locks (per clipper on add, per campaign on the awaiting-opinion notification).
- Host www.youtube-nocookie.com accepted next to youtube-nocookie.com; link rows carry `handle`, refusals carry `why`.
- Test file is named clip-submission.test.ts as assigned, not clips.test.ts as ground §7.1 says.

# Notes from the lead


## The tree you start from (Module 4, closed)

- Last migration: `20261222001700_campaign_screens.sql`; it ends with the complete revoke/grant block.
- Tests on the closing tree: unit 531, database 904, stack 1,727, browser 61 passed (6 opt-in skipped).
- Changes made at Module 4's close by its security pass, which differ from older papers
  (`m4/db-api.md`, `m4/d0-contract.md` were written before them):
  - `cmd_campaign_add_asset` requires and consumes the caller's upload ticket (`UPLOAD_NOT_FOUND` when
    it is gone); a storage path is registered once, ever.
  - No policy lets a signed-in person read `storage.objects` of the campaign bucket; downloads are signed
    by the server (`signDownload` in `lib/supabase/system.ts`) only after `cmd_file_open` has answered.
  - For a campaign file, having uploaded it grants nothing (`files_read`, `cmd_file_open`).
  - `lib/money.ts`: a comma or a space in a typed amount is accepted only as thousands grouping.

## After D0a (the lead's checks and rulings)

- `npm run verify` exit 0 on D0a's tree (unit 531, database 948, build); the whole browser suite passes.
- Rulings on D0a's deviations, all accepted: the guard has only BR-3's arrows (a decision on an unopened
  clip passes through `in_review` inside `clip_transition`); column-level grants on `clips` and
  `social_accounts` (nobody outside the agency reads who checked an account or opened a clip, not even as
  an id) — therefore **never `select *` on `clips`**: name the columns or use a reader; `decided_at` is kept
  on suspension and reversal.
- A browser test of Module 2 was racy (`mfa.spec.ts`: a navigation right after the sign-out click). The
  fixtures now have `signOut(page)`, which waits for the sign-in page. **Use it; never click sign-out and
  navigate at once.**

