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

## D0b — Module 5 database, second half: review, client opinion, expiry, readers — finished

Migration 0019 is written and applies on both the test database and the local stack; all required checks pass. Nothing is committed. Memory held no notes.

Tests are in clip-review.test.ts (21). Counts per command or reader are the tests that prove it; some tests cover two.
- cmd_clip_review: 4 — the three decisions from submitted and in_review (one review row, one audit row, one notification to the clipper only, counters follow); reason refusals; who may call; two reviewers at the same moment.
- cmd_clip_start_review: 2 — soft claim (taken once, blocks nobody, cleared on a new round); who may call.
- cmd_clip_resubmit: 4 — deadline from the setting, first submission, address and instructions version kept; refusals (deadline passed before the task ran, not theirs, suspended, wrong state, long note); two two-session tests.
- cmd_clip_client_review: 2 — who may give an opinion, CLIENT_REVIEW_OFF, validation, status never changes, nothing left after losing the permission, the membership or the client's standing; the agency's decision stands, both rows kept, opinion resets per round.
- internal.clips_run_due and cmd_run_due_clips (service_role only): 4 — R6 with no reviewer, clipper told, second run returns 0, completed and cancelled campaigns; the table refuses any other row without a reviewer; expiry against resubmission in two sessions (12 clips; last run 5 resubmitted, 7 expired, each exactly once); a held clip is not undone and a clip the task holds is not resubmitted.
- cmd_rejection_reason_save: 1 — manager and owner only; R6 and a kind in use are kept.
- BR-3.8 review after pause, closing, completion and cancellation, and a fix from a clipper who left: 1. BR-2.8 SETTLE_BLOCKED through the real submit command: 1.
- Readers: clip_review_queue 1, clip_detail 1, clipper_clips 1, brand_clips 1, clip_counts 2 (inside the clipper and client tests), direct read of clip_reviews 1 plus its access-matrix line.

Mutation check: with the row lock taken out of cmd_clip_review the two-reviewers test fails; the lock is restored. On the local stack cron.job holds exactly one clipmode-clips-due; scheduling it again still leaves one.

Wrong or unclear in the brief:
- "Settles once every clip is decided" is not quite true. A clip accepted moments ago still blocks settlement with earning_window (Module 4's rule). The test shows clips_in_review disappearing once all are decided or expired, then moves submitted_at back 40 days before the settle succeeds.
- Part D0 gives the client and the clipper a direct read of clip_reviews; lead-notes point 2 says staff only. I followed the lead notes.
- Part D0 asks for clip_detail as an sql function; it is plpgsql.

**For other slices:**

- Code against <scratch>/m5/d0-contract.md: Part 2 holds signatures, ordered refusal codes, row shapes with nullability, audit actions, notification kinds and links, and the who-may-do-what table. Part 1's Grants section is corrected: the block is at the end of 0019.
- .from('clip_reviews') returns [] for clients and clippers (no error). Use clip_detail, clipper_clips, brand_clips.
- clip_detail returns null for a client: there is no client page for a single clip. The client reads only brand_clips and clip_counts('brand', ...).
- Never select * on clips: review_started_by and resubmit_note have no column grant. They come only from clip_review_queue and clip_detail.
- The generator types every reader column as non-null; the contract names the nullable ones (campaign_title_en, review_started_*, fix_deadline, decided_at, opinion, reason_code).
- Send reason codes untouched from the chosen option. Change request = active fixable; rejection = active reject + fraud without R6; client's rejection = active reject without R6.
- An acceptance note is optional and is shown to the clipper like every agency note.
- reason_code in the lists is the latest agency row's code: a resubmitted clip back in review still shows its earlier F-code until the next decision.
- Add runDueClips to lib/supabase/system.ts calling cmd_run_due_clips() (service_role only) and put it in upkeep() beside the campaigns task; the plain test database has no pg_cron.
- Test world: clip X now has a brand 'approve' opinion row; readers show opinion = 'approve' for it.
- Database tests that count rows across the whole database will break: the two-session tests of both Module 5 files commit clips, reviews and notifications. Scope counts to the world's ids.
- Module 6: a completed campaign with a freshly accepted clip stays SETTLE_BLOCKED on earning_window after every clip is decided.

**Deviations from the brief:**

- clip_reviews direct read is agency staff only (lead-notes point 2), not Part D0's 'client members as today, the clipper its agency rows'. Clippers and clients read decisions through the readers.
- clip_detail is plpgsql, not sql: two audiences read more clearly as branches.
- The four list readers have no limit inside; the application pages with ranges and uses clip_counts for totals.
- A reason code is compared exactly as sent, never trimmed or upper-cased (rule: never guess what a person typed). ' R1' and 'r1' are REASON_INVALID.
- cmd_rejection_reason_save requires labels of at least 3 characters: R6's label becomes the note of an expired clip and the table requires 3. VALIDATION_FAILED carries detail decision/code/label_ar/label_en; INVALID_STATE carries kind/active.
- clips_run_due locks the counter rows of everything it will close, in order, before closing the first clip, to avoid a deadlock with single-clip commands.
- Added internal helpers clip_opinion, clip_reason, clip_show_statuses, clip_reason_for (granted to nobody).
- clip_counts: p_org and p_campaign narrow on every side; a brand call naming a client that is not the caller's returns null.
- review_started_by/at stay on the row after an acceptance or rejection; they are cleared on a change request and on resubmission.
- 0018: only the closing revoke/grant block was removed and 3 header comment lines reworded. No functional change and no defect found in it.
- clip-submission.test.ts (D0a's file): one assertion ('nothing goes to the agency or the clipper for a submitted clip') now counts only the test world's people, because my two-session tests commit decision notifications while that file runs. Not weakened for the world it tests.
- world.ts: clip X gains one brand opinion row, so the access-matrix line for clip_reviews is labelled by clip and side.

## F1a — server layer, pure part — finished

The pure part of Module 5's server layer is built and uncommitted in the working tree.

What exists now:
- 15 new error codes, plus exact sentences for the four codes whose detail is known.
- The input schemas for clips and social accounts.
- lib/clips/{vocabulary,types,tones,narrow,offers,link,time}.ts.
- The clips texts in both languages, the five empty text sections and the regenerated index.
- The navigation change (no new entry marked built) and eight unit test files, five new and three changed.

The TypeScript link reader gives the database's expected answer for all 149 rows of clip-links.ts that it can be handed. Typecheck, lint, conventions and the whole unit suite pass. Memory held no notes; nothing here comes from it.

**For other slices:**

- F1b: the schemas answer camelCase names. clipSubmitInput { campaignId, accountId, url }; clipResubmitInput { clipId, note }; clipDecisionInput and clientOpinionInput { clipId, decision, reasonCode, note }; accountAddInput { platform, handle }; accountIdInput { accountId }; accountCheckInput { accountId, verified, note }.
- F1b: settled() already carries detail, retryAfterSeconds and fields of a refused command through failureOf; nothing to add. submittedOf reads the answer of cmd_clip_submit.
- F1b: use the functions of lib/clips/narrow.ts on every row (null means unreadable or no access). clipDetailOf(null) is null.
- F2 and all screens: useFormMessages (and so useAnswer) picks the exact sentence of a known detail by itself. sentenceKeyOf(failure) is there for code that reads the errors texts directly.
- F2: opinionTone has the key none for a null opinion.
- U1: readClipLink is for the hint only. fieldOfCode(code) names the field to mark. The sentence of a hint is errors[reading.problem].
- U1: clipperClipView(detail, now) takes the clipper's detail. submitStandingOf(row, standing, now) needs starts_at too, which clipper_campaigns has.
- U3: ReasonDialog posts reason, whose shared sentence says 3 to 1,000 characters, but a check note may hold at most 500 (as in the database). Say "at most 500" in the dialog's reasonHint.
- U3: the limit on adding accounts is per day, so RATE_LIMITED can say up to 1440 minutes.
- IT: set built: true on admin/review, admin/accounts, brand/clips, clipper/clips and clipper/accounts. panel-nav.test.ts needs no change for that.
- Module 6: suspend and reinstate review rows are left out of a clip's rounds until reviewDecisions in lib/clips/vocabulary.ts (and the texts under clips.decision and clips.decided) gain them. clips.status already covers suspended and reversed.

**Deviations from the brief:**

- The agency entry accounts was added to the menu without built: true. Reviewer, community and owner now see one more item that opens the planned page, and a campaign manager now sees review. U3 needs the entry for its page titles, because panelMetadata looks the section up in the menu.
- failureOf also answers fields: { handle | platform: 'INVALID' } when the database refuses with VALIDATION_FAILED and one of those two words as detail (cmd_social_account_add only). Otherwise a pasted address that is not a profile would leave no field marked. Any other detail is still dropped.
- Beyond the brief's list: vocabulary.ts exports reasonKinds; types.ts exports LinkProblem and Submitted; offers.ts exports clipperClipViews, ClipperClipView, AccountOffer, agencyClipOfferNames and AgencyClipOffer; errors.ts exports the type Refusal.
- The reason code is matched exactly as posted, not trimmed: ' R1' and 'r1' name reason_code as wrong, as the contract demands.
- panel-nav.test.ts: the two "planned" expectations moved to admin/views and brand/reports as the brief says, so they hold before and after the integration slice.
- The Arabic note sentences write 1,000 instead of the brief's 1000, as every other sentence does.

## F1b — server layer, the part that talks to the database — finished

All nine clip and account actions, the loaders, the clip-expiry run in `upkeep()` and the test world exist in the working tree, uncommitted. My two unit test files, typecheck, lint and conventions pass.

I ran one throwaway script against the local stack, then deleted it. It built all seven clip states through the real commands (the expired state also needs one SQL date change) and called every loader and action.
- Right persons: reviewer, the clip's clipper, client owner, and a client member who may only read.
- Wrong persons: another clipper, another client, finance. They got null, an empty page or a refusal.
- Refused submissions also count towards the attempt limit: three attempts gave three counted rows, two of them refused by the database.
- A loopback address was refused with `CLIP_LINK_UNSUPPORTED`. No code here opens a submitted address.

I found no defect in the database. Memory was not consulted; nothing here comes from it.

**For other slices:**

- U1, U2, U3, U4: actions are in lib/clips/actions.ts (submitClipAction, resubmitClipAction, startReviewAction, reviewClipAction, clientOpinionAction) and lib/clips/account-actions.ts (addAccountAction, requestCheckAction, removeAccountAction, checkAccountAction). Post the field names of lib/validation/clips.ts.
- Loaders in lib/clips/data.ts: reviewQueue, nextWaitingClip, reasonCodes, clipDetail, clipTitle, myClips, submitChoices, brandClips, clipCounts. In lib/clips/account-data.ts: myAccounts, accountsQueue. Check ids with isUuid first. clipDetail is read once per request, so the page and its tab title can both call it.
- U1: submitClipAction redirects to /clipper/clips/<id>?done=submitted itself; send the hidden `locale`. resubmitClipAction only answers ok: the page decides how to show done.
- U1: when submitChoices returns no campaigns, the clipper is in none now. A campaign cancelled while running is not listed either, because the clippers' view leaves it out.
- U2: call upkeep() (lib/campaigns/upkeep.ts) on both review pages. It now also closes clips whose time to fix has run out, at most once every five minutes per server process.
- U4: brandClips and clipCounts({ side: 'brand', orgId }) are all a client can read; clipDetail is null for a client.
- Everyone testing: clipAt(target, options) returns { clipId, campaignId, orgId, url, accountId, handle, people }. Pass `world` ({ campaignId, orgId, people }) to put several clips in one campaign; its clipper and their verified account are reused. For an opinion in a world you pass, that campaign needs client_can_review on.
- clipAt('expired') runs the real task, which closes every clip that is due, not only its own.
- R1: add a line to docs/specs/SECURITY-PLAN.md section 3.6 for runDueClips (cmd_run_due_clips; closes clips whose fix window ended, BR-3.6; the system's act, no person's) and mention tests/support/clip-world.ts in the developer guide.
- My script left its people, campaigns and clips in the shared local database.

**Deviations from the brief:**

- Only submitClipAction counts attempts in the server, as table B.3 says; the lead's note reads as if every action did. Adding an account is limited by the database alone (accepted ones only), and no attempt bucket exists for it.
- Unit tests follow the lean rule, not B.7. They cover the redirect target, the order count then command, the refusal at the limit, and the details kept. They use small stand-ins, because an action file cannot export a pure helper. No argument mappings are restated.
- submitChoices returns campaigns the clipper is in now (joined = true), so the standing not_joined never appears there. A campaign they left or were removed from is not listed. Running campaigns come first, because one call answers at most 200 rows.
- clip-world.ts goes beyond the brief: clipAt also takes `campaign` (anything campaignAt takes) and returns `handle`; sharedReviewer is exported; clipAt's `platform` is limited to tiktok or youtube, the two a world campaign accepts. verifiedAccount and sampleLink take all five.
- Within clip-world, the client's opinion for a resubmitted clip is given after the resubmission, so it counts in the current round.

## F2 — shared clip components — finished

All of the brief's shared clip components (C-1 to C-9) are built in /home/user/nn/platform/components/clips, plus ClipInstructions. Every one is shown with sample data in a new block at the end of /dev/components, in Arabic and English. Nothing is committed.

I looked at the gallery in Arabic at 390 and English at 1440 and fixed what I saw: links that wrap had lost their row gap, the waiting time broke across lines, and the sample history was illogical. The decision dialog was refused and then accepted through stand-in actions in both languages. It kept what was chosen and typed, put the refusal away when closed and reopened, and could not be left with Escape while sending.

Memory held no notes; nothing here comes from it.

**For other slices:**

- Edit outside my files: in components/campaigns/instructions-view.tsx the function VersionBody is now exported (one word added, no change in behaviour).
- U1, U2: do not pass `reasons` to ClipRounds. Show a clip's instructions with <ClipInstructions instructions={detail.instructions} locale={locale} />; it already contains the Fold.
- U1, U2, U4: DecisionDialog posts reason_code, review_note and the `hidden` fields, so put clip_id and decision in `hidden`. `cancel` is campaignParts.goBack. With reasons={[]} and noteRequired={false} it serves an acceptance with an optional note.
- Build DecisionDialog's reasons from reasonsFor(...), mapped to { code, label } in the reader's language.
- ClipRow: `title` and `meta` sit inside a <span>, so pass text, Handle, LocalText, TimeLeft or WaitedSince, never a <p> or <div>. Pass several chips as a fragment. Rows go in a <ul> inside a Card.
- Every component here except DecisionDialog is an async server component: pass them into client components as children or props, do not import them there.
- TimeLeft always prints the date with the time left. WaitedSince prints only the span, with the exact moment in its title.
- `outside` in components/clips/clip-link.tsx holds the target and rel for any other external anchor to a submitted address.
- ClipCountsList names the client's count awaiting_opinion and labels it 'Awaiting your opinion', so use it only on the client's side.
- IT, or any browser test on /dev/components: 'Accept the clip' and 'Request a change' now name more than one button there; scope the locator.

**Deviations from the brief:**

- ClipRounds has no `reasons` prop: each round already carries its reason's labels, so the prop would have been unused. Props are { rounds, audience, locale, empty }.
- ClipRounds words a client's row with clips.opinion.* ('Client would reject'), not clips.decided.*, because the client's word is an opinion and never a decision. For a system row it prints neither the reason nor the note, only 'Fix time ran out'.
- ClipInstructions { instructions, locale } was added instead of using InstructionsView, which always labels its version 'In force now'. That would be false for a clip submitted under an older version.
- One file outside my list: components/dev/clip-demo.tsx, a client file holding the dialog's stand-in actions, following the pattern of campaign-demo.tsx. The gallery is a server component and cannot hold them.
- ClipLink and Handle show an address that is not a plain http(s) address as text instead of a link.
- clipParts has no `dialog` or `counts` group: the dialog's words are passed in by the screens ('optional' comes from common), and the counts use clips.show.*. It has an `instructions` group instead.
- The gallery's sample links use example.com, so they lead to nobody's real clip or profile.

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

## After D0b (the lead's checks and rulings)

- `npm run verify` exit 0 on the tree with both migrations (unit 531, database 969, build). CI is green
  on the commit that carries D0a.
- Rulings on D0b's deviations, all accepted: `clip_reviews` is read directly by agency staff only;
  `clip_detail` returns null for a client (the client reads `brand_clips` and `clip_counts` only — there is
  no client page for a single clip); the four list readers have no limit inside (pages use ranges and
  `clip_counts`); a reason code is sent untouched from the chosen option.
- The database is complete for this module. The contract file `d0-contract.md` (both parts) is what the
  application is built against; where it and the brief differ, the contract and the migrations win.

