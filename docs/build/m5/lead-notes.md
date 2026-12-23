# Module 5 (clip review) — lead decisions

Ground map: `<scratch>/m5/ground.md` (568 lines; its §6 lists open points O1–O21).
These decisions are PROVISIONAL (CLAUDE.md D12): they are recorded in PROGRESS.md for the owner and are not
approved decisions. BUSINESS-RULES.md stays the reference.

## Decisions on the open points

| # | Decision |
|---|---|
| O1 | (a) "Start review" is a soft claim: `submitted → in_review`, shows who is on it, blocks nobody; a decision is accepted from both states. |
| O2 | (a) `TERMS_OUTDATED`: the clipper accepts the current instructions version first (the existing join command records it), then submits. |
| O3 | (a) A short link whose id cannot be read from its text is refused with its own sentence asking for the full address. The server never opens a submitted link (SECURITY-PLAN §3.4). `youtu.be` and `instagr.am` carry the id and are accepted. Resolving short links is left to an official adapter (Module 11). |
| O4 | (b) The unique index stays; an unverified claim on a handle lapses after `social_account_claim_hours` (setting, proposed 72) and may then be taken over, only when no clip uses the row. |
| O5 | Reviewer and campaign manager (and the owner) review; the navigation entry gains `campaign_manager`. |
| O6 | The agency never waits for the client's opinion; the opinion never changes the clip's state; it can be given only until the agency decides; both are recorded and the queue shows the opinion. |
| O7 | Clippers do not read the client's opinion rows (policy), and no screen shows a reviewer's name to a clipper or client. |
| O8 | A rejected clip keeps its key (BR-3.2 is system-wide; an appeal may revive it). Known limit, reported. |
| O9 | Clips of a campaign cancelled while running are still reviewed; the expiry task still runs for them. |
| O10 | A suspended clipper cannot resubmit; the fix window keeps running. Reported as a known harshness for the owner. |
| O11 | Wrong state = `INVALID_STATE`, as Module 4's commands (the table guard raises `INVALID_TRANSITION`). |
| O12 | No undo of approve/reject: approved leaves only by suspension/reversal (Module 6), rejected only by appeal (Modules 7/8). |
| O13 | "Same social account" for staff (BR-1.3) cannot be enforced (staff handles are not stored): reported, not built. |
| O14 | No idempotency key on clip commands: the link itself is the key; `CLIP_DUPLICATE` with detail `own` tells a double click from a real duplicate. |
| O15 | Linking an account needs a ticked consent; the audit row of `social_account.added` carries the moment and the text version. The consent text is a legal draft. |
| O16 | New navigation entry `accounts` in the agency panel for reviewer + community (+ owner): the manual verification queue. |
| O17 | Handles are normalised per platform (leading `@` stripped, a pasted profile address accepted); the database is the authority. |
| O18 | All five platforms the schema supports; the campaign's own platform list decides what it takes. |
| O19 | A changed handle is a new account with a new check; no edit command. |
| O20 | A pause between opening the form and submitting is refused with `SUBMISSIONS_CLOSED`; the form keeps the link. |
| O21 | Module 5 builds working screens without view or reward numbers ("no reading yet"); Module 7 adds numbers and the appeal. |

## Further lead rules for this module

- The platform, the clip id and the canonical address are extracted **inside the database command** by one
  immutable SQL function; the application never passes an id. A unit-testable TypeScript twin may exist only for
  instant feedback in the form and must be tested against the same list of links as the SQL function.
- The rate limit of submissions is enforced by the command itself (a direct call must meet it too).
- One internal transition function for clip states, where Module 6 will attach reserve / release / accrue.
- New reason code R7 "not published from the verified account"; R6 can never be chosen by hand.
- `clip_reviews.reviewer_id` becomes nullable only for the automatic R6 rejection (new migration; earlier
  migrations are never edited).
- No view number, no reward amount and no thumbnail of a real clip anywhere in this module.
- Links to a clip open in a new tab with `rel="noopener noreferrer"`; nothing is embedded or fetched.
- Notifications are written as rows (clipper: every decision and expiry; client: clips awaiting an opinion, at
  most one unread per campaign and person); the inbox is Module 10.
- The expiry task follows Module 4's scheduler pattern (pg_cron where available, and the same application
  `upkeep` trigger as campaigns until a scheduler exists).

## Decisions taken after the draft brief (they override it where they differ)

The draft is `brief-draft.md` in this folder; its Part D0 is the database specification. PROVISIONAL like the rest.

1. **The database slice is built in two halves, one engineer after the other, each verified and committed.**
   - **D0a — links, submission, accounts** → `supabase/migrations/20261222001800_clip_submission.sql`:
     every column, constraint, index, seed and setting of D0.1 *except* the `clip_reviews` changes, the policy
     `clip_reviews_read` and the scheduled job; the internal functions `parse_clip_url`, `clip_canonical_url`,
     `clean_handle`, `social_profile_url`, `social_account_state`, `clip_transition`, `clip_stats_refresh`,
     `clips_guard` (with its trigger) and `notify_awaiting_opinion`; the commands `cmd_clip_submit`,
     `cmd_social_account_add`, `cmd_social_account_request_check`, `cmd_social_account_verify`,
     `cmd_social_account_remove`; the readers `my_social_accounts` and `social_accounts_queue`; the shared link
     list `supabase/tests/clip-links.ts`; the tests of those parts (ground §7.1: links and duplicates in all their
     forms, submission and its refusals in order, the concurrency test of equivalent forms, the guard's arrows and
     frozen columns, accounts and claims); the access-matrix lines; the complete revoke/grant block at the end.
   - **D0b — review, expiry, readers** → `supabase/migrations/20261222001900_clip_review.sql`: the
     `clip_reviews` changes and the policy (point 2 below); `clips_run_due` and the scheduled job; the commands
     `cmd_clip_resubmit`, `cmd_clip_start_review`, `cmd_clip_review`, `cmd_clip_client_review`,
     `cmd_rejection_reason_save`, `cmd_run_due_clips`; the readers `clip_review_queue`, `clip_detail`,
     `clipper_clips`, `brand_clips`, `clip_counts`; their tests, with the two-reviewers and expiry-against-
     resubmission concurrency tests and `SETTLE_BLOCKED` through a clip submitted by the real command; the
     regenerated types; the contract file `d0-contract.md` for both halves. The revoke/grant block stands once,
     complete, at the end of this last migration: D0b removes the copy D0a left at the end of 001800 (a module's
     own migrations may be corrected in place until its report is committed).
2. **`clip_reviews` is read directly by agency staff only.** The clipper and the client's members read reviews
   through the column-safe readers (`clip_detail`, `clipper_clips`, `brand_clips`), which give no reviewer id and
   no name, and give the client no note written to the clipper. The policy `clip_reviews_read` is recreated so;
   the access matrix follows. This narrows what Module 1's matrix allowed (it is the safe direction) and is
   reported to the owner.
3. **The repository stays green on every commit.** The menu entries of the new sections are marked built only by
   the integration slice, when every page exists; the slice that first builds a page some existing browser check
   expects to be "not built" moves that check in the same change. The brief's reviewer checks
   `tests/e2e/site.spec.ts` and `quality.spec.ts` and writes the exact rule into the brief.
4. The submission limit as the draft has it (P23) is accepted: the command counts accepted clips, the server
   action counts attempts. Known limit: a direct call that is refused is not counted.
5. The arrows of `clips_guard` are checked word for word against BR-3 in `docs/specs/BUSINESS-RULES.md` by the
   engineer of D0a before they are written; an arrow the rules do not have is left out and said in the contract.
6. Handle rule, claim lapse, verification code and notification kinds as the draft has them (P29–P31, P27).
