# Module 5 (clip review) — build brief: database, server layer, screens

Status: draft of 23 December 2026, written by reading (the ground map, the lead's decisions, Module 4's reports and the tree at `e831264` plus its uncommitted integration); nothing was run. Names of existing things were compared with the tree; a piece of Module 4 the references promise but the tree does not hold yet is marked ⚠. An engineer who finds a difference between this brief and the code follows the code and says so in the report.

How to read: every engineer reads **Part A** and **the section of their own slice**, then builds without asking the others. Names in Parts D0, B and C (files, functions, schemas, props, text keys) are contracts: use them exactly. If something you need is missing, build it inside your own files and say so; never edit a file of another slice.

References: `ground §n` = `<scratch>/m5/ground.md`; `lead-notes` beside it; `d0-contract` = `<scratch>/m5/d0-contract.md` (written by D0); `ui-kit §n`, `db-api §n`, `built` = `ui-kit.md`, `db-api.md`, `built-so-far.md` in `<scratch>/m4/`; `DG` = `platform/docs/DEVELOPER-GUIDE.md` (read it first). Paths are relative to `platform/` unless they start with `docs/`.

# Part A — common to every slice

## A.1 Scope

| Route | Slice | Guard (shows the page; the database decides every action) |
|---|---|---|
| `/clipper/clips`, `/clipper/clips/submit`, `/clipper/clips/[id]` | U1 | `requireClipper(path)`; the page handles the clipper's standing |
| `/admin/review`, `/admin/review/[id]` | U2 | `requireAgency(path, ['reviewer', 'campaign_manager'])` |
| `/clipper/accounts` | U3 | `requireClipper(path)` |
| `/admin/accounts` | U3 | `requireAgency(path, ['reviewer', 'community'])` |
| `/brand/clips` | U4 | `requireBrand(path)`; the opinion is offered only to the owner or a member with `review_clips` |
| changed, Module 4's pages: `/clipper/campaigns/[id]`, `/clipper/campaigns` (U1) · `/admin/campaigns/[id]` (U2) · `/brand/campaigns/[id]` (U4) | as named | unchanged |

No other route. The client has no page for one clip: its list carries everything. Every screen works in Arabic and English at 360 and 1440. An `[id]` that is not a uuid is a not-found before any query (`isUuid`, `lib/validation/campaigns.ts`).

**A clip on a screen is its link, its platform, its account and its state.** Nowhere in this module: a view number, a reward or any amount, a thumbnail of a real clip, an embedded player, a fetched preview. `ClipThumb` (the neutral 9:16 mark) is the only picture. An approved clip says "no view reading yet" (`clips.noReading`) to the clipper and nothing about views elsewhere.

**Not built here, and the hook left for it.**

| Later | Module | Hook |
|---|---|---|
| reserve, release, accrue; suspend, reinstate, reverse; closing submissions at the budget share | 6 | `internal.clip_transition` is the one place a clip changes state; the table guard already allows the later arrows; `submitted_at` is never reset |
| views, snapshots, audience proof (codes F3 and R5 are selectable, nothing more) | 6 | – |
| duplicate-link and shared-account signals as fraud flags | 6 | a refusal rolls back, so nothing is recorded; said in the report |
| numbers on the clipper's and the client's clip pages; the appeal | 7, 8 | `decided_at` and the deciding review row are kept; the rejected clip's page says an appeal comes later (`LaterNote`) |
| reason-code screen, average decision time, the clipper's file | 8 | `cmd_rejection_reason_save` exists (no screen); `clip_reviews.at`, `clips.submitted_at` |
| "who approved this clip" for dual control | 9 | the latest agency `approve` row names its `reviewer_id` |
| notification inbox | 10 | rows are written; no screen reads them |
| OAuth verification; resolving short links through an official adapter | 11 | `verification_t` has `oauth`; short links are refused with their own sentence |

## A.2 Decisions

**Settled by the lead (do not reopen).** S1 guards only show; every command checks the caller in the database. S2 the platform, the clip's id and the stored address are produced **inside** `cmd_clip_submit` by `internal.parse_clip_url`; the application never passes an id and never opens a submitted link (no `fetch`, no preview, no redirect following — SECURITY-PLAN §3.4). S3 a link to a clip is an external anchor in a new tab with `rel="noopener noreferrer nofollow"`. S4 no screen shows a reviewer's name to a clipper or a client. S5 lists are 50 per page with `?page=`, filters as links in the address (Module 4's S5). S6 the secret key only through named functions of `lib/supabase/system.ts`. S7 wording settled in Module 4 stays: a confirming button repeats the act without "Yes"; the neutral way out is `campaignParts.goBack`; Latin digits everywhere.

**PROVISIONAL — P1 to P21 are the lead's decisions O1 to O21 on the ground map's open points, P22 to P28 the lead's further rules, P29 to P39 are this brief's. None is an approved decision; R1 lists them all for the owner.**

| # | Provisional decision |
|---|---|
| P1 | "Start review" is a soft claim: `submitted → in_review`, shows who is on it, blocks nobody; a decision is accepted from both states. |
| P2 | `TERMS_OUTDATED`: the clipper accepts the current instructions version first (on the campaign page, `cmd_campaign_join`), then submits. |
| P3 | A short link whose id cannot be read from its text is refused with its own sentence asking for the full address. `youtu.be` and `instagr.am` carry the id and are accepted. |
| P4 | The unique index on (platform, handle) stays; an unverified claim lapses after `social_account_claim_hours` and may then be taken over, only when no clip uses the row. |
| P5 | Reviewer, campaign manager and the owner review. |
| P6 | The agency never waits for the client's opinion; the opinion never changes the clip's state; it can be given only until the agency decides; both are recorded; the queue shows it. |
| P7 | Clippers do not read the client's opinion rows (policy). |
| P8 | A rejected clip keeps its duplicate key. Known limit. |
| P9 | Clips of a campaign cancelled while running are still reviewed, and still expire. |
| P10 | A suspended clipper cannot resubmit; the fix window keeps running. Known harshness. |
| P11 | A wrong state is `INVALID_STATE`; only the table guard raises `INVALID_TRANSITION`. |
| P12 | No undo of approve or reject. |
| P13 | "Same social account" for staff (BR-1.3) is not enforced: staff handles are not stored. |
| P14 | No idempotency key on clip commands: the link is the key; `CLIP_DUPLICATE` with detail `own` tells a double click from a real duplicate. |
| P15 | Linking an account needs a ticked consent; the audit row of `social_account.added` carries the moment and the text version. The consent text is a legal draft. |
| P16 | New agency section `accounts` (reviewer, community, owner): the manual verification queue. |
| P17 | Handles are normalised in the database (leading `@` stripped, a pasted profile address accepted). |
| P18 | All five platforms; the campaign's own list decides what it takes. |
| P19 | A changed handle is a new account with a new check; no edit command. |
| P20 | A pause between opening the form and submitting is refused with `SUBMISSIONS_CLOSED`; the form keeps the link. |
| P21 | Working screens without view or reward numbers; Module 7 adds numbers and the appeal. |
| P22 | A TypeScript twin of the link parser exists only for instant feedback in the submit form and is tested against the same list of links as the SQL function. |
| P23 | The limit of submissions is enforced by `cmd_clip_submit` itself (bucket `clip_submit`: accepted clips per hour; a refused attempt rolls its count back). The server action also counts every attempt under a new bucket `clip_submit_attempt` (proposed 120 per hour). |
| P24 | One internal transition function for clip states. |
| P25 | New reason code R7 "not published from the verified account"; R6 can never be chosen by hand. |
| P26 | `clip_reviews.reviewer_id` is null only for the automatic R6 rejection. |
| P27 | Notifications are rows: the clipper on every agency decision, on expiry and on an account check; the client's owner and `review_clips` holders when clips await an opinion, at most one unread per campaign and person. Nothing to the agency for a submitted clip or a requested check: the two queues' stages carry the numbers. |
| P28 | Expiry runs by `pg_cron` where available and by the application's `upkeep()` until a scheduler exists. |
| P29 | One handle rule for all five platforms: 2 to 60 of `A-Z a-z 0-9 . _ -`, as the application form (migration 0013). A YouTube handle in another script is not accepted (known gap). |
| P30 | A claim with a check pending never lapses; the lapse counts from the later of creation and the last refusal. Proposed settings: `social_account_claim_hours` 72, `social_accounts_max` 10, `rate_limits.social_account_add` 10 per day. |
| P31 | The verification code is `CM-` and six characters, made by the database, cleared on verification, kept after a refusal so the clipper can ask again. |
| P32 | The client's rejection needs a reason of kind `reject` and a note; the client's latest opinion of the current round counts; the client's screen shows the agency's decision and the reason's label, never the note written to the clipper, never a name (row access to `clip_reviews` for the client's members is unchanged). |
| P33 | Decisions are taken on the clip's page (`/admin/review/[id]`), not from the queue row (the design system's row keeps its action slot for the one link); after a decision the page offers the next waiting clip. |
| P34 | `clips.link_named_account`: whether the submitted link carried the account's handle, shown to the reviewer as a hint, never as proof. |
| P35 | Tones and words of A.4 for clip and account states; the stage of each page (Part D). |
| P36 | A suspended clipper reads their clips and accounts and may remove an unused account; adding, asking for a check, submitting and resubmitting are refused. |
| P37 | The decision lists: a change request offers the active `fixable` codes; a rejection the active `reject` and `fraud` codes without R6; the client's rejection the active `reject` codes without R6. |
| P38 | A round is everything since the clip was last submitted or resubmitted. |
| P39 | The client has no page for one clip: it gives its opinion from its list's row, and the visible handle is all it sees of the clipper. The agency's campaign page shows the clip counts to every role that opens it; the link into the queue only to those who review. |

## A.3 Personas, and what each may do

| Id | Persona | In the database | In browser tests |
|---|---|---|---|
| AO | agency owner | `agency_owner`, second factor | `agencyOwner(page)` |
| RV | reviewer | `reviewer`, second factor | `agencyMember(page, ['reviewer'])` |
| CM | campaign manager | `campaign_manager`, second factor | `agencyMember(page, ['campaign_manager'])` |
| CY | community | `community`, second factor | `agencyMember(page, ['community'])` |
| FN | finance | `finance`, second factor | `agencyMember(page, ['finance'])` |
| BO | client owner | `brand_owner` | `makeBrandOwner()` |
| BV | client member who reviews | `brand_member` + `review_clips` | `makeBrandMember(orgId, ['review_clips'])` ⚠ (Module 4's T2 adds it) |
| BM | client member, no permission | `brand_member` | `makeBrandMember(orgId, [])` ⚠ |
| CL, CL2 | approved clippers | `clipper_profiles.status = approved` | `makeClipper()` |
| CA / CS | applicant / suspended clipper | `applied` / `suspended` | `makeClipper('applied')` / `makeClipper('suspended')` ⚠ |

AO passes every agency check. FN opens neither queue (not found) and a direct `cmd_clip_review` answers `FORBIDDEN`. CY opens `/admin/accounts` only. Every member of a client reads its campaigns' clips.

**Clip state × role → what is offered, and the command behind it.** `lib/clips/offers.ts` (B.4) implements this table; pages ask it.

| Clip state | CL, the clip's owner | RV, CM, AO on `/admin/review/[id]` | BO, BV on `/brand/clips` when the campaign's `client_can_review` is on | BM, or opinion off |
|---|---|---|---|---|
| (none) | submit → `cmd_clip_submit(campaign, account, url)` | – | – | – |
| `submitted` | reads | start review → `cmd_clip_start_review`; accept, request a change (reason + note), reject (reason + note) → `cmd_clip_review` | accept → `cmd_clip_client_review(approve)`; reject (reason + note) → `cmd_clip_client_review(reject)`; a second opinion replaces the first | reads |
| `in_review` | reads | the same three decisions; sees who started; "take it" (`cmd_clip_start_review`) when nobody has (a resubmitted clip) | the same | reads |
| `needs_changes` | resubmit with an optional note → `cmd_clip_resubmit`, until `fix_deadline`; after it nothing, and the page says the clip will be closed as rejected | reads, with the deadline | reads | reads |
| `approved` | reads; "no view reading yet" | reads | reads: the agency's decision and its own opinion | reads |
| `rejected` | reads the reason's label and the note; `LaterNote` for the appeal | reads | reads: the decision, the reason's label, its own opinion | reads |
| `suspended`, `reversed` | the state's word only (Module 6 produces them) | the same | the same | the same |

**Account state × role.** States are the reader's `state` column, never derived in the application.

| Account state | CL on `/clipper/accounts` | RV, CY, AO on `/admin/accounts` |
|---|---|---|
| (none) | add (platform, handle, ticked consent) → `cmd_social_account_add` | – |
| `unverified` | sees the code and where to put it; "I placed the code" → `cmd_social_account_request_check`; remove → `cmd_social_account_remove` | – |
| `waiting` | waits; remove | verified, or not verified with a note → `cmd_social_account_verify` |
| `refused` | reads the note; asks again (same command); remove | – |
| `verified` | chooses it when submitting; remove only while no clip used it | – |

**Where each rule is reached** (I1 and T2 check against it).

| Rule | Screen and control |
|---|---|
| BR-3.1, 2.5, 2.7, 2.13, 8.4 | U1 submit form: the campaigns offered and the sentence of each refusal; the command refuses the rest |
| BR-3.2 | U1 submit form: `CLIP_DUPLICATE`, `CLIP_LINK_*`; the id is never typed |
| BR-3.3 | U3 both account pages; U2 clip page: the verified handle, the "link named this account" hint, reason R7 |
| BR-3.4, 8.2 | U1 submit: `TERMS_OUTDATED` sends the clipper to the campaign page; U2 shows the instructions of the clip's version |
| BR-3.5 | U2 `DecisionDialog`: reason and note required for a change request and a rejection |
| BR-3.6 | U1 clip page: reason, note, time left, resubmit; expiry by `runDueClips` (P28) |
| BR-3.7 | U4 opinion; U2 shows it; the agency's decision stands |
| BR-3.8, 2.10 | U2: clips of paused, completed and cancelled campaigns stay in the queue |
| BR-2.8 | U2's card on the campaign page shows what still waits; settlement is refused until then |
| BR §9 | rows written by D0; no screen |

## A.4 Vocabulary and tone map

Keys live in the text section `clips` (F1a). Arabic adjectives agree with «مقطع».

| Database value | Key | Arabic | English | Tone |
|---|---|---|---|---|
| `submitted` | `clips.status.submitted` | بانتظار المراجعة | Awaiting review | wait |
| `in_review` | `clips.status.in_review` | قيد المراجعة | In review | info |
| `needs_changes` | `clips.status.needs_changes` | بحاجة لتعديل | Needs a change | wait |
| `approved` | `clips.status.approved` | مقبول | Accepted | ok |
| `rejected` | `clips.status.rejected` | مرفوض | Rejected | no |
| `suspended` | `clips.status.suspended` | معلَّق للتحقق | On hold for a check | wait |
| `reversed` | `clips.status.reversed` | أُلغي قبوله | Acceptance reversed | no |

| Group (key prefix) | Values → Arabic / English (tone) |
|---|---|
| `clips.accountState.` | `unverified` غير موثَّق / Not verified (mute) · `waiting` بانتظار التحقق / Awaiting a check (wait) · `refused` لم يجتز التحقق / Check not passed (no) · `verified` موثَّق / Verified (ok) |
| `clips.decision.` | `approve` قبول / Accept · `request_changes` طلب تعديل / Request a change · `reject` رفض / Reject |
| `clips.decided.` (past, for histories) | `approve` قُبل / Accepted · `request_changes` طُلب تعديله / Change requested · `reject` رُفض / Rejected · `expired` انتهت مهلة التعديل / Fix time ran out |
| `clips.opinion.` | `approve` العميل يقبله / Client would accept (ok) · `reject` العميل يرفضه / Client would reject (no) · `none` لا رأي للعميل بعد / No client opinion yet (mute) |
| `clips.show.` (filter words) | `all` الكل / All · `waiting` بانتظار القرار / Awaiting a decision · `needs_changes` بحاجة لتعديل / Needs a change · `approved` مقبولة / Accepted · `rejected` مرفوضة / Rejected · `awaiting` بانتظار رأيك / Awaiting your opinion |
| `clips.noReading` | لا قراءة للمشاهدات بعد / No view reading yet |
| `clips.openOn` | افتح المقطع على {platform} / Open the clip on {platform} (ICU; the platform word from `platforms`) |
| `clips.resubmitted` | أُعيد تسليمه / Resubmitted (chip, info) |
| sides | reuse `campaigns.side.agency`, `.brand`, `.system` |

Words: «مقطع» / "clip"; «تسليم» / "submit" (never "upload": nothing is uploaded); «حساب» / "account" and «توثيق» / "verification"; the reviewer's act is «قرار» / "decision", the client's is «رأي» / "opinion" — never call the client's opinion a decision; «طلب تعديل» / "change request"; «مهلة التعديل» / "time to fix". A handle is written `@name` inside `<span><bdi dir="ltr">…</bdi></span>`. Wording follows ui-kit §4.5 and §7.17: plain, says what to do next, never blames, no exclamation marks.

## A.5 Conventions (by reference)

| Topic | Rule | Where |
|---|---|---|
| Page skeleton | `pageStart(props)` → guard → texts → loaders → `PanelShell` → `PageHeader` (the only `h1`) → exactly one `Stage` (compact, `titleAs="h2"`) → cards. `export const generateMetadata = panelMetadata({ panel, section }, …)`. A loader that returns null → `notFound()`. No `loading.tsx`. | ui-kit §3.1–3.5, §8.12, §8.26; `lib/panel/metadata.ts`; model pages: `admin/campaigns/page.tsx` (list), `admin/campaigns/[id]/page.tsx` (one thing), `clipper/campaigns/**`, `brand/campaigns/page.tsx` |
| Forms | client form, `useActionState`, `useAnswer` + `useFirstError` (`components/campaigns/use-answer.ts`), `noValidate`, values kept from `failure.values`; field names exactly those of B.2 | ui-kit §3.6, §3.7, §8.16 |
| Buttons that run a command | `CommandButton` (with `confirm`) for a command without typed input; `DecisionDialog` (C-4) for a decision with a reason; `ReasonDialog` where only a note is typed; never `ConfirmDialog` | built F2; ui-kit §8.10 |
| After success | actions end through `settled()` (`revalidatePath('/', 'layout')`); an action that navigates lands on `?done=<key>` and the page shows `DoneAlert` | `lib/campaigns/command.ts`; ui-kit §9.20 |
| Errors | only the sentence of a code (B.1) reaches a screen; a code with a known detail has a sentence of its own, chosen by `useFormMessages` | B.1 |
| Texts | no sentence in code; identical keys in both files; shared words from `clips`, `clipParts`, `campaigns`, `campaignParts`, `common`, `platforms`; everything else from your own section; plurals with ICU. Do not run `npm run i18n:index` (F1a did). No slice but F1a changes `errors`, `fieldErrors`, `panel`, `clips`, `campaignParts` (one key); nobody changes `common`, `status`, `platforms`, `roles`, `permissions`, `campaigns` | DG §5; ui-kit Part 4 |
| Direction | always-left-to-right values (handle, link, code) as `<span><bdi dir="ltr">…</bdi></span>`; a title in the other script through `LocalText`; typed free text through `FreeText`; a `bdi` never directly in a flex column | built I1, U2 |
| Dates | `formatDate` / `formatDateTime` (Riyadh); a deadline through `TimeLeft` (C-6); never build a date string in a component | ui-kit §8.22 |
| Lists | rows are `ClipRow` (C-7) inside a `Card`, `FilterLinks` above, `Pager` below; filter and page values only through `pageParam`, `platformParam`, `choiceParam` (`lib/validation/campaigns.ts`) and `clipShowParam` (B.2); two empty states: nothing yet, nothing in this filter | built F2; ui-kit §3.11 |
| Markup | no `style` attribute; tokens and logical properties; `md` and `desk`; targets ≥ 44 px; keyboard reachable; a Tailwind arbitrary selector never contains an underscore | ui-kit §8.1, §8.2; built U3b |
| Running things | The stack and a dev server run; leave them. Open the dev server as `http://localhost:3100` (never `127.0.0.1`: pages then run no JavaScript). `npm run test:stack`, `npm run verify:stack`, `npx supabase db reset` empty the shared database: only D0, T1 and T2 run them. `npm run test:db` only by a slice that works alone. Parallel slices do not run `npm run build`. Check your files with `npm run typecheck`, `npm run lint`, `npm run check:conventions`, `npm run test:unit` and judge only your files (stale message-key errors: delete `tsconfig.tsbuildinfo`, built U1). Look at a screen with a throwaway `tests/e2e/zz-look-<slice>-<name>.spec.ts`, lint-clean, run with `APP_ORIGIN=http://localhost:3100 npx playwright test <file> --trace off --output <scratch>/m5/<slice>`; make people and clips with `tests/support/clip-world.ts` (B.6) and `campaign-world.ts`; delete the spec before reporting. The local database is emptied by others' test runs: make your data in the spec, every time. | lead |
| Reports | what you ran and what it printed; anything not done or not seen is said so; no scratch file in the repository | lead |

# Part D0 — the database slice (alone, first)

One new migration, `supabase/migrations/20261222001800_clip_review.sql`; no earlier migration is edited. Conventions of DG §2.2 and db-api §0.4: `public.cmd_*`, `security definer`, `set search_path = ''`, every name schema-qualified, refusals through `internal.fail(code, detail)`, order *identity → visibility (`NOT_FOUND`) → right (`FORBIDDEN`) → input → state*, audit row and notification inside the command, `clock_timestamp()` where order matters. "ROLE(a, b)" below = `internal.require_agency_role(a, b)`: `UNAUTHENTICATED` → `NOT_FOUND` (not staff) → `FORBIDDEN`; the owner passes. The migration **ends with the complete revoke/grant block of `20261222001700_campaign_screens.sql`** (lines 198 to the end), copied whole and extended with the new names; `supabase/tests/access-matrix.ts` `callable` follows.

## D0.1 Columns, constraints, indexes, seeds, settings

| Object | Change |
|---|---|
| `clips` | add `resubmitted_at timestamptz`, `resubmission_count int not null default 0 check (>= 0)`, `resubmit_note text`, `review_started_by uuid references public.profiles (id)`, `review_started_at timestamptz`, `link_named_account boolean not null default false` |
| `clips` indexes | `clips_status_submitted (status, submitted_at)`; `clips_fix_due (fix_deadline) where status = 'needs_changes'` |
| `clips` trigger | `clips_guard` before update → `internal.clips_guard()` (D0.2). No check on the id's format, no trigger on insert, `submitted_at` not frozen: the older fixtures insert clips directly (ground §2.10) |
| `clip_reviews` | `reviewer_id` drop not null; check `clip_reviews_reviewer_present`: `reviewer_id is not null or (reviewer_side = 'agency' and decision = 'reject' and reason_code = 'R6')`; column default of `at` becomes `clock_timestamp()` |
| `social_accounts` | add `check_requested_at timestamptz`, `checked_at timestamptz`, `check_note text`; index `social_accounts_waiting (check_requested_at) where verification = 'unverified' and check_requested_at is not null` |
| `rejection_reasons` | seed `R7`, kind `reject`, «منشور من غير الحساب الموثَّق» / "Not published from the verified account", active, sort 95 (the seeds run 10 to 110 in steps of 10: between R6 and X1 ⚠ check) |
| `settings` | `social_account_claim_hours` = 72; `social_accounts_max` = 10; `rate_limits` gains `social_account_add` = `{"max": 10, "window_minutes": 1440}` and `clip_submit_attempt` = `{"max": 120, "window_minutes": 60}` (merged into the existing value with the jsonb concatenation operator, as migration 0012 does; `clip_submit` 30/60 and `fix_window_hours` 72 exist) |
| policy `clip_reviews_read` | drop and recreate: staff as today; the campaign's client members as today; the clip's clipper only rows with `reviewer_side = 'agency'` |
| `pg_cron` | job `clipmode-clips-due`, `*/5 * * * *`, `select internal.clips_run_due()`, inside the same exception-guarded block as migration 0015 (lines 733–739) |

No new table, view, enum value or storage object.

## D0.2 Internal functions (granted to nobody)

| Function | Does |
|---|---|
| `internal.parse_clip_url(p_url text) returns table (platform public.platform_t, video_id text, handle text, problem text)` — immutable | Exactly ground §4.1 (rules 1–5) and §4.2 (hosts, forms, id shapes). One row always. `problem` is null or one of `CLIP_LINK_INVALID`, `CLIP_LINK_SHORT`, `CLIP_LINK_UNSUPPORTED`; with a problem the other columns are null. Null, empty or blank input → `CLIP_LINK_INVALID`. `video_id` byte for byte; `handle` lower-cased, null when the form carries none (it is carried by TikTok `/@user/video/`, Instagram `/user/reel/` and `/user/p/`, Snapchat `/@user/spotlight/`, X `/user/status/` and `/user/statuses/` — not X's `/i/…`). Never touches a table, the network or the clock |
| `internal.clip_canonical_url(p_platform public.platform_t, p_video_id text, p_handle text) returns text` — immutable | ground §4.3: the stored address; `p_handle` is the verified account's handle |
| `internal.clean_handle(p_platform public.platform_t, p_value text) returns text` — immutable | trims; takes the handle out of a pasted profile address of that platform (scheme optional; hosts `tiktok.com/@h` with `www.`/`m.`; `instagram.com/h` with `www.`; `youtube.com/@h` with `www.`/`m.`; `snapchat.com/add/h` and `snapchat.com/@h` with `www.`; `x.com/h` and `twitter.com/h` with `www.`/`mobile.`; query, fragment and trailing slash dropped); strips one leading `@`; the result must match `^[A-Za-z0-9._-]{2,60}$` (P29), else `VALIDATION_FAILED`. Case is kept as typed (the unique index compares `lower(handle)`) |
| `internal.social_profile_url(p_platform public.platform_t, p_handle text) returns text` — immutable | `https://www.tiktok.com/@h` · `https://www.instagram.com/h/` · `https://www.youtube.com/@h` · `https://www.snapchat.com/add/h` · `https://x.com/h` |
| `internal.social_account_state(p_account public.social_accounts) returns text` — stable | `verified` when `verification <> 'unverified'`; `waiting` when `check_requested_at` is set and (`checked_at` is null or `checked_at < check_requested_at`); `refused` when `checked_at >= check_requested_at`; else `unverified` |
| `internal.clip_transition(p_clip uuid, p_to public.clip_status) returns public.clips` | **The only statement that changes `clips.status`.** Sets `status`; `decided_at` = now for `approved`/`rejected`, else null; `fix_deadline` = now + `internal.setting_int('fix_window_hours', 72)` hours for `needs_changes`, else null; then `internal.clip_stats_refresh`. Carries the comment line `-- Module 6: reserve / release / accrue here`. The caller holds the row lock and writes review row, audit and notification |
| `internal.clip_stats_refresh(p_campaign uuid, p_clipper uuid) returns void` | recounts `campaign_stats.clips_submitted` (every clip of the campaign) and `clips_approved` (status `approved`); upserts `clipper_stats.clips_approved` |
| `internal.clips_guard() returns trigger` | on update of `clips`: a change of `campaign_id`, `clipper_id`, `social_account_id`, `platform`, `platform_video_id`, `url` or `terms_version` → `IMMUTABLE_RECORD`; a change of `status` outside the arrows → `INVALID_TRANSITION`. Arrows: `submitted` → `in_review`, `needs_changes`, `approved`, `rejected` · `in_review` → `needs_changes`, `approved`, `rejected` · `needs_changes` → `in_review`, `rejected` · `approved` → `suspended`, `reversed` · `suspended` → `approved`, `reversed` · `rejected` → `approved` · `reversed` → `approved`. An update that keeps the status passes |
| `internal.notify_awaiting_opinion(p_campaign uuid) returns void` | nothing unless the campaign's `client_can_review`; else one `internal.notify(user, 'clip.awaiting_opinion', «مقاطع بانتظار رأيك» , 'Clips are awaiting your opinion', '/brand/clips?campaign=<id>&show=awaiting')` for every active member of the campaign's client who is `brand_owner` or holds `review_clips`, skipping a person who already has an unread row of this kind with this link |
| `internal.clips_run_due() returns int` | for every `needs_changes` clip with `fix_deadline <= now()`, `for update skip locked`: insert a review row (`reviewer_id` null, side `agency`, `reject`, `R6`, note = R6's Arabic label), `clip_transition(…, 'rejected')`, audit `clip.expired` with a null actor, notify the clipper (`clip.expired`). Whatever the campaign's state. Returns how many; a second run returns 0 |

## D0.3 Commands

Granted to `authenticated` unless said. "CLIPPER" = `UNAUTHENTICATED` (no valid session) → `NOT_FOUND` (no clipper profile) → `CLIPPER_NOT_APPROVED` (status not `approved`).

| Command | Who · returns | Errors, in the order checked | Effects |
|---|---|---|---|
| `cmd_clip_submit(p_campaign uuid, p_social_account uuid, p_url text) returns jsonb` | approved clipper · `{ clip_id, platform, url }` (`url` = the stored canonical address) | CLIPPER · `NOT_FOUND` (campaign absent; or the caller has no participant row and the campaign is not `active`) · `NOT_JOINED` (no participant row, or `left`/`removed`) · `SUBMISSIONS_CLOSED` with detail `paused` (status `paused`), `ended` (status not `active`, or `now() >= ends_at`, or `now() < starts_at`), `closed` (`submissions_closed_at` set) — checked in that order · `TERMS_OUTDATED` (`accepted_terms_version <> current_terms_version`) · `NOT_FOUND` (account absent or not the caller's) · `ACCOUNT_NOT_VERIFIED` · the parser's `problem` as the code · `PLATFORM_NOT_IN_CAMPAIGN` · `ACCOUNT_MISMATCH` detail `platform` (account's platform is not the link's), then `handle` (the link carries a handle other than the account's, compared lower-case) · `RATE_LIMITED` with detail = seconds (`public.cmd_rate_limit('clip_submit', caller::text)` not allowed) · `CLIP_DUPLICATE` with detail `own` when the existing clip is the caller's, else no detail | locks the campaign row `for update` (Module 6 reserves there) and the account `for share`; inserts the clip (`status` `submitted`, canonical `url`, `terms_version` = `current_terms_version` read under the lock, `link_named_account`), catching the unique violation of `clips_platform_platform_video_id_key` — a prior select alone loses the race; `clip_stats_refresh`; audit `clip.submitted` (after: campaign, platform, terms_version); `notify_awaiting_opinion` |
| `cmd_clip_resubmit(p_clip uuid, p_note text default null) returns void` | the clip's clipper | `UNAUTHENTICATED` · `NOT_FOUND` (absent or not theirs) · `CLIPPER_NOT_APPROVED` · `INVALID_STATE` (not `needs_changes`) · `FIX_WINDOW_CLOSED` (`fix_deadline <= now()`, even before the task ran) · `VALIDATION_FAILED` (note over 1000) | `clip_transition → in_review`; `resubmitted_at` = now, `resubmission_count + 1`, `resubmit_note` (blank → null), `review_started_by/at` null; `submitted_at`, `url`, `terms_version` untouched; allowed whatever the campaign's state and after leaving; audit `clip.resubmitted`; `notify_awaiting_opinion` |
| `cmd_clip_start_review(p_clip uuid) returns void` | ROLE(`reviewer`, `campaign_manager`) | ROLE · `NOT_FOUND` · `INVALID_STATE` (not `submitted`/`in_review`) | `submitted`: `clip_transition → in_review`, `review_started_by` = caller, `review_started_at` = now, audit `clip.review_started`. `in_review` with nobody on it: sets the two columns, same audit. `in_review` with somebody on it: succeeds and writes nothing |
| `cmd_clip_review(p_clip uuid, p_decision public.review_decision, p_reason_code text default null, p_note text default null) returns void` | ROLE(`reviewer`, `campaign_manager`) | ROLE · `NOT_FOUND` · `VALIDATION_FAILED` (decision null, `suspend` or `reinstate`; note over 1000) · for `request_changes` and `reject`: `REASON_REQUIRED` (code blank, or note under 3 characters after trimming) then `REASON_INVALID` (code unknown or inactive; `request_changes` needs kind `fixable`; `reject` needs `reject` or `fraud`; `R6` always) · `INVALID_STATE` (status not `submitted`/`in_review`; the second of two reviewers lands here) | row lock `for update`; review row (caller, side `agency`; for `approve` the code is stored null and the note as given or null); `clip_transition` → `approved` / `needs_changes` / `rejected`; `review_started_*` cleared on `needs_changes`; audit `clip.approved` / `clip.changes_requested` / `clip.rejected` (before and after: status; after: reason_code); notify the clipper, kinds the same three names, link `/clipper/clips/<id>` |
| `cmd_clip_client_review(p_clip uuid, p_decision public.review_decision, p_reason_code text default null, p_note text default null) returns void` | the campaign's client: owner or `review_clips` | `UNAUTHENTICATED` · `NOT_FOUND` (clip absent, or the caller is neither a member of the campaign's client nor agency staff) · `FORBIDDEN` (a member without the permission; agency staff) · `CLIENT_REVIEW_OFF` · `VALIDATION_FAILED` (decision not `approve`/`reject`; note over 1000) · for `reject`: `REASON_REQUIRED`, then `REASON_INVALID` (active, kind `reject`, not `R6`) · `INVALID_STATE` (status not `submitted`/`in_review`) | review row (caller, side `brand`); **the clip's status never changes**; audit `clip.client_opinion`; no notification |
| `cmd_social_account_add(p_platform public.platform_t, p_handle text, p_consent_version text) returns jsonb` | approved clipper · `{ account_id, verification_code }` | CLIPPER · `VALIDATION_FAILED` (platform null; `clean_handle` refuses; consent version blank or over 40) · `TOO_MANY_ACCOUNTS` (the caller's rows ≥ `social_accounts_max`) · `RATE_LIMITED` (bucket `social_account_add`, detail = seconds) · `ACCOUNT_TAKEN` (detail `own` when the caller holds it) | a **lapsed claim** on the same (platform, lower handle) is first deleted: another clipper's row that is `unverified` or `refused` (not `waiting`), older than `social_account_claim_hours` counted from the later of `created_at` and `checked_at`, and used by no clip — audit `social_account.claim_lapsed`, notify its holder (`social_account.claim_lapsed`, `/clipper/accounts`). Then insert with `verification_code` = `'CM-' ‖` six upper-case hex characters from `gen_random_uuid()`; audit `social_account.added` (after: platform, handle, `consent_at` = now, `consent_version`) |
| `cmd_social_account_request_check(p_account uuid) returns void` | its clipper | `UNAUTHENTICATED` · `NOT_FOUND` · `CLIPPER_NOT_APPROVED` · `INVALID_STATE` (state `verified` or `waiting`) | `check_requested_at` = now; audit `social_account.check_requested` |
| `cmd_social_account_verify(p_account uuid, p_verified boolean, p_note text default null) returns void` | ROLE(`reviewer`, `community`) | ROLE · `NOT_FOUND` · `VALIDATION_FAILED` (`p_verified` null; note over 500) · `INVALID_STATE` (state not `waiting`) · `REASON_REQUIRED` (not verified and note under 3) | verified: `verification` = `manual`, `verified_by`, `verified_at`, `checked_at` = now, `check_note` and `verification_code` null; audit `social_account.verified`; notify the clipper (`social_account.verified`, `/clipper/accounts`). Not verified: `checked_at` = now, `check_note`; audit and notification `social_account.refused` |
| `cmd_social_account_remove(p_account uuid) returns void` | its clipper, in any standing | `UNAUTHENTICATED` · `NOT_FOUND` · `ACCOUNT_IN_USE` (a clip refers to it) | deletes the row; audit `social_account.removed` (before: platform, handle) |
| `cmd_rejection_reason_save(p_code text, p_kind public.reason_kind, p_label_ar text, p_label_en text, p_active boolean, p_sort int) returns void` | ROLE(`campaign_manager`) | ROLE · `VALIDATION_FAILED` (code not `^[A-Z][0-9]{1,2}$`; a label blank or over 120; a null) · `INVALID_STATE` (the kind of a code some review already uses changes; `R6` deactivated or its kind changed) | upsert; audit `rejection_reason.saved`. No screen in this module |
| `cmd_run_due_clips() returns int` | **`service_role` only** | – | `internal.clips_run_due()` |

Notification titles are short and bilingual, without names or numbers (the row has titles only): `clip.approved` «قُبل مقطعك» / "Your clip was accepted" · `clip.changes_requested` «مقطعك بحاجة لتعديل» / "Your clip needs a change" · `clip.rejected` «رُفض مقطعك» / "Your clip was rejected" · `clip.expired` «انتهت مهلة تعديل مقطعك» / "The time to fix your clip ran out" · `social_account.verified` «وُثّق حسابك» / "Your account was verified" · `social_account.refused` «لم يجتز حسابك التحقق» / "Your account did not pass the check" · `social_account.claim_lapsed` «انتهت مهلة توثيق حساب أضفته» / "The time to verify an account you added ran out".

## D0.4 Readers

All `language sql stable security definer set search_path = ''`, granted to `authenticated`; no row (or null) for anyone outside the audience. The application pages them with ranges (PostgREST returns at most 200 rows a call). `p_show` values: `all`, `waiting` (`submitted` + `in_review`), `needs_changes`, `approved`, `rejected`, and for the client `awaiting`; an unknown value gives no row. "Current round" = since `coalesce(resubmitted_at, submitted_at)` (P38); `opinion` = the decision of the latest `brand` review row of the current round, or null.

| Reader | Audience | Returns |
|---|---|---|
| `clip_review_queue(p_show text default 'waiting', p_campaign uuid default null, p_platform public.platform_t default null) returns table` | reviewer, campaign manager, owner | `clip_id uuid, status clip_status, platform platform_t, url text, campaign_id uuid, campaign_code text, campaign_title_ar text, campaign_title_en text, clipper_name text` (display name), `handle text, submitted_at timestamptz, waiting_since timestamptz` (= `coalesce(resubmitted_at, submitted_at)`), `resubmission_count int, review_started_at timestamptz, review_started_by_name text, review_started_by_me boolean, fix_deadline timestamptz, decided_at timestamptz, client_can_review boolean, opinion review_decision, reason_code text` (of the latest agency review row, null while none). Ordered `waiting_since` ascending |
| `clip_detail(p_clip uuid) returns jsonb` | reviewer, campaign manager, owner (`audience` `agency`); the clip's clipper in any standing (`audience` `clipper`); null for everyone else, the client included | common keys: `audience`; `clip` `{ id, status, platform, url, submitted_at, resubmitted_at, resubmission_count, fix_deadline, decided_at, terms_version, is_demo }`; `campaign` `{ id, title_ar, title_en, status, platforms }`; `account` `{ id, platform, handle, profile_url }`; `instructions` = the clip's version with exactly the columns of view `clipper_campaign_terms` (`campaign_id, version, body_ar, body_en, requirements, change_note, published_at`; never the commercial `terms`); `resubmit_note`; `rounds` = review rows oldest first, each `{ at, side, decision, reason_code, reason_label_ar, reason_label_en, note, by_name, by_system }` (`by_system` true and `side` `'system'` when `reviewer_id` is null). **Clipper:** only rows of side `agency`/`system`, `by_name` always null; plus `fix_window_hours`, `can_resubmit` (status `needs_changes`, deadline ahead, clipper approved). **Agency:** every row, `by_name` = the full name of whoever wrote it; plus `campaign.code`, `campaign.client_can_review`, `clipper` `{ id, display_name, status }`, `account.verified_at`, `link_named_account`, `review_started_at`, `review_started_by_name`, `review_started_by_me`, `opinion` |
| `clipper_clips(p_show text default 'all', p_campaign uuid default null) returns table` | the calling clipper, in any standing | `clip_id, status, platform, url, handle, campaign_id, campaign_title_ar, campaign_title_en` (also for cancelled campaigns, which `clipper_campaigns` hides), `submitted_at, waiting_since, fix_deadline, decided_at, reason_code`. Ordered `submitted_at` descending |
| `brand_clips(p_org uuid, p_show text default 'all', p_campaign uuid default null) returns table` | members of that active client | `clip_id, status, platform, url, handle` (the visible handle only — DATABASE-SCHEMA §9; no account id, code or note, nothing of the clipper's person), `campaign_id, campaign_title_ar, campaign_title_en, client_can_review, submitted_at, waiting_since, decided_at, reason_code, opinion, awaiting_opinion boolean` (= `client_can_review` and status `submitted`/`in_review` and `opinion` null). `awaiting` filters on that column. Ordered `waiting_since` descending |
| `clip_counts(p_side text, p_campaign uuid default null, p_org uuid default null) returns jsonb` | `p_side` `agency`: any staff role, all clips or one campaign's · `brand`: a member, clips of their active clients, narrowed by `p_org` and/or `p_campaign` · `clipper`: own clips, or own in one campaign. Null when the caller is not on that side | `{ total, waiting, needs_changes, approved, rejected, awaiting_opinion }` (whole numbers; `awaiting_opinion` 0 except for `brand`) |
| `social_accounts_queue() returns table` | reviewer, community, owner | accounts in state `waiting`, oldest request first: `account_id, clipper_name, platform, handle, profile_url, verification_code, check_requested_at, clipper_accounts int` (how many verified accounts that clipper already has) |
| `my_social_accounts() returns table` | the calling clipper, in any standing | `account_id, platform, handle, profile_url, state text, verification_code` (null once verified), `check_note` (only in state `refused`), `check_requested_at, checked_at, verified_at, in_use boolean, created_at`. Ordered by `created_at` |

`rejection_reasons` stays readable by every signed-in person through its table policy; no reader.

## D0.5 Tests, types, contract

**Files:** `supabase/migrations/20261222001800_clip_review.sql` · `supabase/tests/clips.test.ts` (new) · `supabase/tests/clip-links.ts` (new) · changed where the migration requires it: `supabase/tests/access-matrix.ts`, `world.ts`, `records.test.ts`, `campaigns.test.ts`, `shim/supabase_shim.sql` · `lib/supabase/database.types.ts` (regenerated: `npx supabase db reset`, then `npm run db:types`) · `<scratch>/m5/d0-contract.md`.

`clip-links.ts` exports `clipLinks`: the 57 rows of ground §4.4 plus empty, blank and (for SQL only) null, each `{ id, input, expect: { key, platform, videoId } | { problem } }` — invented ids only. It is pure data without imports: F1a's unit test reads the same file. L51, L53, L54 and L57 are built with escapes so the file stays readable.

`clips.test.ts` follows `campaigns.test.ts` (helpers `call`, `run`, `readAs`, `fails`; one `describe` per rule group; names start with the rule id). It covers ground §7.1 items 1–33 as written there, with these readings:

| Item | Reading for this brief |
|---|---|
| 7 | every row of `clipLinks` against `internal.parse_clip_url`; rows with the same key give the same (platform, id), different keys differ; then through `cmd_clip_submit`: one accepted link per key letter and every problem code |
| 9, 13, 18, 22 | several connections, as `ledger-concurrency.test.ts`: twenty equivalent forms → exactly one clip; a version published during submissions; two reviewers → one decision and one `INVALID_STATE`; expiry against resubmission → one consistent end |
| 11 | a link naming another handle → `ACCOUNT_MISMATCH`/`handle`; a handle-less form is accepted with `link_named_account` false; a form naming the account sets it true; R7 rejects |
| 14 | with the setting lowered to 3: the fourth accepted submission is `RATE_LIMITED` with seconds in the detail; a refused submission does not use the limit up |
| 16 | also: `fraud` code on a change request, `fixable` on a rejection, R6 by hand, a client's rejection with a `fraud` code |
| 17 | reviewer, manager, owner pass; finance and community `FORBIDDEN`; client, clipper, outsider `NOT_FOUND`; the owner below `aal2` is not staff |
| 21 | the R6 row has a null reviewer and satisfies the new check; any other row with a null reviewer is refused by it |
| 27 | every arrow not listed in D0.2, and each frozen column, by a direct update as the database owner |
| 28 | one unread `clip.awaiting_opinion` per campaign and person across two submissions; a member with only `request_campaign` gets none |
| 29–31 | handle forms of `clean_handle` (with `@`, a pasted profile address per platform, bad characters); `my_social_accounts.state` in each of the four states; P30's lapse (a waiting claim never lapses); a suspended clipper removes but cannot add |
| 32 | every new function in `callable`; the clipper reads no `brand` row of `clip_reviews`; `clip_detail` is null for a client and for another clipper, has no `by_name` for the clipper; `brand_clips` has the handle and no account id; `clip_counts` per side; no reader answers `anon`, an applicant's or another client's call with rows |
| new | `campaign_stats.clips_submitted/clips_approved` and `clipper_stats.clips_approved` follow submit, approve, reject; `cmd_campaign_settle` is `SETTLE_BLOCKED` (`clips_in_review`) while a clip submitted **through the command** waits or awaits a fix, and passes once it is decided or expired (BR-2.8) |

**Done when** `npm run test:db` passes whole (earlier files included), `access-matrix` and `access-baseline` pass, the types are regenerated, and the contract file exists.

**The contract file** holds, for every object above, the final signature exactly as migrated: argument names and types, return keys and columns with nullability (the generator marks function columns non-null: say which are nullable), every error code with its detail values in the order checked, the audit actions and notification kinds with their links, the setting keys, the cron job, the changed policy, and every difference from this Part with its reason.

# Part B — the server layer: F1a (pure part), then F1b (the part that talks to the database)

Both read `d0-contract.md` first; where it differs from Part D0, the contract wins. F1a builds B.1, B.2, B.4 (types and pure helpers), B.5; F1b builds B.3, B.4 (loaders), B.6. Reuse, do not rebuild: `lib/action-helpers.ts` (`fail`, `typed`, `fieldsOf`, `parse`), `lib/campaigns/command.ts` (`runCommand`, `settled`, `plain`, `localeOf`), `lib/campaigns/paging.ts` (`rangeOf`, `pageOf`, `PAGE_SIZE`), `lib/campaigns/read.ts` (`dataOf`, `known`), `lib/campaigns/narrow.ts` (`clipperTermsOf`, `oneOf`), `isUuid`, `pageParam`, `platformParam`, `choiceParam`.

## B.1 Errors — `lib/errors.ts`, `errors.json` (F1a)

New codes, appended to `errorCodes` under a comment "Clips and social accounts (Module 5)". Already there and reused: `INVALID_STATE`, `REASON_REQUIRED`, `TERMS_OUTDATED`, `CLIPPER_NOT_APPROVED`, `RATE_LIMITED`, `NOT_FOUND`, `FORBIDDEN`, `VALIDATION_FAILED`.

| Code (and detail) | Arabic | English |
|---|---|---|
| `CLIP_DUPLICATE` | الرابط مسلَّم من قبل. سلّم رابطاً آخر. | This link was already submitted. Submit a different one. |
| `CLIP_DUPLICATE` / `own` | سلّمت هذا المقطع من قبل. تجده في مقاطعك. | You already submitted this clip. It is in your clips. |
| `CLIP_LINK_INVALID` | لم نجد مقطعاً في هذا الرابط. انسخ رابط المقطع نفسه من المنصة. | We could not find a clip in this link. Copy the link of the clip itself from the platform. |
| `CLIP_LINK_SHORT` | هذا رابط مختصر لا يظهر فيه معرّف المقطع. افتحه في المتصفح وانسخ عنوانه الكامل. | This is a short link that does not show the clip's id. Open it in a browser and copy its full address. |
| `CLIP_LINK_UNSUPPORTED` | الرابط ليس من منصة ندعمها: تيك توك، إنستغرام، يوتيوب، سناب شات، إكس. | This link is not from a platform we support: TikTok, Instagram, YouTube, Snapchat or X. |
| `PLATFORM_NOT_IN_CAMPAIGN` | هذه الحملة لا تقبل مقاطع من هذه المنصة. راجع منصات الحملة. | This campaign does not take clips from this platform. Check the campaign's platforms. |
| `NOT_JOINED` | انضم إلى الحملة أولاً، ثم سلّم مقطعك. | Join the campaign first, then submit your clip. |
| `SUBMISSIONS_CLOSED` | الحملة لا تستقبل مقاطع جديدة الآن. | This campaign is not taking new clips right now. |
| `SUBMISSIONS_CLOSED` / `paused` | الحملة متوقفة مؤقتاً ولا تستقبل مقاطع الآن. حاول بعد استئنافها. | The campaign is paused and is not taking clips right now. Try again once it resumes. |
| `SUBMISSIONS_CLOSED` / `ended` | الحملة ليست جارية الآن، فلا تستقبل مقاطع. | This campaign is not running, so it takes no clips. |
| `SUBMISSIONS_CLOSED` / `closed` | صُرف معظم ميزانية الحملة، فلم تعد تستقبل مقاطع جديدة. | Most of the campaign's budget is spent, so it no longer takes new clips. |
| `ACCOUNT_NOT_VERIFIED` | هذا الحساب لم يوثَّق بعد. وثّقه من صفحة حساباتك ثم سلّم المقطع. | This account is not verified yet. Verify it on your accounts page, then submit the clip. |
| `ACCOUNT_MISMATCH` | الرابط لا يطابق الحساب الذي اخترته. | The link does not match the account you chose. |
| `ACCOUNT_MISMATCH` / `platform` | الرابط من منصة غير منصة الحساب الذي اخترته. اختر حسابك على منصة المقطع. | The link is from a different platform than the account you chose. Choose your account on the clip's platform. |
| `ACCOUNT_MISMATCH` / `handle` | الرابط يعود إلى حساب غير الذي اخترته. يجب أن يُنشر المقطع من حسابك الموثَّق. | The link belongs to a different account than the one you chose. The clip must be published from your verified account. |
| `FIX_WINDOW_CLOSED` | انتهت مهلة تعديل هذا المقطع. | The time to fix this clip has run out. |
| `REASON_INVALID` | اختر من القائمة سبباً يناسب القرار. | Choose a reason from the list that fits the decision. |
| `CLIENT_REVIEW_OFF` | رأي العميل في المقاطع غير مفعَّل لهذه الحملة. الوكالة هي التي تقرّر. | The client's opinion on clips is not turned on for this campaign. The agency decides. |
| `ACCOUNT_TAKEN` | هذا الحساب مرتبط بكليبر آخر. إن كان حسابك فتواصل مع الوكالة. | This account is linked to another clipper. If it is yours, contact the agency. |
| `ACCOUNT_TAKEN` / `own` | أضفت هذا الحساب من قبل. | You already added this account. |
| `TOO_MANY_ACCOUNTS` | بلغت أقصى عدد من الحسابات. احذف حساباً لا تستخدمه أولاً. | You have reached the most accounts allowed. Remove one you do not use first. |
| `ACCOUNT_IN_USE` | لا يمكن حذف حساب سُلّمت منه مقاطع. | An account that clips were submitted from cannot be removed. |

Reworded (its sentence spoke only of joining): `CLIPPER_NOT_APPROVED` → «حسابك ككليبر غير معتمد حالياً، فلا يمكن تنفيذ هذا الآن.» / "Your clipper account is not approved at the moment, so this cannot be done now."

Mechanics. `errors.json` keys are flat: the code, and `<CODE>_<detail>` for a row with a detail (`CLIP_DUPLICATE_own`, `SUBMISSIONS_CLOSED_paused`, …). In `lib/errors.ts`: export `detailChoices: Partial<Record<ErrorCode, readonly string[]>>` with exactly the four codes and details above; `detailOf` also keeps a detail that is one of its code's choices; `failureOf` also returns `retryAfterSeconds` when the code is `RATE_LIMITED` and the database's detail is a whole number from 1 to 86400; export `sentenceKeyOf(failure: { code; detail? }): string` (`<CODE>_<detail>` when the detail is one of the code's choices, else the code). `lib/action-helpers.ts`: `fail`'s object form also accepts `retryAfterSeconds`. `components/auth/use-form-messages.ts`: the form's sentence is `errors[sentenceKeyOf(failure)]`; nothing else changes (`detailWords` stays the three lists' matter).

## B.2 Validation — `lib/validation/clips.ts` (F1a)

Each field takes what `form.get(name)` gives (text or null), as `lib/validation/campaigns.ts` does. Ids are lower-case uuids (`isUuid`).

| Schema | Fields → rule | Output |
|---|---|---|
| `clipSubmitInput` | `campaign_id` uuid · `social_account_id` uuid · `url` trimmed, 1 to 500 characters (nothing more: the database reads the link) | `{ campaignId, accountId, url }` |
| `clipIdInput` | `clip_id` uuid | `{ clipId }` |
| `clipResubmitInput` | `clip_id` uuid · `resubmit_note` optional, trimmed, at most 1000, blank → null | `{ clipId, note }` |
| `clipDecisionInput` | `clip_id` uuid · `decision` one of `approve`, `request_changes`, `reject` · `reason_code` `^[A-Z][0-9]{1,2}$`, required unless `approve` (then ignored → null) · `review_note` trimmed, 3 to 1000, required unless `approve` (then optional, at most 1000, blank → null) | `{ clipId, decision, reasonCode, note }` |
| `clientOpinionInput` | the same with `decision` one of `approve`, `reject` | the same |
| `accountAddInput` | `platform` one of the five · `handle` trimmed, 1 to 200, no white space inside (the database normalises and decides) · `account_consent` must be `on` | `{ platform, handle }` |
| `accountIdInput` | `account_id` uuid | `{ accountId }` |
| `accountCheckInput` | `account_id` uuid · `verdict` one of `verified`, `refused` · `reason` (the field `ReasonDialog` posts) trimmed, at most 500; 3 or more when `refused`; blank → null | `{ accountId, verified, note }` |
| `clipShowParam(value, allowed)` | one of `allowed` (`clipShows` or `brandShows`, B.4), else undefined | – |

Exported field-name lists for `fieldsOf`: `submitFields`, `resubmitFields`, `decisionFields`, `accountFields`, `checkFields`. New `fieldErrors.json` keys (both languages): `url` «الصق رابط المقطع كاملاً.» / "Paste the clip's full link." · `social_account_id` «اختر الحساب الذي نُشر منه المقطع.» / "Choose the account the clip was published from." · `campaign_id` «اختر الحملة.» / "Choose the campaign." · `reason_code` «اختر السبب من القائمة.» / "Choose the reason from the list." · `review_note` «اكتب توضيحاً من 3 أحرف على الأقل ولا يزيد على 1000.» / "Write an explanation of at least 3 characters and at most 1,000." · `resubmit_note` «الملاحظة أطول من 1000 حرف.» / "The note is longer than 1,000 characters." · `platform` «اختر المنصة.» / "Choose the platform." · `handle` «اكتب اسم الحساب كما يظهر في المنصة: حروف لاتينية وأرقام ونقطة وشرطة.» / "Write the account name as the platform shows it: Latin letters, digits, dot, dash or underscore." · `account_consent` «وافق على ربط الحساب أولاً.» / "Tick the consent to link the account first." (`reason` already has its sentence.)

## B.3 Server actions (F1b)

`'use server'` files; each is `(previous: FormState, form: FormData) => Promise<FormState>` built with `runCommand` + `plain` (`submitClipAction` with `parse` and `settled`, because it counts first and redirects). Every success revalidates through `settled()`.

| Action (file) | Form fields | Schema | Command and arguments | Result |
|---|---|---|---|---|
| `submitClipAction` (`lib/clips/actions.ts`) | `campaign_id`, `social_account_id`, `url`, hidden `locale` | `clipSubmitInput` | first `countAttempt('clip_submit_attempt', context.user_id)` (`getSessionContext()`; none → `UNAUTHENTICATED`; refused → `RATE_LIMITED` with its seconds, values kept); then `cmd_clip_submit({ p_campaign, p_social_account, p_url })` | success: redirect (as `createDraftAction` does) to `/clipper/clips/<clip_id>?done=submitted` in `localeOf(form)`; refusal: code, detail, `retryAfterSeconds`, values |
| `resubmitClipAction` (same) | `clip_id`, `resubmit_note` | `clipResubmitInput` | `cmd_clip_resubmit({ p_clip, p_note })` | plain |
| `startReviewAction` (same) | `clip_id` | `clipIdInput` | `cmd_clip_start_review({ p_clip })` | plain |
| `reviewClipAction` (same) | `clip_id`, `decision`, `reason_code`, `review_note` | `clipDecisionInput` | `cmd_clip_review({ p_clip, p_decision, p_reason_code, p_note })` | plain |
| `clientOpinionAction` (same) | the same four | `clientOpinionInput` | `cmd_clip_client_review({ p_clip, p_decision, p_reason_code, p_note })` | plain |
| `addAccountAction` (`lib/clips/account-actions.ts`) | `platform`, `handle`, `account_consent` | `accountAddInput` | `cmd_social_account_add({ p_platform, p_handle, p_consent_version: SOCIAL_CONSENT_VERSION })` | plain (the page shows the code from its loader) |
| `requestCheckAction` (same) | `account_id` | `accountIdInput` | `cmd_social_account_request_check({ p_account })` | plain |
| `removeAccountAction` (same) | `account_id` | `accountIdInput` | `cmd_social_account_remove({ p_account })` | plain |
| `checkAccountAction` (same) | `account_id`, `verdict`, `reason` | `accountCheckInput` | `cmd_social_account_verify({ p_account, p_verified, p_note })` | plain |

Accepting a new instructions version stays Module 4's `joinCampaignAction` on the campaign page. No action for `cmd_rejection_reason_save` (no screen). No action ever passes a platform or a clip id, and none opens the link.

## B.4 Types, pure helpers (F1a) and loaders (F1b)

| File (F1a) | Exports |
|---|---|
| `lib/clips/vocabulary.ts` | `clipStatuses` (the seven, checked against the generated enum as `lib/campaigns/vocabulary.ts` does) · `accountStates` = `unverified, waiting, refused, verified` · `reviewDecisions` = `approve, request_changes, reject` · `opinionDecisions` = `approve, reject` · `clipShows` = `all, waiting, needs_changes, approved, rejected` · `brandShows` = those + `awaiting` · `linkProblems` = the three `CLIP_LINK_*` codes · `SOCIAL_CONSENT_VERSION = 'draft-2026-12'` · `fieldOfCode(code): 'url' \| 'social_account_id' \| 'campaign_id' \| null` (`url` for `CLIP_LINK_*`, `CLIP_DUPLICATE`, `PLATFORM_NOT_IN_CAMPAIGN`; `social_account_id` for `ACCOUNT_NOT_VERIFIED`, `ACCOUNT_MISMATCH`; `campaign_id` for `NOT_JOINED`, `SUBMISSIONS_CLOSED`, `TERMS_OUTDATED`) |
| `lib/clips/types.ts` | `ClipStatus`, `AccountState`, `ReviewDecision`, `OpinionDecision`, `ClipShow`, `BrandShow`; row types with exactly the reader columns of D0.4: `QueueItem`, `MyClip`, `BrandClip`, `QueuedAccount`, `MyAccount`; `ClipCounts`; `ReasonCode` `{ code, kind, label_ar, label_en, active, sort }`; `Round`; `ClipDetail` = `AgencyClipDetail \| ClipperClipDetail` (discriminated by `audience`; `instructions` is Module 4's `ClipperTerms`); `SubmitCampaign` `{ id, title_ar, title_en, platforms, standing: SubmitStanding }`; `LinkReading` |
| `lib/clips/tones.ts` | `clipTone: Record<ClipStatus, ChipTone>`, `accountTone`, `opinionTone` (A.4) |
| `lib/clips/narrow.ts` | `queueItemOf`, `myClipOf`, `brandClipOf`, `queuedAccountOf`, `myAccountOf`, `reasonCodeOf`, `clipCountsOf`, `clipDetailOf`, `submittedOf` (the answer of `cmd_clip_submit`) — each takes `unknown`, returns the type or null, no blind cast |
| `lib/clips/offers.ts` | `submitStandingOf(row, standing, now): SubmitStanding` = `'open' \| 'paused' \| 'ended' \| 'closed' \| 'terms_outdated' \| 'not_joined' \| 'on_hold'`, in the command's order (D0.3), from a `clipper_campaigns` row (`status`, `ends_at`, `submissions_closed_at`, `participation`, `accepted_terms_version`, `current_terms_version` ⚠ check the view's column names in the generated types) · `clipperClipView(detail, now)` = `'waiting' \| 'in_review' \| 'fix' \| 'fix_passed' \| 'approved' \| 'rejected' \| 'expired' \| 'suspended' \| 'reversed'` (`expired` = rejected whose last round is `by_system`; `fix_passed` = `needs_changes` with the deadline behind) · `agencyClipOffers({ status, startedByMe, startedByName, roles })` → subset of `start_review, take, approve, request_changes, reject` · `brandClipOffers(clip, brand)` → `['approve', 'reject']` when `clip.client_can_review`, status `submitted`/`in_review`, and `brandCan(brand, 'review_clips')`, else `[]` · `accountOffers(account, standing)` → subset of `request_check, remove` · `reasonsFor(decision, side, codes)` (P37) |
| `lib/clips/link.ts` | `readClipLink(input: string): LinkReading` = `{ ok: true, platform, videoId, handle } \| { ok: false, problem }` — the twin of `internal.parse_clip_url` (ground §4.1–4.2), pure, safe in a client component, used only for hints (P22) |
| `lib/clips/time.ts` | `spanOf(from: Date, to: Date): { unit: 'days' \| 'hours' \| 'minutes'; count: number }` (the largest whole unit, at least 1 minute) · `isPast(moment, now)` |

| Loader (F1b) | Source | Returns |
|---|---|---|
| `reviewQueue({ show, campaignId, platform, page })` (`lib/clips/data.ts`) | `rpc('clip_review_queue', { p_show, p_campaign, p_platform })` with `rangeOf(page)`; order `waiting_since` ascending for `waiting` and `needs_changes`, `decided_at` descending for `approved` and `rejected`, `submitted_at` descending for `all` | `Page<QueueItem>` |
| `nextWaitingClip(exceptId)` | the same reader, `waiting`, first row whose `clip_id` differs | `string \| null` |
| `clipDetail(id)` | `rpc('clip_detail', { p_clip })` | `ClipDetail \| null` |
| `clipTitle(id)` | from `clipDetail` | `{ ar, en } \| null` (the campaign's title, for the tab) |
| `myClips({ show, campaignId, page })` | `rpc('clipper_clips', …)` with a range | `Page<MyClip>` |
| `brandClips(orgId, { show, campaignId, page })` | `rpc('brand_clips', …)` with a range | `Page<BrandClip>` |
| `clipCounts({ side, campaignId?, orgId? })` | `rpc('clip_counts', …)` | `ClipCounts \| null` |
| `reasonCodes()` | table `rejection_reasons`, active, by `sort` | `ReasonCode[]` |
| `submitChoices()` | view `clipper_campaigns` (the caller's rows with a participation) + `myAccounts()` | `{ campaigns: SubmitCampaign[]; accounts: MyAccount[] }` (accounts: verified only; campaigns: every joined one, with its standing) |
| `myAccounts()` (`lib/clips/account-data.ts`) | `rpc('my_social_accounts')` | `MyAccount[]` |
| `accountsQueue()` (same) | `rpc('social_accounts_queue')` | `QueuedAccount[]` (at most 200; the page says "200 or more" at 200) |

Loaders throw on a database error (`dataOf`) and answer null or an empty page for no access.

## B.5 Navigation and texts (F1a)

| File | Change |
|---|---|
| `lib/panel/nav.ts` | admin `review`: `built: true`, `roles: ['reviewer', 'campaign_manager']`; new admin item right after it `{ key: 'accounts', icon: 'link', module: 5, built: true, roles: ['reviewer', 'community'] }`; brand `clips`, clipper `clips`, clipper `accounts`: `built: true`. Until the screens land these five answer 404 |
| `lib/i18n/messages/{ar,en}/panel.json` | add `admin.sections.accounts`: `nav` «توثيق الحسابات» / "Account checks", `what` «حسابات الكليبرز التي تنتظر التحقق اليدوي من ملكيتها.» / "Clippers' accounts waiting for a manual check of who owns them." |
| `lib/i18n/messages/{ar,en}/clips.json` (new) | the groups of A.4 (`status`, `accountState`, `decision`, `decided`, `opinion`, `show`, `noReading`, `openOn`, `resubmitted`) and `consent`: `label` «أوافق على ربط هذا الحساب بملفي في Clip Mode وعلى أن تتحقق الوكالة من ملكيتي له.» / "I agree to link this account to my Clip Mode profile and to the agency checking that I own it." and `draft` «نص مبدئي ينتظر المراجعة القانونية.» / "Draft wording, awaiting legal review." |
| `errors.json`, `fieldErrors.json` | B.1, B.2 |
| `lib/i18n/messages/{ar,en}/campaignParts.json` | one added key, `later.items.appeal`: «الاعتراض على رفض مقطع» / "appealing a rejected clip" (so `LaterNote` can name it); `later.items.clips` stays, unused |
| five empty section pairs (`{}` in both languages), then `npm run i18n:index` once | `clipParts` (F2), `clipperClips` (U1), `adminReview` (U2), `accounts` (U3), `brandClips` (U4) |

## B.6 The periodic task and the test world (F1b)

| File | Content |
|---|---|
| `lib/supabase/system.ts` | new named function `runDueClips(): Promise<number>` → `cmd_run_due_clips` with the secret key; its comment says why (the fix window's end has no person behind it) |
| `lib/campaigns/upkeep.ts` (Module 4's file, changed) | `upkeep()` also awaits `runDueClips()` inside its `Promise.allSettled`; everything else stays |
| `tests/support/clip-world.ts` (new) | built on `campaign-world.ts` (`campaignAt`, `agencyPerson`, `clipperPerson`, `clientMember`, `as`). `sampleLink(platform, handle?)`: a valid, unique link with an invented id · `verifiedAccount(clipper, platform = 'tiktok')` → `{ accountId, handle }` (add, request the check, verify as a reviewer made once per process) · `clipAt(target, options)` with `target` = `submitted \| in_review \| needs_changes \| resubmitted \| approved \| rejected \| expired`, `options` = `{ world?: CampaignWorld; clipper?; platform?; clientCanReview?: boolean; opinion?: 'approve' \| 'reject'; reason?: string; note?: string }` → `{ clipId, campaignId, orgId, url, accountId, people: { clipper, reviewer, client, opinionBy? } }`. `clientCanReview` is set through the campaign's terms (`campaignAt('joined', { terms: { client_can_review: true } })` ⚠ check the key in `worldTerms`). `expired` moves `fix_deadline` back with SQL (the guard allows it) and calls `runDueClips()`. Everything else goes through the commands, as the person |

## B.7 Files, unit tests, definition of done

**F1a files:** `lib/errors.ts` · `lib/action-helpers.ts` (the one type) · `components/auth/use-form-messages.ts` · `lib/validation/clips.ts` · `lib/clips/{vocabulary,types,tones,narrow,offers,link,time}.ts` · `lib/panel/nav.ts` · `lib/i18n/messages/{ar,en}/{clips,errors,fieldErrors,panel,campaignParts}.json` · the five empty pairs · `lib/i18n/messages/index.ts` · `tests/unit/{clip-link,clip-validation,clip-offers,clip-narrow,clip-texts}.test.ts` (new) · `tests/unit/{errors,form-messages,panel-nav}.test.ts` (changed).
Unit tests: `clip-link` runs every row of `supabase/tests/clip-links.ts` (without the null row) through `readClipLink` — same key, same (platform, id); same problem; `clip-validation` every schema's limits and the note rule per decision; `clip-offers` the tables of A.3 and `submitStandingOf` in the command's order; `clip-narrow` a good and a broken answer per function; `clip-texts` a text in both languages for every status, state, decision, show word, every new code and every `<CODE>_<detail>`; `panel-nav` the new roles and built flags (its two "planned" expectations move to `admin/views` and `brand/reports`).
**Done when** `npm run typecheck`, `npm run lint`, `npm run check:conventions`, `npm run test:unit` pass.

**F1b files:** `lib/clips/{actions,account-actions,data,account-data}.ts` · `lib/supabase/system.ts` · `lib/campaigns/upkeep.ts` · `tests/support/clip-world.ts` · `tests/unit/{clip-actions,campaign-upkeep}.test.ts` (new; changed).
Unit tests: each action with a mocked client — field failures, the argument mapping, the detail and seconds kept, the redirect target of `submitClipAction`, that `countAttempt` runs before the command. One throwaway look-spec drives `clip-world` to every target against the local stack and reads every loader as the right persona (and as a wrong one: null or empty); delete it afterwards.
**Done when** the four checks pass and that run was seen.

# Part C — F2: shared clip components (alone; reads only F1a's files)

All in `components/clips/`, each shown with every state in the gallery (`components/dev/clip-gallery.tsx`, rendered by `app/[locale]/(dev)/dev/components/page.tsx` under a heading of its own; sample data invented, Latin digits, `DemoChip`). Labels come from `clipParts`; state words from `clips`. Reuse before building: `ReviewRow` and `ClipThumb` (`components/ui`), `StatusChip`, `SelectField`, `TextAreaField`, `SubmitButton`, `Alert`, `DefinitionList`, `LocalText`, `FreeText`, and the dialog mechanics of `components/campaigns/reason-dialog.tsx` (copy them: wait for the server's answer, stay open on a refusal, keep what was typed, cannot be left while sending). Async server components (chips, rows, lists) are passed into client components as children or props.

| # | Component (file) | Props | Behaviour | Used by |
|---|---|---|---|---|
| C-1 | `ClipStatusChip`, `AccountStateChip`, `OpinionChip`, `ResubmittedChip` (`status-chips.tsx`) | `{ status }` · `{ state }` · `{ opinion: OpinionDecision \| null }` · none | word from `clips.*`, tone from `lib/clips/tones.ts`; `OpinionChip` with null says `clips.opinion.none` | all |
| C-2 | `ClipLink` (`clip-link.tsx`) | `{ url, platform }` | one external anchor: `clips.openOn` with the platform's word, the address under it as `<span><bdi dir="ltr">` in small muted text that wraps anywhere; `target="_blank" rel="noopener noreferrer nofollow"`; a visually hidden "opens in a new tab" (`clipParts.link.newTab`). Never `Link`, never an `iframe`, `img` or `video` | all |
| C-3 | `Handle` (`handle.tsx`) | `{ handle, profileUrl? }` | `@handle` as `<span><bdi dir="ltr">`; with `profileUrl` an external anchor with the same `rel` | all |
| C-4 | `DecisionDialog` (`decision-dialog.tsx`, client) | `{ trigger, triggerVariant?, tone?: 'default' \| 'danger', title, body?, reasons: { code: string; label: string }[], reasonLabel, reasonPlaceholder, noteLabel, noteHint?, noteRequired?: boolean (default true), confirm, pending, cancel, action, hidden: Record<string, string> }` | a dialog with a `SelectField` named `reason_code` (left out when `reasons` is empty) and a `TextAreaField` named `review_note`; posts them with `hidden` to `action`; shows the form's sentence and the two fields' sentences (`useAnswer(state, ['reason_code', 'review_note'])`, `useFirstError`); closes on success | U2 (change request, rejection), U4 (the client's rejection) |
| C-5 | `ClipRounds` (`clip-rounds.tsx`) | `{ rounds: Round[], audience: 'agency' \| 'clipper', reasons: ReasonCode[], locale, empty }` | the history, oldest first, as a list: the moment (`formatDateTime`), the side's word (`campaigns.side.*`; `system` for `by_system`), the past-tense word (`clips.decided.*`; `expired` for a system row), the reason's label in the reader's language (`LocalText`), the note (`FreeText`; not printed for a system row), and for `audience="agency"` the name in a `bdi`. `empty` is the sentence shown when there is no round | U1, U2 |
| C-6 | `TimeLeft`, `WaitedSince` (`time-left.tsx`) | `{ until, locale }` · `{ since, locale }` | `TimeLeft`: the deadline with `formatDateTime` and, from `spanOf`, "N days / hours / minutes left" or "the time has run out" (ICU plurals `clipParts.time.left`, `.passed`); `WaitedSince`: "waiting for N days / hours / minutes" (`clipParts.time.waited`). Computed on the server at render | U1, U2, U4 |
| C-7 | `ClipRow` (`clip-row.tsx`) | `{ platform, url, title: ReactNode, meta: ReactNode, chips?: ReactNode, actions?: ReactNode }` | `ReviewRow` with `ClipThumb` labelled by the platform's word, `link` = `ClipLink`, `status` = `chips`, `actions` as given. Rows sit in a `ul` inside a `Card` | U1, U2, U4 |
| C-8 | `ClipFacts` (`clip-facts.tsx`) | `{ clip, campaign, account, campaignHref?, locale }` (the three objects of `ClipDetail`) | a `DefinitionList`: platform, account (`Handle`), campaign (`LocalText`, a `Link` when `campaignHref`), submitted (`formatDateTime`), resubmitted (when set, with the count), instructions version | U1, U2 |
| C-9 | `ClipCountsList` (`clip-counts-list.tsx`) | `{ counts: ClipCounts, items: ('waiting' \| 'needs_changes' \| 'approved' \| 'rejected' \| 'awaiting_opinion')[] }` | a two-column `DefinitionList` of whole numbers (`formatCount`, class `num`) with the words of `clips.show.*` | the three campaign-page cards (U1, U2, U4) |

The instructions of a clip's version are shown with Module 4's `InstructionsView` (`versions={[detail.instructions]}`, `current={detail.instructions.version}`) inside a `Fold`; no new component (⚠ if its props do not take one `ClipperTerms`, F2 adds `ClipInstructions { instructions, locale }` in `components/clips/clip-instructions.tsx` and says so).

`clipParts` key groups: `link.*`, `dialog.*` (shared labels of C-4 are passed in by the screens; here only what the dialog says itself), `rounds.*`, `time.*`, `facts.*`, `counts.*`. **Files:** `components/clips/**` · `components/dev/clip-gallery.tsx` · `app/[locale]/(dev)/dev/components/page.tsx` (one added block) · `lib/i18n/messages/{ar,en}/{clipParts,gallery}.json` · `tests/unit/clip-components.test.ts` (render each component in both languages with `renderWithTexts` / `renderServer`; `ClipLink` carries the three `rel` words and no `Link`; `DecisionDialog` posts the two field names). **Done when** the four checks pass and the gallery was looked at in both languages at 360 and 1440, with `DecisionDialog` refused once and accepted once through a stand-in action.

# Part D — the screen slices (two batches; inside a batch in parallel, on disjoint files)

Batch A (U1, U2) is built, checked by the lead and committed before batch B (U3, U4) starts; batch B models its pages on batch A's. Each slice owns its page folders, one component folder and one pair of text files; it only reads F1 and F2. Where a slice changes a page of Module 4, the change is exactly the one named. **Definition of done for every screen slice:** the four checks pass for its files; with a throwaway look-spec every page was seen in Arabic at 360 and in English at 1440 in each state its table lists; every action it offers was carried out once and refused once in the browser; whatever was not seen is listed.

Standing of a clipper on U1's and U3's pages: `applied` → the page is `StandingNotice` (`components/clipper-campaigns/standing-notice.tsx`, kind as `components/clipper-campaigns/view.ts` derives it ⚠ read both) and nothing else; `suspended` and `banned` → the notice is the stage, own clips and accounts are listed under it read-only, with `myClipperProfile()`'s reason (P36).

## D.1 — U1: the clipper's clips (batch A)

**Files:** `app/[locale]/(panel)/clipper/clips/page.tsx` · `…/clipper/clips/submit/page.tsx` · `…/clipper/clips/[id]/page.tsx` · changed: `…/clipper/campaigns/[id]/page.tsx`, `…/clipper/campaigns/page.tsx` · `components/clipper-clips/{submit-form,link-hint,resubmit-form,clip-stage,campaign-clips-card}.tsx` · `lib/i18n/messages/{ar,en}/clipperClips.json`. Personas CL, CL2, CA, CS. Phone first.

**`/clipper/clips`**

| Aspect | Content |
|---|---|
| Guard, query | `requireClipper('/clipper/clips')`; `show` = `clipShowParam(…, clipShows)` (default `all`), `campaign` (a uuid, else ignored), `page` |
| Loaders | `myClips({ show, campaignId, page })`, `clipCounts({ side: 'clipper', campaignId })`, `submitChoices()` (for the empty state), `clipperCampaignName(campaignId)` (Module 4) when filtered |
| Header | title, lead; action: a link button "Submit a clip" → `/clipper/clips/submit` (approved only) |
| Stage | the first that applies: `needs_changes > 0` → that number, "clips need a change", "open each to read what to fix" · `waiting > 0` → that number, "awaiting a decision" · `total > 0` → the number accepted · else "no clips yet" |
| Sections | `FilterLinks` on `show` (keeps `campaign`) → when filtered by campaign: one line naming it (`LocalText`) with a link back to all → `Card` with a `ul` of `ClipRow`: title = the campaign's title as a `Link` to `/clipper/clips/<id>`; meta = `Handle` and the submitted day; chips = `ClipStatusChip`, and `TimeLeft` for `needs_changes` → `Pager` → `LaterNote` (`views`, `earnings`) |
| Empty | nothing at all, by the first that applies: no verified account → link to `/clipper/accounts`; no joined campaign → link to `/clipper/campaigns`; else → link to submit. Nothing in this filter → a sentence and a link to all |
| Text groups | `list.title`, `list.lead`, `list.submit`, `list.stage.*`, `list.filter.*`, `list.row.*`, `list.empty.*` |

**`/clipper/clips/submit`** (`?campaign=<id>` preselects a campaign that is open; anything else is ignored)

| Aspect | Content |
|---|---|
| Guard, loaders | `requireClipper(path)`; only an approved clipper gets the form; `submitChoices()` |
| Stage | how many joined campaigns take clips now (`standing === 'open'`); with none, "no campaign takes clips from you right now" |
| Form card | `submit-form` (client, `submitClipAction`, hidden `locale`). The server passes only `{ id, label: ReactNode, platforms }` per open campaign (label = `LocalText` title + `PlatformMarks`) and `{ id, platform, handle }` per verified account. Fields in order: `campaign_id` (radio group; preselected when given or when there is one) → `url` (one text field, `dir="ltr"`, `inputMode="url"`, no autocomplete) with `link-hint` under it → `social_account_id` (radio group of the accounts on the link's platform once the hint knows it, else on the chosen campaign's platforms; preselected when exactly one fits; with none, the sentence and link to `/clipper/accounts`) → the button "Submit the clip" → one sentence: the agency reviews it, the decision appears in My clips, and a link is accepted once in the whole network |
| `link-hint` (client) | from `readClipLink` as the person types, once the field holds 12 characters: recognised → "`{platform}` clip recognised"; a problem → that code's sentence from `errors`, as a hint, not an error. It never blocks sending: the database decides |
| Refusals | the form's sentence in an `Alert` above the fields; the field `fieldOfCode(code)` names gets `aria-invalid` and the focus; everything typed stays (P20). `TERMS_OUTDATED` adds a link to `/clipper/campaigns/<id>#join`; `RATE_LIMITED` says the minutes |
| Not open | under the form, the joined campaigns that take no clip now, each with its reason by `standing`: `paused`, `ended`, `closed`, `terms_outdated` (with the link to `#join` on the campaign page), `on_hold` |
| Empty | no joined campaign → `EmptyState` with a link to `/clipper/campaigns`; no verified account → `EmptyState` with a link to `/clipper/accounts` (the form is not drawn) |
| Text groups | `submit.title`, `submit.lead`, `submit.stage.*`, `submit.form.*`, `submit.hint.*`, `submit.notOpen.*`, `submit.empty.*` |

**`/clipper/clips/[id]`** — `requireClipper(path)` (any standing reads their own); `isUuid`; `clipDetail(id)` null or not `audience: 'clipper'` → `notFound()`; `reasonCodes()`. `view = clipperClipView(detail, now)`. Header: eyebrow the campaign's title, title `page.title` with the platform's word, `ClipStatusChip`, `BackLink` to `/clipper/clips`; `DoneAlert` for `submitted`, `resubmitted`. Sections: stage (`clip-stage`) → "The clip": `ClipLink` and `ClipFacts` (`campaignHref` = the campaign page) → for `fix`: card `id="fix"`: the reason's label, the note, `TimeLeft`, the sentence "fix it on the platform under the same link; the link cannot be changed here", and `resubmit-form` (client; optional `resubmit_note` with the hint that the reviewer reads it; hidden `clip_id`; button "I fixed it — resubmit"); when `can_resubmit` is false although the view is `fix` (account on hold), the form is replaced by the on-hold sentence → "Decisions": `ClipRounds audience="clipper"` → "Instructions you submitted under": `InstructionsView` in a `Fold` → `LaterNote`: `views`, `earnings` when approved; `appeal` when rejected or expired.

| `view` | Stage says |
|---|---|
| `waiting` | awaiting review, with `WaitedSince` |
| `in_review` | a reviewer is looking at it (no name) |
| `fix` | needs a change, `TimeLeft`, a button that jumps to `#fix` |
| `fix_passed` | the time to fix has run out; the clip will be closed as rejected |
| `approved` | accepted; `clips.noReading` |
| `rejected` | rejected, with the reason's label |
| `expired` | closed: the time to fix ran out |
| `suspended`, `reversed` | the state's word and one sentence (the agency is checking it / its acceptance was reversed) |

Never on these pages: a reviewer's name, the client's opinion, a number of views, an amount. Text groups: `page.title`, `page.stage.<view>.*`, `page.fix.*`, `page.rounds.*`, `page.instructions.*`.

**Changed pages of Module 4.** `clipper/campaigns/[id]/page.tsx`: `LaterNote` becomes `['views', 'earnings']`; after the content section, for anyone with a participation, `campaign-clips-card`: `ClipCountsList` (`waiting`, `needs_changes`, `approved`, `rejected`) from `clipCounts({ side: 'clipper', campaignId })`, a link "My clips in this campaign" → `/clipper/clips?campaign=<id>`, and by `submitStandingOf`: `open` → the button "Submit a clip" → `/clipper/clips/submit?campaign=<id>`; otherwise that standing's sentence (`campaignCard.notOpen.<standing>`). The page's existing lines under `clipperCampaigns.page.state.line` stay as they are and must not contradict the card (`submissions_closed` ↔ `closed`, `paused` ↔ `paused`, `end_passed` ↔ `ended`): no key of `clipperCampaigns.json` changes. `clipper/campaigns/page.tsx`: `LaterNote` becomes `['earnings']`. Text group `campaignCard.*`.

## D.2 — U2: the agency's review queue and clip page (batch A)

**Files:** `app/[locale]/(panel)/admin/review/page.tsx` · `…/admin/review/[id]/page.tsx` · changed: `…/admin/campaigns/[id]/page.tsx` · `components/admin-review/{queue-row,clip-stage,account-hint,decide-section,campaign-clips-card}.tsx` · `lib/i18n/messages/{ar,en}/adminReview.json`. Personas RV, CM, AO; FN and CY get not-found. Both pages call `await upkeep()` (`lib/campaigns/upkeep.ts`) before their loaders.

**`/admin/review`**

| Aspect | Content |
|---|---|
| Guard, query | `requireAgency('/admin/review', ['reviewer', 'campaign_manager'])`; `show` (`clipShows`, default `waiting`), `platform` (`platformParam`), `campaign` (uuid), `page` |
| Loaders | `reviewQueue({ show, campaignId, platform, page })`, `clipCounts({ side: 'agency', campaignId })`, `campaignName(campaignId)` (Module 4) when filtered |
| Stage | `waiting` as the figure, "clips awaiting a decision"; under it how long the oldest has waited (`WaitedSince` of the first row when the page shows `waiting`, page 1); 0 → "nothing is waiting" |
| Sections | `FilterLinks` on `show` (keeps `platform`, `campaign`) → `FilterLinks` on `platform` (all and the five; keeps the others) → the campaign line with a link back to all → `Card` with a `ul` of `queue-row` (a `ClipRow`): title = the clipper's name in a `bdi` and `Handle`; meta = the campaign's code and title (`LocalText`), then `WaitedSince` for waiting rows, the deadline (`TimeLeft`) for `needs_changes`, the decided day otherwise; chips = `ClipStatusChip`, `ResubmittedChip` when `resubmission_count > 0`, `OpinionChip` when `client_can_review` and the row waits, a mute chip "on it: {name}" / "on it: you" when someone started; action = one link button, "Review" for waiting rows and "Open" otherwise → `/admin/review/<id>` → `Pager` |
| Empty | nothing waits ("the queue is clear"); nothing in this filter |
| Text groups | `queue.title`, `queue.lead`, `queue.stage.*`, `queue.filter.*`, `queue.row.*`, `queue.empty.*` |

**`/admin/review/[id]`** — same guard; `isUuid`; `clipDetail(id)` null or not `audience: 'agency'` → `notFound()`; `reasonCodes()`; `nextWaitingClip(id)`. `offers = agencyClipOffers({ status, startedByMe, startedByName, roles: context.agency_roles })`. Header: eyebrow the campaign's code and title; title "Clip by {name}" (`bdi`); `ClipStatusChip`, `ResubmittedChip`; `BackLink` to `/admin/review`.

| Order | Section | Content |
|---|---|---|
| 1 | Stage (`clip-stage`) | `submitted`: awaiting a decision, `WaitedSince` · `in_review`: in review, who started ("you" or the name), `WaitedSince` · `needs_changes`: waiting for the clipper's fix, `TimeLeft` · `approved` / `rejected`: the word and the moment · `suspended` / `reversed`: the word |
| 2 | The clip | `ClipLink`; `ClipFacts` (`campaignHref` = `/admin/campaigns/<id>` only for `agencyHas(context, ['campaign_manager'])`); `account-hint`: the verified `Handle` with its profile link and verification day, then by `link_named_account` "the submitted link named this account" or "the submitted link named no account", and always "a name in a link proves nothing: open the clip and confirm this account published it (reason R7 otherwise)" |
| 3 | The clipper's note | `resubmit_note` as `FreeText`, when there is one |
| 4 | The client's opinion | only when `campaign.client_can_review`: `OpinionChip`, the latest `brand` round's reason label, note and name, and the sentence that the opinion does not decide |
| 5 | Decide (`decide-section`, `id="decide"`) | by `offers`: `start_review` / `take` → `CommandButton` (`startReviewAction`, hidden `clip_id`) · `approve` → `CommandButton` with `confirm` (question "accept this clip?", yes "Accept the clip", no `campaignParts.goBack`; `reviewClipAction`, hidden `clip_id`, `decision=approve`) · `request_changes` → `DecisionDialog` (reasons `reasonsFor('request_changes', 'agency', codes)`, note hint "the clipper reads this", confirm "Request the change", hidden `decision=request_changes`) · `reject` → `DecisionDialog` with `tone="danger"` (reasons for `reject`, confirm "Reject the clip"). `needs_changes`: no control, one sentence. Decided: what was decided, and a link to the next waiting clip or "the queue is clear" |
| 6 | Instructions, version N | Module 4's `InstructionsView` for the clip's version, open (the hashtags and the disclosure rule are what the reviewer checks), with the sentence that this is the version the clip was submitted under |
| 7 | Decisions so far | `ClipRounds audience="agency"` |
| 8 | – | `LaterNote` (`views`) |

A decision somebody else took meanwhile answers `INVALID_STATE` in the dialog or under the button; the page read again shows it. Text groups: `clip.title`, `clip.stage.*`, `clip.account.*`, `clip.note.*`, `clip.opinion.*`, `clip.decide.*`, `clip.next.*`, `clip.instructions.*`, `clip.rounds.*`.

**Changed page of Module 4.** `admin/campaigns/[id]/page.tsx`: `LaterNote` loses `clips` (the other five items stay); before it, when `stats !== null`, `campaign-clips-card`: `ClipCountsList` (`waiting`, `needs_changes`, `approved`, `rejected`) from `clipCounts({ side: 'agency', campaignId })`; a link "Open in the review queue" → `/admin/review?campaign=<id>&show=all` only for `agencyHas(context, ['reviewer', 'campaign_manager'])` (finance reads the numbers); and, while `waiting + needs_changes > 0`, the sentence that settlement waits until these clips are decided (BR-2.8). No entry in the page's section menu, no other file of Module 4. Text group `campaignCard.*`.

## D.3 — U3: accounts, both sides (batch B)

**Files:** `app/[locale]/(panel)/clipper/accounts/page.tsx` · `app/[locale]/(panel)/admin/accounts/page.tsx` · `components/accounts/{add-account-form,account-card,verify-steps,check-row}.tsx` · `lib/i18n/messages/{ar,en}/accounts.json`. Personas CL, CS, CA; RV, CY, AO; CM and FN get not-found on `/admin/accounts`.

**`/clipper/accounts`**

| Aspect | Content |
|---|---|
| Guard, loaders | `requireClipper('/clipper/accounts')`; `myAccounts()` |
| Stage | the number of verified accounts; with none: "your account is awaiting the agency's check" when one waits, else "no verified account yet — you need one to submit clips" |
| Accounts | one `account-card` each (one column on phones, two from `md`): the platform (`PlatformMarks`), `Handle` with its profile link, `AccountStateChip`, then by state — `unverified`: `verify-steps` (the code, large, as `<span><bdi dir="ltr">` with class `num`; three numbered steps: open your profile on the platform; put this code in your bio; press the button) and `CommandButton` "I placed the code" (`requestCheckAction`) · `waiting`: "the agency will look at your profile; keep the code in your bio until then", the code, since when · `refused`: an `Alert` (tone `no`) with `check_note` as `FreeText`, the code again, `CommandButton` "Ask again" · `verified`: the verification day and "you can take the code out of your bio now". Remove: `CommandButton` with `confirm` and `variant="danger"` (`removeAccountAction`) unless `in_use`, which shows "clips were submitted from this account, so it stays" |
| Add | card "Add an account" (approved only): `add-account-form` (client, `addAccountAction`): `platform` (a `SelectField` of the five) → `handle` (`dir="ltr"`, hint "the account's name or its profile link") → `Check` named `account_consent` with `clips.consent.label` and, small, `clips.consent.draft` → the button. One sentence: a changed name on the platform is a new account here (P19) |
| States | empty (an `EmptyState` saying why an account is needed, above the form) · `ACCOUNT_TAKEN` and its `own` variant · `TOO_MANY_ACCOUNTS` · `RATE_LIMITED` · a wrong handle (field sentence) · on hold: no add form, no check or ask-again button, one sentence |
| Text groups | `mine.title`, `mine.lead`, `mine.stage.*`, `mine.card.*`, `mine.steps.*`, `mine.add.*`, `mine.remove.*`, `mine.empty.*` |

**`/admin/accounts`**

| Aspect | Content |
|---|---|
| Guard, loaders | `requireAgency('/admin/accounts', ['reviewer', 'community'])`; `accountsQueue()` |
| Stage | the number waiting ("200 or more" at 200); 0 → "nothing to check" |
| Sections | a how-to card (three lines: open the profile; look for the code in the bio; verified if it is there, otherwise not verified with a note the clipper will read) → `Card` with a `ul` of `check-row`: the clipper's name (`bdi`), the platform's word, `Handle`, an external link "Open the profile" (`profile_url`, `target="_blank" rel="noopener noreferrer nofollow"`), "code to look for" with the code large and left-to-right beside the handle, `WaitedSince` the request, "has {n} verified accounts already"; actions: `CommandButton` "Verified" with `confirm` (`checkAccountAction`, hidden `account_id`, `verdict=verified`) and `ReasonDialog` "Not verified" (its field `reason` is the note; hidden `account_id`, `verdict=refused`; reason hint "the clipper reads this") |
| Empty, stale | nothing waits; an account somebody else just handled answers `INVALID_STATE` and disappears on the next read |
| Text groups | `queue.title`, `queue.lead`, `queue.stage.*`, `queue.how.*`, `queue.row.*`, `queue.verify.*`, `queue.refuse.*`, `queue.empty.*` |

The agency never opens the profile for the person and the server never fetches it: the row gives the link, the reviewer looks.

## D.4 — U4: the client's clips (batch B)

**Files:** `app/[locale]/(panel)/brand/clips/page.tsx` · changed: `app/[locale]/(panel)/brand/campaigns/[id]/page.tsx` · `components/brand-clips/{clips-stage,clip-row,opinion-actions,campaign-clips-card}.tsx` · `lib/i18n/messages/{ar,en}/brandClips.json`. Personas BO, BV, BM.

**`/brand/clips`**

| Aspect | Content |
|---|---|
| Guard, query | `const { context, brand } = await requireBrand('/brand/clips')`; `show` (`brandShows`, default `all`), `campaign` (uuid), `page` |
| Loaders | `brandClips(brand.org_id, { show, campaignId, page })`, `clipCounts({ side: 'brand', orgId: brand.org_id, campaignId })`, `reasonCodes()`, `campaignName(campaignId)` when filtered (null → the filter is ignored) |
| Header | eyebrow the client's name (`LocalText`); title; lead: the agency decides on every clip, and where a campaign allows it the client may give its opinion before that |
| Stage | for someone who may give an opinion and `awaiting_opinion > 0`: that number, "clips await your opinion", a button to `?show=awaiting` · else the total with the number accepted · none → "no clips yet" |
| Sections | `FilterLinks` on `show` (`awaiting` only for someone who may give an opinion; keeps `campaign`) → the campaign line → one muted line when a listed campaign has the opinion off ("for these campaigns the agency decides alone"), and one for BM ("you can read the clips; giving an opinion needs the review-clips permission") → `Card` with a `ul` of `clip-row` (a `ClipRow`): title = `Handle` (never the clipper's name); meta = the campaign's title and the submitted day; chips = `ClipStatusChip`, the reason's label for a rejected clip (`LocalText` from `reasonCodes()`), and, when `client_can_review`, the client's own opinion in this section's words (`list.opinion.approve` "your side accepted it", `.reject`, `.none`); actions = `opinion-actions` when `brandClipOffers(clip, brand)` is not empty: `CommandButton` "Accept" with `confirm` (`clientOpinionAction`, hidden `clip_id`, `decision=approve`) and `DecisionDialog` "Reject" (reasons `reasonsFor('reject', 'brand', codes)`, note hint "the agency reads this; the clipper does not", body "your opinion is recorded; the agency takes the decision", confirm "Reject the clip") → `Pager` → `LaterNote` (`views`) |
| Empty | none yet; none in this filter; nothing awaits your opinion |
| Text groups | `list.title`, `list.lead`, `list.stage.*`, `list.filter.*`, `list.row.*`, `list.opinion.*`, `list.notes.*`, `list.empty.*` |

Never on this page: the clipper's name or anything else about the person, the note the agency wrote to the clipper, a reviewer's name, a number of views, an amount.

**Changed page of Module 4.** `brand/campaigns/[id]/page.tsx`: `LaterNote` becomes `['views', 'report']`; before it, when `stats !== null`, `campaign-clips-card`: `ClipCountsList` (`waiting`, `approved`, `rejected`, and `awaiting_opinion` when the campaign's `client_can_review`) from `clipCounts({ side: 'brand', orgId, campaignId })`, a link "This campaign's clips" → `/brand/clips?campaign=<id>`, and one sentence saying whether the client's opinion is on for this campaign. No other file of Module 4. Text group `campaignCard.*`.

# Part E — integration, tests, documents (each alone, in this order)

## E.1 — I1: integration

From its stage on, I1 may change any Module 5 file, and the named Module 4 pages, to repair a fault between slices; it lists every such change.

| Step | What |
|---|---|
| 1 | The six section files are filled with identical keys in both languages; `npm run i18n:index` changes nothing. |
| 2 | The five menu entries open for the roles of A.1 and for nobody else: FN not-found on both queues; CY opens `/admin/accounts`, not-found on `/admin/review`; CM opens `/admin/review`, not-found on `/admin/accounts`; RV and AO open both. The catch-all `[section]` pages no longer answer for them. |
| 3 | `tests/e2e/site.spec.ts`: the "not built" check (about line 233) points at a section that is still planned — `/brand/reports` — wherever Module 4 left it ⚠; the reviewer's `/admin/review` check (about line 142) still expects 200. |
| 4 | `npm run verify` (typecheck, lint, conventions, unit, database tests, production build); output kept. |
| 5 | The walk, on the production build: every page of A.1 as every persona of A.3 that may open it and one that may not, in both languages at 360 and 1440, with clips made by `clip-world` in each of its seven targets and accounts in each of the four states; each `DecisionDialog` and the `ReasonDialog` of `/admin/accounts` refused once and accepted once; every refusal sentence of the submit form seen once (the codes of B.1 that `fieldOfCode` maps). |
| 6 | Across slices: one word and one tone per state (A.4); `TimeLeft` and `WaitedSince` read the same on all three panels; the four `LaterNote`s no longer name clips; the clipper's campaign page and the submit page say the same about whether a campaign takes clips; the HTML of the clipper's pages holds no reviewer's name and no client opinion, the HTML of `/brand/clips` no clipper name; every anchor to a clip or a profile carries the three `rel` words and `target="_blank"`; a search of `lib/` and `app/` finds no `fetch` of a submitted address; no page shows a view number or an amount; no console error. |

**Files:** `tests/e2e/site.spec.ts` (changed) · whatever it repairs. **Done when** `npm run verify` passes and the walk's findings are fixed or listed as open.

## E.2 — T1: stack tests through the real services

T1 runs `npm run test:stack`, which empties the shared database: it works alone. Calls go through the Data API with each persona's own token (`as(person, name, args)` of `campaign-world`, people and clips from `clip-world`); reader answers are passed through the functions of `lib/clips/narrow.ts`. It leaves Module 4's stack files as they are (⚠ `campaign-commands.test.ts`, `campaign-refusals.test.ts`, `upload-path.test.ts` may not exist yet).

**Files:** `tests/stack/clip-commands.test.ts` · `tests/stack/clip-refusals.test.ts`.

| File | Asserts |
|---|---|
| `clip-commands` | the whole path as the people themselves: add an account → ask for the check → CY verifies → join → submit → RV starts the review → requests a change → CL resubmits → RV accepts; a rejection with R1 and with R7; the client's opinion in both orders against the agency's decision (status follows the agency, both rows stay); every equivalent form of one link (one key letter of `clip-links.ts` per platform) after the first is `CLIP_DUPLICATE`, with detail `own` for the same clipper and none for another; each reader's rows pass their `…Of` function, `clip_detail` for both audiences, `clip_counts` for the three sides; `runDueClips()` rejects a clip whose deadline was moved back with SQL (R6, no reviewer) and returns 0 the second time; `cron.job` holds `clipmode-clips-due` exactly once; **Module 4's open end:** a completed campaign with a clip submitted through the command is `SETTLE_BLOCKED` with `clips_in_review`, also while the clip awaits a fix, and settles once the clip is decided; `countAttempt('clip_submit_attempt', subject)` refuses after the bucket's limit (setting lowered for the test and restored); the fourth accepted submission under a `clip_submit` limit of 3 is `RATE_LIMITED` by a direct call |
| `clip-refusals` | insert, update and delete on `clips`, `clip_reviews`, `social_accounts` through the Data API are refused (`42501`) for every signed-in persona; FN and CY: `cmd_clip_review` `FORBIDDEN`; BO, CL, an outsider: `NOT_FOUND`; CM: `cmd_social_account_verify` `FORBIDDEN`; BM: `cmd_clip_client_review` `FORBIDDEN`; another client's owner: `NOT_FOUND`; RV: `cmd_clip_client_review` `FORBIDDEN`; opinion off: `CLIENT_REVIEW_OFF`; CA and CS cannot submit, CS cannot resubmit (`CLIPPER_NOT_APPROVED`); CL2 gets null from `clip_detail` of CL's clip and no row of it from `clips`; CL reads no `brand` row of `clip_reviews`; `brand_clips` with another client's `p_org` has no row; `clip_review_queue` and `social_accounts_queue` have no row for FN, BO, CL; an anonymous caller gets nothing; nobody signed in can call `cmd_run_due_clips`; **TEST-PLAN §7:** with a listener the test opens on a local port, `cmd_clip_submit` of `http://127.0.0.1:<port>/@a/video/7301234567890123456` is `CLIP_LINK_UNSUPPORTED` and the listener received no request; text payloads (`<script>`, `' or 1=1--`) in the note, the resubmission note and the handle are stored as text or refused by the handle rule, never executed |

**Done when** `npm run test:stack` passes twice in a row (`direct-api.test.ts` included: it reads the access matrix); every refusal named here that could not be produced is listed with the reason.

## E.3 — T2: browser journeys, quality checks, reference screenshots

**Files:** `tests/e2e/clips.spec.ts` · `tests/e2e/clips-opinion.spec.ts` · `tests/e2e/fixtures.ts` (changed: re-export of `clip-world`; `makeBrandMember(orgId, permissions)` and `makeClipper('suspended')` if Module 4's T2 has not added them ⚠) · `tests/e2e/quality.spec.ts` · `tests/e2e/screenshots.spec.ts` (both changed). Texts are read from the message files. Every step also holds: no console error (`watchConsole`), no dialog of the browser (`page.on('dialog')` never fires). Wait for the page's scripts before pressing buttons.

**Journey ر٢ (part) with the fix loop and ر٣ (part) — `clips.spec.ts`.** Data: `campaignAt('active')`; CL and CL2 approved; CL2 has a verified account and has joined.

| # | Persona | Does | Assertion |
|---|---|---|---|
| 1 | CL, Arabic, 360 | opens `/clipper/accounts`, types a TikTok handle with `@`, sends without the consent | the sentence of `account_consent`; the handle is still in the field |
| 2 | CL | ticks the consent, adds | a card with the handle without `@`, chip `clips.accountState.unverified`, and a code beginning `CM-` |
| 3 | CL | presses "I placed the code" | chip `waiting` |
| 4 | CY | opens `/admin/accounts` | the stage shows 1; the row shows the same handle and the same code |
| 5 | CY | presses "Verified", confirms | the row is gone; the stage says nothing waits |
| 6 | CL | opens `/clipper/accounts` | chip `verified`; the code is no longer on the page |
| 7 | CL | opens the campaign, joins (Module 4's `#join`), follows "Submit a clip" on the clips card | the submit page with this campaign chosen and the account chosen |
| 8 | CL, keyboard only | types `https://vm.tiktok.com/ZMabc123/`, sends | the sentence of `CLIP_LINK_SHORT`; the field keeps the link and has the focus |
| 9 | CL | types `http://127.0.0.1:<port>/@a/video/7301234567890123456` (a listener of the test), sends | the sentence of `CLIP_LINK_UNSUPPORTED`; the listener received no request |
| 10 | CL | types a valid TikTok link with tracking parameters, sends | lands on `/clipper/clips/<id>` with the done message; chip `submitted`; the shown address has no parameter; the page has no view number and not `clips.noReading` |
| 11 | CL | submits the same clip as `http://m.tiktok.com/v/<id>.html` | the sentence of `CLIP_DUPLICATE_own` |
| 12 | CL2 | submits the same clip as the `/embed/v2/<id>` form | the general sentence of `CLIP_DUPLICATE`; nothing about whose it is |
| 13 | RV | opens `/admin/review` | stage 1; the row names CL and the handle; FN and CY opening this address get not-found |
| 14 | RV | opens the clip, starts the review, opens "Request a change" and confirms empty | the stage says "you"; the sentences of `reason_code` and `review_note`; the dialog stays open |
| 15 | RV | chooses F1, writes a note, confirms | chip `needs_changes`; no decision control is left |
| 16 | CL | opens the clip | the reason's label, the note, the time left; the page's text does not contain RV's name |
| 17 | CL | resubmits with the note `<script>alert(1)</script>` | chip `in_review`; the done message |
| 18 | RV, English | opens the queue and the clip | the row carries the Resubmitted chip; the note is shown as text; accepts and confirms: chip "Accepted"; the page says the queue is clear |
| 19 | CL | opens the clip | chip `approved`, `clips.noReading`, both rounds in the decisions |
| 20 | CL2, then CM, then FN | CL2 submits another clip; CM ends the campaign with Module 4's control on its page (⚠ if that journey step is not in the tree, through `campaign-world`); FN presses settle | the refusal lists `campaigns.missing.clips_in_review`; CM's campaign page card shows 1 waiting and the sentence that settlement waits |
| 21 | RV | rejects CL2's clip with R1 and a note | chip `rejected` |
| 22 | CL2 | opens the clip | the reason's label and the note; the later-note names the appeal; no appeal control |
| 23 | FN | settles | the settled answer (Module 4's `#funding`) |

**Journey of the client's opinion, expiry and standing — `clips-opinion.spec.ts`.**

| # | Persona | Does | Assertion |
|---|---|---|---|
| 1 | BO, Arabic | `clipAt('submitted', { clientCanReview: true })`; opens `/brand/clips` | the stage says 1 clip awaits an opinion; the row shows the handle and not the clipper's name |
| 2 | BO | opens "Reject", confirms empty, then chooses R2 and writes a note | first the two field sentences; then the row shows the client's own rejection and still chip `submitted` |
| 3 | BM | opens the page | the row, no button, the read-only line |
| 4 | RV | opens the clip | the client's opinion chip (reject), its reason label and note; accepts anyway |
| 5 | BO, switches to English on the page | reads the row | "Accepted" and the client's own rejection, both; no opinion button |
| 6 | CL | opens the clip | accepted; the page's text holds neither BO's note nor the opinion chip's words |
| 7 | BO | a clip of a campaign without client opinion | no button; the line that the agency decides alone; a direct `cmd_clip_client_review` answers `CLIENT_REVIEW_OFF` |
| 8 | CL | `clipAt('needs_changes')` with the deadline moved back by SQL; opens the clip | the stage says the time has run out; no resubmit form |
| 9 | test, then CL | calls `runDueClips()` (the page's own `upkeep` runs at most every five minutes); CL reloads | chip `rejected`, the label of R6, side "System", no note |
| 10 | CS | a suspended clipper with a clip awaiting a fix opens it | the on-hold sentence instead of the form; `/clipper/clips/submit` shows the standing notice and no form |
| 11 | CL, keyboard only | on a second `needs_changes` clip: tab to the note, type, submit | chip `in_review` |

**Quality checks** (`quality.spec.ts`; each page in both languages at 360, 768 and 1440 with the checks the file applies to panel pages).

| Page | As | Data |
|---|---|---|
| `/clipper/accounts` | CL | one account in each of the four states |
| `/clipper/clips`, `/clipper/clips/submit` | CL | two joined campaigns (one open, one paused), a verified account, clips in three states |
| `/clipper/clips/[id]` | CL | one `needs_changes` clip; one rejected |
| `/admin/review` | RV | waiting, resubmitted and decided clips; one with a client opinion |
| `/admin/review/[id]` | RV on a waiting clip with an opinion; CM on a decided one | as named |
| `/admin/accounts` | CY | two accounts waiting |
| `/brand/clips` | BO; BM | clips of a campaign with the opinion on and one with it off |
| `/clipper/campaigns/[id]`, `/admin/campaigns/[id]`, `/brand/campaigns/[id]` | CL joined; CM; BO | an active campaign with clips (the new cards) |

**Reference screenshots** (`screenshots.spec.ts`; Arabic and English, 360 and 1440). `brand-section-not-built` moves to `/brand/reports` and `admin-section-not-built` to `/admin/views`.

| Name | Page, persona, data |
|---|---|
| `clipper-accounts`, `clipper-accounts-empty` | CL with the four states; a new CL |
| `clipper-clips`, `clipper-clips-empty` | CL with clips in five states; CL with a verified account and no clip |
| `clipper-clip-submit`, `clipper-clip-submit-refused` | the form; the form after a short link |
| `clipper-clip-waiting`, `clipper-clip-fix`, `clipper-clip-approved`, `clipper-clip-rejected`, `clipper-clip-expired` | the clip page in each view |
| `admin-review`, `admin-review-empty` | RV with a mixed queue; RV with nothing waiting |
| `admin-review-clip-waiting`, `admin-review-clip-dialog`, `admin-review-clip-decided` | RV: a waiting clip with a client opinion; the rejection dialog open with its field sentences; a decided clip |
| `admin-accounts`, `admin-accounts-empty` | CY |
| `brand-clips`, `brand-clips-readonly`, `brand-clips-empty` | BO with an awaiting clip and a decided one; BM; a new BO |
| `clipper-campaign-clips-card`, `admin-campaign-clips-card`, `brand-campaign-clips-card` | the three campaign pages with their new card |

**Done when** `npm run verify:stack` passes (it empties the database: T2 works alone) with Module 4's journeys still green ⚠, and the screenshots were looked at one by one; anything that looks wrong is fixed or listed.

## E.4 — R1: documents (last)

| File | What |
|---|---|
| `docs/reports/MODULE-05-REPORT.md` | in Arabic, in the shape of the earlier module reports: what was built, what was tested and what it printed, what was not tested (that a clip really belongs to an account; its quality; any platform connection), the provisional decisions P1–P39, the known limits (P8, P10, P13, P29, short links, no flag on a refused duplicate), the open questions |
| `docs/specs/DATABASE-SCHEMA.md` | §2 and §4: the new columns, the nullable `reviewer_id` and its check, the guard; §9: the client reads the visible handle through `brand_clips`, the clipper reads only the agency's review rows |
| `docs/specs/API-SPECIFICATION.md` | §2.2 the new codes; §3.3 and §3.4 the commands as built (names, `clip.startReview`, the request-check step, no `idempotency_key`); §4 the readers; §6 the two buckets |
| `docs/specs/SECURITY-PLAN.md` | the table of secret-key functions gains `runDueClips`; §3.4: the link is parsed in the database and never opened; the consent record (P15) |
| `docs/specs/BUSINESS-RULES.md` | only the reason-code list (R7) and §11 (the new settings), each marked provisional |
| `platform/README.md`, `platform/docs/DEVELOPER-GUIDE.md` | `lib/clips/**`, `components/clips/**`, `tests/support/clip-world.ts`, `supabase/tests/clip-links.ts` as the one list of links for both parsers, detail sentences (`<CODE>_<detail>`), the new navigation entries |

`CLAUDE.md` and `PROGRESS.md` belong to the lead. The repository is public: no secrets, no client data, no model names, no session links.

# Part F — slices and open risks

| Id | Title | Stage | Owns (under `platform/` unless it starts with `docs/`) | Depends on |
|---|---|---|---|---|
| D0 | database | 0 | `supabase/migrations/20261222001800_clip_review.sql` · `supabase/tests/{clips.test,clip-links}.ts` · changes in `supabase/tests/{access-matrix,world,records.test,campaigns.test}.ts`, `supabase/tests/shim/**` · `lib/supabase/database.types.ts` | – |
| F1a | server layer, pure part | 1 | `lib/errors.ts` · `lib/action-helpers.ts` · `components/auth/use-form-messages.ts` · `lib/validation/clips.ts` · `lib/clips/{vocabulary,types,tones,narrow,offers,link,time}.ts` · `lib/panel/nav.ts` · `lib/i18n/messages/*/{clips,errors,fieldErrors,panel,campaignParts}.json` · `lib/i18n/messages/index.ts` · `tests/unit/{clip-link,clip-validation,clip-offers,clip-narrow,clip-texts,errors,form-messages,panel-nav}.test.ts` (it also creates the five empty section pairs, which belong to their slices from then on) | D0 |
| F1b | server layer, database part | 2 | `lib/clips/{actions,account-actions,data,account-data}.ts` · `lib/supabase/system.ts` · `lib/campaigns/upkeep.ts` · `tests/support/clip-world.ts` · `tests/unit/{clip-actions,campaign-upkeep}.test.ts` | F1a |
| F2 | shared components | 3 | `components/clips/**` · `components/dev/clip-gallery.tsx` · `app/[locale]/(dev)/dev/components/page.tsx` · `lib/i18n/messages/*/{clipParts,gallery}.json` · `tests/unit/clip-components.test.ts` | F1a (may run beside F1b) |
| U1 | clipper: clips | 4 | `app/[locale]/(panel)/clipper/clips/**` · `app/[locale]/(panel)/clipper/campaigns/[id]/page.tsx` · `app/[locale]/(panel)/clipper/campaigns/page.tsx` · `components/clipper-clips/**` · `lib/i18n/messages/*/clipperClips.json` | F1b, F2 |
| U2 | agency: review | 4 | `app/[locale]/(panel)/admin/review/**` · `app/[locale]/(panel)/admin/campaigns/[id]/page.tsx` · `components/admin-review/**` · `lib/i18n/messages/*/adminReview.json` | F1b, F2 |
| U3 | accounts, both sides | 5 | `app/[locale]/(panel)/clipper/accounts/**` · `app/[locale]/(panel)/admin/accounts/**` · `components/accounts/**` · `lib/i18n/messages/*/accounts.json` | batch A committed |
| U4 | client: clips | 5 | `app/[locale]/(panel)/brand/clips/**` · `app/[locale]/(panel)/brand/campaigns/[id]/page.tsx` · `components/brand-clips/**` · `lib/i18n/messages/*/brandClips.json` | batch A committed |
| I1 | integration | 6 | `tests/e2e/site.spec.ts` · repairs in Module 5's files and the four changed pages | U1–U4 |
| T1 | stack tests | 7 | `tests/stack/clip-*.test.ts` | I1 |
| T2 | journeys, quality, screenshots | 8 | `tests/e2e/clips*.spec.ts` · `tests/e2e/{fixtures,quality.spec,screenshots.spec}.ts` | T1 |
| R1 | documents | 9 | `docs/reports/MODULE-05-REPORT.md` · `docs/specs/**` · `platform/README.md` · `platform/docs/DEVELOPER-GUIDE.md` | all |

A screen slice may add one unit test file named after its component folder (`tests/unit/<folder>.test.ts`). **Nobody changes:** migrations `…000100` to `…001700`; `supabase/config.jsonc`, `package.json`, `playwright.config.ts`, `next.config.ts`, `vitest.config.ts`; the three catch-all `[section]` pages; `components/ui/**`, `components/campaigns/**`, `components/team/**`, `components/panel/**`; `lib/campaigns/**` other than `upkeep.ts`; `lib/validation/campaigns.ts`; `lib/auth/**`; `lib/panel/{data,metadata}.ts`; every Module 4 page, component folder and text section other than the files named above; Module 4's stack tests and journeys (`tests/stack/campaign-*.test.ts`, `upload-*.test.ts`, `tests/e2e/campaigns*.spec.ts`); `CLAUDE.md`, `PROGRESS.md`. An engineer who believes one of them has to change stops and says so.

**Open risks**

1. **Written by reading.** No command of this brief exists yet; every name in Parts B to E rests on D0 building Part D0 as written. The contract file is the correction point: F1a and F1b read it first, and a difference there outranks this brief.
2. **D0 is large** (eleven commands, seven readers, the parser, the guard, about forty test groups and four concurrency tests). If it has to be cut, the clean line is a second migration `…001900`: first schema, parser, guard, submission and accounts with their tests; then review, opinion, expiry, readers, policy and matrix.
3. **The parser is platform knowledge, not verified online** (ground §4): id lengths are tolerant on purpose, some forms are marked uncertain there, and platforms change their addresses. A rightful link the parser does not know is refused as invalid; the remedy is one more row in `clip-links.ts` and one more pattern, in both parsers.
4. **Two parsers.** The TypeScript twin gives hints only and the database decides; they are held together by one list of links. A form outside the list may get a hint that differs from the database's answer.
5. **A handle in a link proves nothing** (ground §4.3), and handle-less forms are accepted: BR-3.3 rests on the reviewer's eye, the R7 code and the hint of P34.
6. **Duplicates the key cannot see:** a re-upload, a repost, a second video in one post; and a rejected clip keeps its key (P8), so a wrong-account submission can lock the real owner out until support acts.
7. **Expiry has no scheduler where `pg_cron` is missing** (P28): then a clip past its deadline is rejected only when an agency page runs `upkeep()`; meanwhile the clipper's page already says the time has run out and the command refuses the resubmission. Settlement waits for that run.
8. **The submission limit counts accepted clips**, because a refusal rolls the command's count back; attempts are limited only by the action's second bucket, which a direct caller of the Data API does not meet. Duplicate probing by a direct caller is therefore unlimited: an oracle for "was this link submitted", nothing more.
9. **The soft claim does not lock** (P1): two reviewers can open one clip; the second decision gets `INVALID_STATE`. Nobody can release a claim; it ends with the decision.
10. **Row access is wider than the screens:** a client's member can read through the Data API the notes and reviewer ids of `clip_reviews` rows of its campaigns (unchanged policy); a clipper can read `reviewer_id` (an id, no name) on the agency's rows. The screens show neither (P32, S4).
11. **Red between stages.** From F1a until the screens land, five menu entries answer 404; the browser suite's "not built" checks point at built pages until I1 and T2. Nobody runs the browser suite in between.
12. **Module 4 is not closed while this is written** ⚠: its stack tests, journeys and fixture additions (`makeBrandMember`, `makeClipper('suspended')`) may not exist; `site.spec.ts` and `screenshots.spec.ts` may already have moved their "not built" targets; T1, T2 and I1 check the tree first.
13. **`npm run test:stack` and `db reset` empty the shared database** and sign everybody out: one careless run during stages 4 and 5 wipes every look-spec's data. Look-specs make their own data every time.
14. **Small honest gaps:** nothing tells the agency a clip or a check request arrived except the queues' own numbers; a clipper who leaves a campaign keeps the clips and may still resubmit; a YouTube handle in another script cannot be linked (P29); the consent wording is a draft; the reason-code command has no screen; average decision time is not shown; nothing is recorded when a duplicate or a foreign handle is refused (Module 6's flags).
