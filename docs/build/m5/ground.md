# Module 5 — clip review («مراجعة المقاطع»): ground map

Prepared 2026-12-23 by reading the files only; nothing was run against the database. Repository `/home/user/nn`, HEAD `a158eb1`.
Paths: specs = `docs/specs/`, migrations = `platform/supabase/migrations/202612220NNNNN_*` cited as **0004**, **0015**, … (last existing: **0017**).
Short names: BR = BUSINESS-RULES, API = API-SPECIFICATION, DB = DATABASE-SCHEMA, SEC = SECURITY-PLAN, TP = TEST-PLAN, RM = IMPLEMENTATION-ROADMAP, PRD = PRODUCT-REQUIREMENTS, ARCH = SYSTEM-ARCHITECTURE, DS = DESIGN-SYSTEM, MBP = MASTER-BUILD-PROMPT, DG = `platform/docs/DEVELOPER-GUIDE.md`.
"Proposed" = this document's suggestion, not a decision. M4 is still being built: re-check `lib/errors.ts`, `lib/panel/nav.ts` and the last migration number before starting.

## 1. Requirements

Scope: **M5** = build now · **HOOK** = leave a place for it · **LATER (Mn)** = another module.

### 1.1 Clip rules (BR §3)

| Id | Rendering | Scope |
|---|---|---|
| BR §3 diagram | submitted → in review → approved → (suspended) → reversed; in review → needs changes → (resubmitted) → in review; → rejected → appeal → stays rejected / approved | M5 for submitted, in_review, needs_changes, approved, rejected; suspended/reversed/appeal HOOK |
| BR-3.1 | Submission only by an approved clipper, joined to the campaign, with a verified social account, on one of the campaign's platforms, while the campaign is active and submissions are open | M5 |
| BR-3.2 | The link is turned into (platform, clip id). «التكرار مرفوض على مستوى النظام كله، لا الحملة فقط» — refused system-wide, not only per campaign | M5 |
| BR-3.3 | The clip must be published from that same verified account. A breach is a rejection reason | M5 |
| BR-3.4 | The clip is tied to the instructions version in force at the moment of submission | M5 |
| BR-3.5 | Decision: approve, request changes, reject. **Reject and request-changes need a reason code and a sentence of explanation** | M5 |
| BR-3.6 | "Needs changes" allows resubmitting the same link within `fix_window_hours` (proposed 72); after that it is rejected automatically with the window-expired code | M5 |
| BR-3.7 | If `client_can_review` is on, the client may accept or reject. The agency's decision prevails on conflict, and both are recorded | M5 |
| BR-3.8 | A clip submitted before submissions closed is reviewed and counted even if reviewed after closing | M5 (review); counting LATER (M6) |
| BR-3.9 | "Suspended" freezes counting and payout during a fraud inquiry; ends as approved or reversed | HOOK (M6): transitions and enum values only |
| BR-3.10 | Deleting the clip from the platform inside the earning window stops its counting; what was released is recovered only by a fraud decision | LATER (M6) |
| BR §3 codes | Initial, editable: F1–F3 fixable, R1–R6 reject, X1–X2 fraud. R6 = «انتهت مهلة التعديل» | M5 (use); F3/R5 only bite with audience proof (M6) |

### 1.2 Other business rules that bind

| Id | Rendering | Scope |
|---|---|---|
| BR §1 roles | reviewer: review queue and entering views; community: clipper requests, support; campaign_manager: clients, campaigns, fraud and appeal decisions; brand_member: what the owner grants, incl. reviewing clips | M5 |
| BR-1.2 | Whoever approved a clip does not approve a withdrawal containing its reward (`require_dual_control`) | HOOK: agency approval must name its `reviewer_id` |
| BR-1.3 | No agency employee is a clipper with the same email **or the same social account** | Email side exists (0010 triggers); social side cannot be enforced (§6 O13) |
| BR-2.5 | Paused: new submissions stop; review and counting of what was submitted continue | M5 |
| BR-2.7 | On completion submissions close for good | M5 |
| BR-2.8 | No settlement while a clip is under review or an appeal is open | Exists in `cmd_campaign_settle`; M5 must not let a clip hang forever |
| BR-2.10 | Active/paused → cancelled: submissions close; what was counted stays due | M5: such clips still get a decision (§6 O9) |
| BR-2.12 | New prices/limits never apply to a clip submitted earlier | M5: `terms_version` is fixed at submission, unchanged by resubmission |
| BR-2.13 | At `close_submissions_pct` spent or reserved, new clips are not taken; the campaign stays active | M5 checks `submissions_closed_at`; the trigger comes from M6 reservations |
| BR-4.5 | Earning window runs from **submission** | HOOK: never reset `submitted_at` on resubmission |
| BR-4.6 | Every view number shows source and time | HOOK: M5 screens show no view number, or "no reading yet" |
| BR-4.7 | Audience condition proven by a screen recording reviewed by the reviewer | LATER (M6) |
| BR-5.4 | While under review the possible value is reserved; approval turns it into due, rejection returns it | HOOK: one internal transition function where M6 attaches reserve/release/accrue |
| BR-6.3 / 6.4 | Reserve for review / release on rejection: automatic | HOOK (same place) |
| BR-7.1 | Signals that open a flag automatically, incl. «حساب واحد يُربط بأكثر من كليبر، رابط مكرر» | HOOK (§3.6): a refused command rolls back, so the signal needs its own path |
| BR-7.4 | The system points, never judges: no automatic rejection because of a signal | M5: a handle mismatch or duplicate refuses the *submission*; it never rejects a clip |
| BR-7.5 / 7.6 | Appeal against rejection within `appeal_window_days`; decided by someone other than the original decider | HOOK: keep `decided_at` and `reviewer_id`; build in M7/M8 |
| BR-8.2 | Joining requires accepting the current instructions version, recorded | Exists; decides `TERMS_OUTDATED` at submission (§6 O2) |
| BR-8.4 | Suspension prevents submitting and withdrawing | M5 |
| BR §9 | Notify the clipper on every decision on their clip; the client when clips await their opinion | M5 (rows in `notifications`; the inbox is M10) |
| BR §11 | `fix_window_hours` 72 and `rate_limits` are settings; no value in code | M5 |

### 1.3 API, security, schema, tests, design

| Source | Item | Scope |
|---|---|---|
| API §3.4 | `clip.submit` — clipper — `campaign_id`, `url`, `social_account_id` — BR-3.1–3.4 | M5 |
| API §3.4 | `clip.resubmit` — clipper — `clip_id`, note — BR-3.6 (no URL argument) | M5 |
| API §3.4 | `clip.review` — `reviewer`, `campaign_manager` — decision, reason code, note — BR-3.5 | M5 |
| API §3.4 | `clip.clientReview` — client with `review_clips` — decision, reason — BR-3.7 | M5 |
| API §3.4 | `clip.suspend` / `reinstate` (BR-3.9), `clip.reverse` (BR-5.6) — `campaign_manager` | LATER (M6) |
| API §3.3 | `clipper.addSocialAccount` — clipper — platform, handle; returns a verification code; unique system-wide | M5 |
| API §3.3 | `clipper.verifySocialAccount` — `reviewer`, `community` — the result; manual path | M5 |
| API §3.3 | `clipper.connectOAuth` | LATER (M11) |
| API §3.3 | `clipper.leaveCampaign`: submitted clips remain | M5: leaving does not touch clips |
| API §3.8 | `rejectionReason.save` — `campaign_manager`, owner | M5 command (RM lists "reason codes" in M5); settings screen M8 |
| API §4 | Queries `clipper.clips(filter)`, `clipper.clip(id)`, `clipper.accounts`, `brand.clips(filter)`, `admin.reviewQueue` | M5 |
| API §2.2 | `CLIP_DUPLICATE`, `SUBMISSIONS_CLOSED`, `REASON_REQUIRED`, `INVALID_TRANSITION`, `RATE_LIMITED`; `NOT_FOUND` = missing **or** not visible | M5 |
| API §2 | State-changing commands accept `idempotency_key`; pagination by cursor, limit ≤ 100; codes, not sentences | M5 (key: §6 O14) |
| API §6 | Clip submission: 30 per hour per clipper (setting) | M5 |
| API §7 | Every successful command writes an audit event | M5 |
| SEC §3.4 | **Submitted links:** accepted only from supported platforms' domains and turned into an id. «الخادم لا يفتح الرابط المسلَّم إلا عبر محوّل المنصة الرسمي» (SSRF) | M5: never fetched |
| SEC §3.2 | Database commands check the caller themselves and do not trust what the server sends | M5: the id must be extracted **in the database** |
| SEC §3.7 | Every review decision is audited: who, when, what, before/after | M5 |
| SEC §5 | One social account per clipper (database constraint); one link once in the whole system | M5 |
| SEC §4 | Explicit consent when linking a social account, with date and text version | M5 (§6 O15) |
| SEC §2, §8.2 | Known threats: duplicate link, account not theirs, reviewer accepting a relative's clips; manual ownership check depends on the reviewer's attention | M5: show code and handle side by side |
| DB §9 | Client sees «المعرّف الظاهر فقط لمقاطع حملاته» of `social_accounts` | M5: **not provided today** (§3.4) |
| ARCH §7.1 | Manual path: extract platform and id; clipper puts a short code in the account bio; reviewer checks by eye | M5 |
| ARCH §3.4 | Periodic tasks are idempotent; rerunning has no second effect | M5 (expiry task) |
| ARCH §7.1.3–4 | Views typed in with proof, labelled "manual entry" | LATER (M6) |
| TP §3.2 | Refusals: unapproved clipper, not joined, unverified account, platform outside campaign, submissions closed; **duplicate refused in any form «روابط قصيرة، معاملات تتبع، نطاق الجوال»**; reject without reason or note refused; expiry rejects automatically | M5 = the gate |
| TP §4 | Full role × command × table matrix; finance takes no review decision; a client/clipper never reads another's clips; direct database call meets the same limits | M5 |
| TP §7 | Submitted link to an internal address or unsupported domain is refused; SQL/XSS payloads in every text field; limits work | M5 |
| TP §6 | 360/768/1440, both languages, axe, keyboard, empty/error/long states | M5 |
| RM §4 | Defaults: the agency accepts clips, client opinion optional per campaign; all five platforms manually | M5 |
| PRD §2 | Reviewer decision time = decision − submission, shown on the admin dashboard | HOOK (M8): `submitted_at`, `clip_reviews.at` |
| DS §4.2 | `ReviewRow`: clip, clipper, campaign, then accept / request changes / reject; reject opens the reason choice. `ClipThumb`: neutral 9:16, **no real clip picture** in v1 | M5 |
| DS §7 | Duplicate wording: «الرابط مسلَّم من قبل. سلّم رابطاً آخر.» | M5 |
| MBP §4.13 | Official interfaces only; no scraping | M5 |

## 2. What exists in the database

### 2.1 Enums (0001)

| Type | Values |
|---|---|
| `platform_t` | tiktok, instagram, youtube, snapchat, x |
| `verification_t` | unverified, manual, oauth |
| `clip_status` | submitted, in_review, needs_changes, approved, rejected, suspended, reversed |
| `reason_kind` | fixable, reject, fraud |
| `review_side` | agency, brand |
| `review_decision` | approve, request_changes, reject, suspend, reinstate |
| `clipper_status` | applied, approved, suspended, banned |
| `participant_status` | joined, left, removed |

### 2.2 `clips` (0004)

| Column | Type / constraint |
|---|---|
| id | uuid pk |
| campaign_id | uuid not null → campaigns, restrict |
| clipper_id | uuid not null → clipper_profiles(user_id), restrict |
| social_account_id | uuid not null → social_accounts, restrict |
| platform | platform_t not null |
| url | text not null (no format or length check) |
| platform_video_id | text not null, length ≥ 1 (no format check) |
| terms_version | int not null; (campaign_id, terms_version) → campaign_terms_versions(campaign_id, version) |
| status | clip_status not null default `submitted` |
| submitted_at | timestamptz not null default now() |
| published_at, decided_at, fix_deadline, last_snapshot_at | timestamptz null |
| approved_views | bigint not null default 0, ≥ 0 |
| is_demo | boolean default false |
| created_at, updated_at | timestamptz; trigger `clips_updated_at` |

- **Duplicates today:** `unique (platform, platform_video_id)` (constraint `clips_platform_platform_video_id_key`), system-wide, **whatever the clip's status** — a rejected clip keeps its key. Comparison is exact and case-sensitive. Nothing derives the id from the URL yet, so the constraint is only as good as the extraction.
- Indexes: `clips_campaign_status (campaign_id, status)`, `clips_clipper_submitted (clipper_id, submitted_at desc)`.
- **No transition guard** on `clips` (campaigns have `internal.campaigns_guard`). **No constraint** that the account belongs to the clipper or matches the platform.

### 2.3 `rejection_reasons`, `clip_reviews` (0004) and seeds (0009)

- `rejection_reasons`: code text pk, kind reason_kind, label_ar, label_en (both not null), active default true, sort int.
- Seeds: F1, F2, F3 (fixable) · R1–R6 (reject) · X1, X2 (fraud), sort 10…110, all active. **No code means "not published from the verified account"** (BR-3.3).
- `clip_reviews`: id, clip_id → clips, **reviewer_id uuid NOT NULL → profiles**, reviewer_side, decision, reason_code → rejection_reasons, note, at default `now()`.
  - `clip_reviews_reason_required`: request_changes/reject need reason_code and a note of ≥ 3 characters. `clip_reviews_note_required`: suspend/reinstate need a note.
  - Append-only by triggers (update, delete, truncate → `IMMUTABLE_RECORD`). Index `(clip_id, at)`.
  - Not enforced: that the reason's kind fits the decision, that it is active, that a brand uses only approve/reject.

### 2.4 `social_accounts` (0002)

| Column | Type / constraint |
|---|---|
| id, clipper_id | uuid pk; → clipper_profiles, restrict |
| platform | platform_t not null |
| handle | text not null, trimmed length 1–80 |
| platform_user_id | text null |
| verification | verification_t default `unverified` |
| verification_code | text null |
| verified_by → profiles, verified_at | null |
| oauth_token_ref | text null, granted to nobody |
| created_at, updated_at | trigger |

- `social_accounts_platform_handle`: unique `(platform, lower(handle))` — **unverified rows count too**, so whoever types a handle first holds it. `records.test.ts:155-160` pins this for two unverified rows.
- No column records that a check failed, why, or that the clipper asked for one. No archive column.
- The handles typed in the application are in `clipper_applications.answers.accounts` (`[{platform, handle}]`, handle `^[A-Za-z0-9._-]{2,60}$`, leading `@` removed — 0013). `cmd_clipper_decide_application` does **not** create `social_accounts` rows.

### 2.5 Campaign side

| Object | What Module 5 uses |
|---|---|
| `campaigns` | status, platforms platform_t[], client_can_review (default false; set only in review by `cmd_campaign_set_terms`), current_terms_version, starts_at, ends_at, submissions_closed_at, settled_at, org_id, code, title_ar/en, audience_rule |
| `campaign_terms_versions` | (campaign_id, version) unique; `requirements` = `{hashtags: string[], disclosure: bool}` only; `terms` = commercial snapshot incl. fee and budget (never shown to clippers) |
| `campaign_participants` | unique (campaign_id, clipper_id); status, **accepted_terms_version** not null, joined_at, removal_reason (0017) |
| `campaign_stats` | clips_submitted, clips_approved (int ≥ 0) exist and **nobody maintains them**; the row is created at activation or first join |
| `clipper_stats` | clips_approved; nothing in M4's migrations creates the row (upsert) |
| view `clipper_campaigns` (0015) | For the calling clipper: campaign fields + joined, participation, accepted_terms_version, budget_remaining_pct. Shows active (approved clippers) or own participation in active/paused/completed/settled — **not `cancelled`** |
| view `clipper_campaign_terms` | Instruction texts of those campaigns, every version |
| `cmd_campaign_join(p_campaign uuid, p_terms_version int)` | Also records acceptance of a **later** version by a current participant while active/paused and before `ends_at`, even after submissions closed |

What a submitter gets: `participation = 'joined'`, `accepted_terms_version`, `current_terms_version` — enough to compare before submitting.

### 2.6 Who reads what (0010, 0011, 0014, 0016; mirrored in `access-matrix.ts`)

| Object | Agency | Client | Clipper |
|---|---|---|---|
| clips | every role | every member of the campaign's brand (no `review_clips` needed) | own |
| clip_reviews | every role | every member (both sides' rows, incl. notes and reviewer_id) | own clips — **including the client's opinion rows** |
| rejection_reasons | every signed-in person, inactive ones too | same | same |
| social_accounts (without oauth_token_ref) | owner, campaign_manager, reviewer, community — **not finance** | **nothing** | own |
| clipper_profiles | every role | nothing | own |
| campaigns / clipper_campaigns | table | own brand's rows | view only |
| settings | every role | nothing | nothing (a clipper cannot read `fix_window_hours`) |
| fraud_flags | owner, campaign_manager, reviewer | nothing | nothing |
| notifications | own rows only | own | own |

No insert/update/delete is granted to anyone: writing is by `cmd_*` only. `authz.clip_visible(uuid)` = submitter or any member of the owning brand.

### 2.7 Functions to reuse (exact signatures)

| Function | Note |
|---|---|
| `authz.uid() → uuid` | null for suspended, idle, or missing second step |
| `authz.has_agency_role(variadic member_role[]) → boolean` | owner always passes; needs aal2 |
| `authz.is_agency()`, `authz.clipper_id()`, `authz.clipper_approved()` | |
| `authz.brand_campaign(uuid)`, `authz.brand_campaign_with(p_campaign uuid, p_permission text) → boolean` | `'review_clips'` is a valid permission key (0012 `valid_permissions`); brand_owner passes |
| `internal.require_agency_role(variadic member_role[]) → void` | UNAUTHENTICATED → NOT_FOUND (not staff) → FORBIDDEN |
| `internal.fail(p_code text, p_detail text default null)` | message = code, detail = details |
| `internal.required_reason(text) → text` | trims; `REASON_REQUIRED` under 3; `VALIDATION_FAILED` over 1000 |
| `internal.clean_text(p_value text, p_max int) → text` | blank → null; too long → `VALIDATION_FAILED` |
| `internal.is_http_url(text) → boolean` | ≤ 500, no userinfo, **but accepts ports, IPs and any host** — not a platform check |
| `internal.setting_int(text, int)`, `internal.setting_json(text)` | |
| `internal.audit_write(p_action, p_entity, p_entity_id, p_before jsonb, p_after jsonb, p_actor, p_actor_role) → bigint` | 0017 fills actor_role from the actor's side; null actor = system |
| `internal.notify(p_user uuid, p_kind, p_title_ar, p_title_en, p_link default null)` | titles only; no body |
| `internal.notify_agency(member_role[], kind, ar, en, link)` | owner included |
| `internal.notify_brand(p_org uuid, …)` | goes to owner and members with **`request_campaign`**, not `review_clips` |
| `internal.campaign_close_submissions_if_due(uuid) → boolean` | takes the campaign row `for update`; M6 calls it after reserving |
| `internal.sha256_hex(text)`, `public.cmd_rate_limit(p_bucket text, p_subject text) → jsonb` | service_role only; `{allowed, remaining}` or `{allowed:false, retry_after_seconds}` |
| `cmd_campaign_settle(uuid)` | blocked by any clip in submitted/in_review/needs_changes (`SETTLE_BLOCKED`, `clips_in_review`) |
| `internal.audit_campaign(entity, id, before, after)` | does not know `clips`; an index is built on it (0017) → redefining it requires a reindex. Leave it |

### 2.8 Settings and limits

| Key | Value | Used by |
|---|---|---|
| `fix_window_hours` | 72 | fix_deadline |
| `appeal_window_days` | 7 | HOOK (M7/8) |
| `rate_limits.clip_submit` | max 30 / 60 minutes | seeded in 0009, **used nowhere yet** |
| `rate_limits.read` | 120 / minute | not Module 5 |

There is no bucket for adding accounts or asking for verification, no setting for enabled platforms.

### 2.9 Scheduler pattern (0015)

`internal.campaigns_run_due()` + service-role wrapper `cmd_run_due_campaigns()` + `pg_cron` job `clipmode-campaigns-due` every five minutes when the extension is usable (wrapped in an exception handler). Module 5's expiry copies this pattern as its own job.

### 2.10 Fixtures that limit new constraints

- `world.ts:216-227`, `records.test.ts:28-37`, `campaigns.test.ts:135-146` insert clips directly with ids such as `video-X-<uuid>` or a uuid, **unverified** accounts, any starting status; `campaigns.test.ts:645-647` moves in_review → approved and changes `submitted_at` by hand; `records.test.ts:172-190` inserts reviews with no status change.
- So: no CHECK on id format, no trigger that demands a verified account on insert, no freeze of `submitted_at` at table level. Put those in the command. A transition guard (update only) is compatible with these lines.

## 3. Gaps

Everything goes into **new** migrations: next free number after 0017 (0018 today; M4 may still take it). M4's files are correctable only by M4 until its report is committed; 0001–0013 are frozen.

### 3.1 Commands (proposed)

Conventions from M4: `public.cmd_*`, `security definer`, `search_path = ''`, codes through `internal.fail`, order *identity → visibility (NOT_FOUND) → right (FORBIDDEN) → input → state*; stale screens get `INVALID_STATE`; audit row and notification inside.

| Function | Result | Who | Errors, in order |
|---|---|---|---|
| `cmd_clip_submit(p_campaign uuid, p_social_account uuid, p_url text)` | jsonb `{clip_id, platform, url}` | clipper | `UNAUTHENTICATED` · `NOT_FOUND` (no clipper profile) · `CLIPPER_NOT_APPROVED` · `RATE_LIMITED` (detail = seconds) · `NOT_FOUND` (campaign absent, or not a participant and it is not active) · `NOT_JOINED` (never joined an active campaign, left, or removed) · `SUBMISSIONS_CLOSED` (detail `paused` / `ended` / `closed`) · `TERMS_OUTDATED` · `NOT_FOUND` (account not theirs) · `ACCOUNT_NOT_VERIFIED` · `CLIP_LINK_INVALID` / `CLIP_LINK_SHORT` / `CLIP_LINK_UNSUPPORTED` · `PLATFORM_NOT_IN_CAMPAIGN` · `ACCOUNT_MISMATCH` (detail `platform` / `handle`) · `CLIP_DUPLICATE` (detail `own` or empty) |
| `cmd_clip_resubmit(p_clip uuid, p_note text default null)` | void | the clip's clipper | `UNAUTHENTICATED` · `NOT_FOUND` · `CLIPPER_NOT_APPROVED` · `INVALID_STATE` (not needs_changes) · `FIX_WINDOW_CLOSED` · `VALIDATION_FAILED` (note > 1000) |
| `cmd_clip_start_review(p_clip uuid)` | void | reviewer, campaign_manager, owner | ROLE errors · `NOT_FOUND` · `INVALID_STATE`; already in_review = success (§6 O1) |
| `cmd_clip_review(p_clip uuid, p_decision review_decision, p_reason_code text default null, p_note text default null)` | void | reviewer, campaign_manager, owner | ROLE errors · `NOT_FOUND` · `VALIDATION_FAILED` (decision null, or suspend/reinstate) · `REASON_REQUIRED` (code or note missing) · `REASON_INVALID` (unknown, inactive, wrong kind, or R6 by hand) · `INVALID_STATE` (not submitted/in_review, or campaign settled) |
| `cmd_clip_client_review(p_clip uuid, p_decision review_decision, p_reason_code text default null, p_note text default null)` | void | client owner or `review_clips` | `UNAUTHENTICATED` · `NOT_FOUND` · `FORBIDDEN` (member without the permission; **agency staff too**: the opinion is the client's own) · `CLIENT_REVIEW_OFF` · `VALIDATION_FAILED` (only approve/reject) · `REASON_REQUIRED` · `REASON_INVALID` · `INVALID_STATE` (clip already decided by the agency, or awaiting a fix) |
| `cmd_social_account_add(p_platform platform_t, p_handle text)` | jsonb `{account_id, verification_code}` | clipper, approved | `UNAUTHENTICATED` · `NOT_FOUND` · `CLIPPER_NOT_APPROVED` · `RATE_LIMITED` · `VALIDATION_FAILED` · `ACCOUNT_TAKEN` · `TOO_MANY_ACCOUNTS` (if a limit is set) |
| `cmd_social_account_request_check(p_account uuid)` | void | its clipper | `UNAUTHENTICATED` · `NOT_FOUND` · `INVALID_STATE` (already verified, or already waiting) |
| `cmd_social_account_verify(p_account uuid, p_verified boolean, p_note text default null)` | void | reviewer, community, owner | ROLE errors · `NOT_FOUND` · `VALIDATION_FAILED` · `INVALID_STATE` (no check pending) · `REASON_REQUIRED` (refused without a note) |
| `cmd_social_account_remove(p_account uuid)` | void | its clipper | `UNAUTHENTICATED` · `NOT_FOUND` · `ACCOUNT_IN_USE` (any clip refers to it) |
| `cmd_rejection_reason_save(p_code text, p_kind reason_kind, p_label_ar text, p_label_en text, p_active boolean, p_sort int)` | void | campaign_manager, owner | ROLE errors · `VALIDATION_FAILED` · `INVALID_STATE` (kind of a used code changed; R6 deactivated) |
| `cmd_run_due_clips()` | int (clips rejected) | `service_role` only | — |

Rules inside them:

- **Submit** — lock the campaign row (`for update`, not `for share`: M6 will reserve budget here and `campaign_close_submissions_if_due` takes `for update`; upgrading a shared lock deadlocks two submitters). Open = status `active` and `submissions_closed_at is null` and `starts_at <= now() < ends_at`. Lock the account `for share`. Insert and catch `unique_violation` **of `clips_platform_platform_video_id_key`** → `CLIP_DUPLICATE`; a prior `select` alone loses the race.
- **`terms_version`** = `campaigns.current_terms_version` read under that lock (BR-3.4); refused unless the participant's `accepted_terms_version` equals it (O2).
- **Resubmit** — allowed after submissions closed, after leaving, on a paused/completed campaign (BR-3.6, BR-3.8, API §3.3). Status → in_review, `fix_deadline` and `decided_at` cleared; `submitted_at`, `url`, `terms_version` untouched.
- **Review** — lock the clip `for update`; the second of two reviewers gets `INVALID_STATE`. approve/reject set `decided_at`; request_changes sets `fix_deadline = now() + fix_window_hours`. request_changes takes kind `fixable`; reject takes `reject` or `fraud`.
- **Client opinion** — inserts a `clip_reviews` row with side `brand`; **never** changes the clip's status. One live opinion per round; repeat = a new row, latest counts (O6).
- **Expiry** — for each `needs_changes` clip with `fix_deadline <= now()`, `for update skip locked`: reject with R6, whatever the campaign's status (else settlement blocks forever). Second run does nothing. Resubmit must check the deadline itself because the task runs only every few minutes.
- **Stats** — recount `campaign_stats.clips_submitted/clips_approved` and upsert `clipper_stats.clips_approved` in the same transaction.
- **Audit** — entity `clips`: `clip.submitted`, `clip.resubmitted`, `clip.review_started`, `clip.approved`, `clip.changes_requested`, `clip.rejected`, `clip.expired`, `clip.client_opinion`; entity `social_accounts`: `social_account.added / check_requested / verified / refused / removed`; `rejection_reason.saved`.
- **Notifications** — clipper: every agency decision and expiry, link `/clipper/clips/<id>`; account verified/refused, link `/clipper/accounts`. Client: `clip.awaiting_opinion` when `client_can_review`, at most one unread per campaign and person. No notification per submitted clip to the agency (BR §9 does not list it).

### 3.2 Internal pieces

| Piece | Why |
|---|---|
| `internal.parse_clip_url(p_url text) returns table (platform platform_t, video_id text, handle text, problem text)`, immutable | BR-3.2, SEC §3.2, §3.4. In SQL because a signed-in person can call the command directly; an id passed as an argument could be invented and would defeat the unique key |
| `internal.clip_canonical_url(platform_t, video_id text, handle text) → text` | One clean address to store and open |
| `internal.clip_transition(p_clip uuid, p_to clip_status, p_actor uuid, …)` | The single place where M6 adds reserve / release / accrue and M7/8 the appeal outcome |
| `internal.clips_guard()` trigger, before update on `clips` | Arrows below; freezes campaign_id, clipper_id, social_account_id, platform, platform_video_id, terms_version. Raises `INVALID_TRANSITION` like campaigns |
| `internal.clips_run_due()` + pg_cron job `clipmode-clips-due` | BR-3.6; same exception-guarded block as 0015 |
| `internal.notify_brand_with(p_org, p_permission, …)` | `notify_brand` reaches `request_campaign` holders only; opinions belong to `review_clips` holders |
| `public.clip_link_check(p_url text) → jsonb` (signed-in, optional) | Instant feedback in the form from the same parser; must not say whether the link is taken |

Arrows for the guard: submitted → in_review, needs_changes, approved, rejected · in_review → needs_changes, approved, rejected · needs_changes → in_review, rejected · later modules: approved → suspended, reversed · suspended → approved, reversed · rejected → approved, reversed → approved (appeal, BR-7.7).

### 3.3 Columns, constraints, data

| Change | Reason |
|---|---|
| **`clip_reviews.reviewer_id` drop NOT NULL**, plus check: null only for `decision = 'reject' and reason_code = 'R6'` | BR-3.6 automatic rejection has no person; today the row cannot be written. Naming a real person would be false and would distort BR-1.2 / BR-7.6 |
| `clip_reviews.at`: insert `clock_timestamp()` | Order inside one transaction (DG §2.3) |
| `clips`: `resubmitted_at timestamptz`, `resubmission_count int default 0`, `resubmit_note text` | API §3.4 takes a note and there is nowhere to keep it; the reviewer must see it. Earlier notes live in the audit log |
| `clips.review_started_by → profiles`, `review_started_at` | Only if O1's claim is taken |
| `social_accounts`: `check_requested_at timestamptz`, `check_note text`, `checked_at timestamptz` | A pending check and a refused one are not representable |
| Seed reason **R7** (`reject`): «منشور من غير الحساب الموثَّق» / "Not published from the verified account" | BR-3.3 calls it a rejection reason; no code covers it |
| `rate_limits`: add `social_account_add` (proposed 10 / 1440 min) | Anti-squatting; `update … set value = value || '{…}'` as in 0012 |
| `settings.social_account_claim_hours` (proposed 72) | O4: an unverified claim on a handle lapses |
| Index `clips (status, submitted_at)` | The queue across campaigns; `clips (fix_deadline) where status = 'needs_changes'` for expiry |
| Index `social_accounts (check_requested_at) where verification = 'unverified'` | The verification queue |
| Optional: unique `(id, clipper_id, platform)` on social_accounts + composite FK from clips | Makes "account belongs to the submitter and platform" a database fact; the fixtures that were read satisfy it |

### 3.4 Readers (proposed)

Row access already exists for `clips`; readers are needed where a caller cannot see the joined names. Pattern as in M4: SQL, stable, security definer, no rows for others.

| Reader | Who | Returns / why plain access is not enough |
|---|---|---|
| `clip_review_queue(p_status, p_campaign, p_platform, p_after, p_limit)` | agency: reviewer, campaign_manager, owner | clip, clipper display name, handle + verification, campaign code/title, version, submitted_at, waiting time, client's latest opinion, resubmission note. Staff could read the tables; one ordered, cursor-paged query is still wanted. Oldest first |
| `clip_detail(p_clip uuid) → jsonb` | each audience, own shape | Agency: all. Clipper: decision, code, note, deadline, instructions version — no reviewer name, no client rows. Client: handle, decisions, own opinion |
| `clipper_clips(p_status, p_after, p_limit)` | the clipper | Campaign title also for **cancelled** campaigns (absent from `clipper_campaigns`) and `fix_deadline`, plus `fix_window_hours` they cannot read in `settings` |
| `brand_clips(p_campaign, p_status, p_after, p_limit)` | members of the brand | **Handle and platform**: DB §9 promises the client the visible handle, but policy and access matrix give clients no row of `social_accounts` or `clipper_profiles`. Never the clipper's id-linked personal data |
| `social_accounts_queue()` | reviewer, community, owner | accounts with a pending check: clipper name, platform, handle, profile address, code |

PostgREST returns at most 200 rows a call (d0-contract); API §2 caps pages at 100.

### 3.5 Policy, grants, application

- `clip_reviews_read`: for the clipper restrict to `reviewer_side = 'agency'` (O7) → drop and recreate the policy in the new migration **and** change `access-matrix.ts` (its label must then show the side).
- The new migration **ends with the complete block of 0017**: revoke on `public`, `internal`, `authz`; then re-grant. Copy the whole lists (authz helpers, authenticated, anon, service_role) and add the new names; a list copied only in part closes earlier modules. Note 0017 re-grants just three `authz` functions because it does not revoke `authenticated` in that schema — keep that form.
- `access-matrix.ts` `callable.authenticated` += all new `cmd_*` and readers; `service_role_only` += `cmd_run_due_clips`. A new table (none proposed) would need a matrix line, RLS and a `world.ts` row.
- `lib/errors.ts` today has none of: `CLIP_DUPLICATE`, `SUBMISSIONS_CLOSED`, `REASON_REQUIRED`, `INVALID_STATE`, `INVALID_TRANSITION`, `CLIPPER_NOT_APPROVED`, `TERMS_OUTDATED` (M4 needs the last five too and may add them). `LINK_INVALID` **is taken**: it means an expired email link — hence the `CLIP_LINK_*` names. `ActionFailure` has no `detail` field yet although DG §3 mentions it.
- Rate limit: `cmd_rate_limit` is service-role only, so counting in the server action alone leaves direct calls unlimited. Proposed: the command calls `public.cmd_rate_limit('clip_submit', v_uid::text)` itself (same owner). A refused submission rolls its count back; if refused attempts must count too, the action also counts — that is a new use of the secret key and must be listed in SEC §3.1/§3.6.
- After the migration: `npx supabase db reset`, `npm run db:types` (DG §2.5). Files: `lib/clips/{data,actions}.ts`, `lib/validation/clips.ts`, `messages/{ar,en}/clips.json` + index. `components/ui/review-row.tsx` and `clip-thumb.tsx` already exist (their props not verified).

### 3.6 Hooks to leave

| For | Hook |
|---|---|
| M6 | reserve/release/accrue inside `internal.clip_transition`; suspend/reinstate/reverse arrows; duplicate and shared-account signals: `internal.fail` rolls back everything, so a flag cannot be raised in the refusing transaction. The server action may report it in a second call, or the command may *return* a refusal instead of raising. `fraud_flags.clip_id` is nullable, so no schema change is needed |
| M7 | numbers, views, rewards on `/clipper/clips/:id` and `/brand/clips`; appeal button within `appeal_window_days` of `decided_at` |
| M8 | reason-code screen, average decision time, clipper file with accounts |
| M9 | "who approved this clip" = latest agency `approve` row (BR-1.2) |
| M10 | notifications inbox |
| M11 | OAuth verification; platform adapter may resolve short links |

## 4. Links

**What the specs state:** accept only the supported platforms' domains, extract (platform, id), never open the link on the server (SEC §3.4), refuse duplicates in any form incl. short links, tracking parameters, mobile domain (TP §3.2), refuse internal addresses (TP §7). **Everything else in this section is platform knowledge**, not checked online; lengths are deliberately tolerant. Marks: ● confident, ○ less certain.

### 4.1 General parsing rules (proposed)

1. Trim spaces; at most 500 characters; only printable ASCII; no backslash, no inner whitespace or control character. Otherwise `CLIP_LINK_INVALID`.
2. Scheme `http`, `https` or missing (people paste without it). Host = text before the first `/`, `?`, `#`; lower-cased; compared **as a whole** with the allow list. A port, `user@`, trailing dot, or look-alike therefore never matches → `CLIP_LINK_UNSUPPORTED`.
3. Empty path segments and the trailing slash are dropped. Path must match a whole pattern. Fragment and query are ignored, except YouTube's `v`, which must appear exactly once.
4. Ids are kept **byte for byte**: Instagram, YouTube and Snapchat ids are case-sensitive; host and handle are not. Never lower-case the whole URL.
5. Short hosts/paths → `CLIP_LINK_SHORT`: «افتح الرابط في المتصفح وانسخ عنوانه الكامل».

### 4.2 Forms per platform

| Platform | Hosts | Id readable from the string | Id form | Needs a network request → refuse |
|---|---|---|---|---|
| TikTok | www., m., bare `tiktok.com` | `/@user/video/ID` ● · `/v/ID.html` (m.) ● · `/embed/ID`, `/embed/v2/ID` ● · `/player/v1/ID` ○ · `/share/video/ID` ○; `%40` for `@` | digits, 15–20, no leading zero (usual 19) | `vm.tiktok.com/…`, `vt.tiktok.com/…`, `/t/…` ● |
| Instagram | www., m., bare `instagram.com`, `instagr.am` | `/reel/C`, `/reels/C`, `/p/C`, `/tv/C` ●, each with `/embed` · `/user/reel/C`, `/user/p/C` ●. The same C under any of these is the same post | `[A-Za-z0-9_-]`, 8–40 (usual 11; longer for private accounts ○) | `/share/reel/…`, `/share/p/…`, `/share/…` ● |
| YouTube | www., m., music., bare `youtube.com`; `youtu.be`; `youtube-nocookie.com` | `/shorts/ID`, `/watch?v=ID`, `youtu.be/ID`, `/embed/ID`, `/live/ID`, `/v/ID`, `/e/ID` ● | exactly 11 of `[A-Za-z0-9_-]` | `/clip/…` (own id, a cut of another video) → invalid. `youtu.be` is short but carries the id: **accepted** |
| Snapchat | www., bare `snapchat.com` | `/spotlight/ID` ● · `/@user/spotlight/ID` ○ | opaque `[A-Za-z0-9_-]`, 16–128 ○ | `t.snapchat.com/…`, `/t/…` ○. Saved stories `/p/…`, profiles `/add/…` → invalid |
| X | www., mobile., bare `x.com`; www., mobile., m., bare `twitter.com` | `/user/status/ID`, `/user/statuses/ID`, `/i/status/ID`, `/i/web/status/ID` ●, each with `/video/1`, `/photo/1` | digits, up to 19, no leading zero | `t.co/…` ● |

Not clips on a right host → `CLIP_LINK_INVALID`: profiles, stories, TikTok `/photo/` (picture posts), Instagram audio pages. Third-party mirrors (`vxtwitter.com`, …) → unsupported.

### 4.3 Canonical form and duplicate key

| Platform | Key (`platform`, `platform_video_id`) | Stored `url` (handle = the verified account's) |
|---|---|---|
| tiktok | digits | `https://www.tiktok.com/@{handle}/video/{id}` |
| instagram | shortcode, case kept | `https://www.instagram.com/reel/{id}/` |
| youtube | 11 characters, case kept | `https://www.youtube.com/watch?v={id}` |
| snapchat | id, case kept | `https://www.snapchat.com/spotlight/{id}` |
| x | digits | `https://x.com/{handle}/status/{id}` |

Store the canonical address only: tracking parameters (`igsh`, `share_id`, `si`) can identify the person who shared. Link out with `rel="noopener noreferrer"`, never embed.

**What a string cannot prove:** the handle in a TikTok or X address is decoration — the platforms find the clip by id — so a matching handle is a hint, not proof of BR-3.3; YouTube, `/reel/` and most Snapchat links carry none. A *different* handle is refused early (`ACCOUNT_MISMATCH`); the reviewer always confirms by eye. Reposts, re-uploads and a second video in one X post are invisible to the key: reasons R4/X2 cover them.

### 4.4 Test links

Rows with the same key letter **must collide**; different letters must not. Dry-run with a throwaway Python version of these rules: all 57 behave as listed (the SQL function is still to be written).
Fixed ids: numbers and codes are invented.

| # | Input | Expected |
|---|---|---|
| L1 | `https://www.tiktok.com/@rayan.clips/video/7301234567890123456` | key A |
| L2 | `https://tiktok.com/@rayan.clips/video/7301234567890123456?is_from_webapp=1&sender_device=pc` | key A |
| L3 | `http://m.tiktok.com/v/7301234567890123456.html` | key A |
| L4 | `WWW.TikTok.com/@Rayan.Clips/video/7301234567890123456/` | key A |
| L5 | `https://www.tiktok.com/embed/v2/7301234567890123456` | key A |
| L6 | `https://www.tiktok.com/%40rayan.clips/video/7301234567890123456?_r=1#top` | key A |
| L7 | `https://www.tiktok.com/@someone.else/video/7301234567890123456` | key A |
| L8 | `https://www.tiktok.com/@rayan.clips/video/7301234567890123457` | key B |
| L9 | `https://www.instagram.com/reel/C1aBcDeFgHi/` | key C |
| L10 | `https://instagram.com/reels/C1aBcDeFgHi?igsh=MWx0abc==` | key C |
| L11 | `https://www.instagram.com/p/C1aBcDeFgHi/?utm_source=ig_web_copy_link` | key C |
| L12 | `https://www.instagram.com/rayan.clips/reel/C1aBcDeFgHi/` | key C |
| L13 | `https://instagr.am/p/C1aBcDeFgHi` | key C |
| L14 | `https://www.instagram.com/reel/c1aBcDeFgHi/` | key D |
| L15 | `https://www.youtube.com/shorts/dQw4w9WgXcQ` | key E |
| L16 | `https://youtu.be/dQw4w9WgXcQ?si=abc123` | key E |
| L17 | `https://m.youtube.com/watch?v=dQw4w9WgXcQ&feature=share` | key E |
| L18 | `https://www.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ&t=5s` | key E |
| L19 | `https://youtube.com/embed/dQw4w9WgXcQ` | key E |
| L20 | `https://www.youtube.com/shorts/dQw4w9WgXcq` | key F |
| L21 | `https://www.snapchat.com/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYabcdefgh?share_id=x&locale=ar` | key G |
| L22 | `https://snapchat.com/@rayan.clips/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYabcdefgh` | key G |
| L23 | `https://x.com/rayan_clips/status/1735939200123456789?s=20&t=abc` | key H |
| L24 | `https://twitter.com/rayan_clips/status/1735939200123456789` | key H |
| L25 | `https://mobile.twitter.com/i/web/status/1735939200123456789` | key H |
| L26 | `https://x.com/rayan_clips/status/1735939200123456789/video/1` | key H |
| L27 | `https://x.com/rayan_clips/status/1735939200123456788` | key I |
| L28 | `https://vm.tiktok.com/ZMabc123/` | CLIP_LINK_SHORT |
| L29 | `https://vt.tiktok.com/ZSabc123/` | CLIP_LINK_SHORT |
| L30 | `https://www.tiktok.com/t/ZTabc123/` | CLIP_LINK_SHORT |
| L31 | `https://www.instagram.com/share/reel/BAabc123_x` | CLIP_LINK_SHORT |
| L32 | `https://t.snapchat.com/AbC123xy` | CLIP_LINK_SHORT |
| L33 | `https://t.co/AbC123xyz` | CLIP_LINK_SHORT |
| L34 | `https://www.tiktok.com/@rayan.clips` | CLIP_LINK_INVALID |
| L35 | `https://www.tiktok.com/@rayan.clips/photo/7301234567890123456` | CLIP_LINK_INVALID |
| L36 | `https://www.tiktok.com/@rayan.clips/video/12abc` | CLIP_LINK_INVALID |
| L37 | `https://www.youtube.com/watch?v=dQw4w9WgXcQ&v=aaaaaaaaaaa` | CLIP_LINK_INVALID |
| L38 | `https://www.youtube.com/clip/UgkxAbCdEfGhIjKlMnOp` | CLIP_LINK_INVALID |
| L39 | `https://www.youtube.com/shorts/short` | CLIP_LINK_INVALID |
| L40 | `https://www.instagram.com/stories/rayan/3141592653589793238/` | CLIP_LINK_INVALID |
| L41 | `https://www.instagram.com/reels/audio/123456789012345/` | CLIP_LINK_INVALID |
| L42 | `https://www.facebook.com/reel/123456789012345` | CLIP_LINK_UNSUPPORTED |
| L43 | `https://www.tiktok.com.evil.example/@a/video/7301234567890123456` | CLIP_LINK_UNSUPPORTED |
| L44 | `https://www.tiktok.com@evil.example/@a/video/7301234567890123456` | CLIP_LINK_UNSUPPORTED |
| L45 | `https://evil.example/?u=https://www.tiktok.com/@a/video/7301234567890123456` | CLIP_LINK_UNSUPPORTED |
| L46 | `https://www.tiktok.com:8443/@a/video/7301234567890123456` | CLIP_LINK_UNSUPPORTED |
| L47 | `http://127.0.0.1/@a/video/7301234567890123456` | CLIP_LINK_UNSUPPORTED |
| L48 | `http://169.254.169.254/latest/meta-data/` | CLIP_LINK_UNSUPPORTED |
| L49 | `javascript:alert(1)` | CLIP_LINK_UNSUPPORTED |
| L50 | `file:///etc/passwd` | CLIP_LINK_UNSUPPORTED |
| L51 | `https://www.tikt<U+043E>k.com/@a/video/7301234567890123456` | CLIP_LINK_INVALID |
| L52 | `https://www.tiktok.com\@evil.example/@a/video/7301234567890123456` | CLIP_LINK_INVALID |
| L53 | `https://www.tiktok.com/@a/video/٧٣٠١٢٣٤٥٦٧٨٩٠١٢٣٤٥٦` | CLIP_LINK_INVALID |
| L54 | `https://www.tiktok.com/@a/video/7301234567890123456⏎https://x.com` | CLIP_LINK_INVALID |
| L55 | `https://vxtwitter.com/a/status/1735939200123456789` | CLIP_LINK_UNSUPPORTED |
| L56 | `https://www.youtube.com/shorts/'%20or%201=1--` | CLIP_LINK_INVALID |
| L57 | `https://www.tiktok.com/@a/video/7301234567890123456?…?x=<500 × a>` | CLIP_LINK_INVALID |

Notes: L7 has key A by string but another handle → refused with `ACCOUNT_MISMATCH` before the key matters; with a handle-less form (L5) the unique key is what refuses it. L6 has the encoded `@`; L51 (Cyrillic о), L53 (Arabic digits) and L54 (line break) must fail **before** host matching. Add per platform: empty string, spaces only, `null`.

## 5. Screens

Every screen: one `h1`, one blue `Stage` carrying the key number, empty/error/long-content states, both languages, 360/768/1440, `quality.spec.ts` + `screenshots.spec.ts` (DG §4, §6). No view or reward number in this module.

### 5.1 Clipper (guard `requireClipper`)

| Screen | Nav key (nav.ts) | Shows | Actions → command | States |
|---|---|---|---|---|
| `/clipper/accounts` | `accounts` (module 5, not built) | Accounts by platform: handle, state, code while unverified, how to place the code in the bio, refusal note | Add → `cmd_social_account_add`; "I placed the code" → `cmd_social_account_request_check`; Remove → `cmd_social_account_remove` | empty · unverified (code shown) · waiting · refused with note · verified · handle taken · clipper not approved |
| `/clipper/clips` | `clips` (module 5, not built) | Own clips: platform, campaign, status, submitted date, deadline for fixes; filter by status | "Submit a clip"; open a clip | empty (no campaign joined / no verified account / none submitted: each names the next step) |
| `/clipper/clips/submit` (`?campaign=`) | under `clips` | Joined campaigns that take clips, own verified accounts on their platforms, link field | Submit → `cmd_clip_submit` | no eligible campaign · no verified account on its platforms · instructions changed (accept first → `cmd_campaign_join`) · closed/paused · each link error in its own sentence · duplicate · rate limited |
| `/clipper/clips/:id` | under `clips` | Status, link, instructions version it was submitted under, history of agency decisions with reason label and note, fix deadline | Resubmit with note → `cmd_clip_resubmit` | waiting · in review · **fix requested** (reason, note, time left) · window passed · approved ("no reading yet") · rejected with reason · suspended/reversed (M6 only) |
| Campaign page (M4) | `campaigns` | "Submit a clip" entry + my clips here | link to submit | not joined · paused · closed |

A suspended clipper may read their clips but submit nothing.

### 5.2 Agency (guard `requireAgency(path, roles)`)

| Screen | Nav key | Who | Shows | Actions → command | States |
|---|---|---|---|---|---|
| `/admin/review` | `review` (module 5, roles today `['reviewer']`) | reviewer, campaign_manager, owner | Queue, oldest first: clip, clipper, campaign, platform, waiting time, client's opinion chip, "resubmitted" chip; filters campaign / platform / status | open; quick approve / request changes / reject → `cmd_clip_review` | empty queue · filtered empty · decided meanwhile by someone else |
| `/admin/review/:clip` | under `review` | same | Link (opens the platform), verified handle beside the handle in the link, hashtags and disclosure required, instructions **of the clip's version**, earlier rounds, client's opinion, clipper's note | start review → `cmd_clip_start_review`; decide → `cmd_clip_review` with reason + note | submitted · in review by X · needs changes (deadline, no action) · decided (read-only) · campaign settled |
| `/admin/accounts` **(new nav key, proposed)** | none today | reviewer, community, owner | Accounts waiting: clipper, platform, handle, profile address, code to look for | verified / not verified with note → `cmd_social_account_verify` | empty · already handled |
| Campaign page, "clips" tab (M4) | `campaigns` | campaign_manager (page's own guard) | That campaign's clips and counts | link to the queue filtered | none yet |
| Reason codes | `settings` (M8) | campaign_manager, owner | list | `cmd_rejection_reason_save` | command only in M5 |

Finance: no review navigation; a direct call to `cmd_clip_review` is `FORBIDDEN`. The nav must gain `campaign_manager` on `review` (O5).

### 5.3 Client (guard `requireBrand`)

| Screen | Nav key | Who | Shows | Actions → command | States |
|---|---|---|---|---|---|
| `/brand/clips` | `clips` (module 5, not built) | every member reads; opinion only owner or `review_clips` | Clips of the brand's campaigns: handle, platform, status, submitted date; filters campaign, status, "awaiting my opinion" | Accept / reject with reason and note → `cmd_clip_client_review` | none yet · opinion off for the campaign (explain: the agency decides) · awaiting opinion · opinion given · agency decided (its decision stands, both visible) · no permission: read-only |
| `/brand/campaigns/:id` clips tab | `campaigns` | same | Same list, one campaign | same | sitemap §2 names this place |

### 5.4 Shared texts

`status.json` has approved, review, accepted, needsEdit, rejected; it lacks **submitted, suspended, reversed**, and unverified / waiting / verified for accounts. `panel.json` already has the section texts for `admin.review`, `brand.clips`, `clipper.clips`, `clipper.accounts` (Arabic checked).

## 6. Open points and conflicts

MBP §2 says to stop when two documents disagree; CLAUDE.md D12 lets provisional decisions be taken, recorded in `PROGRESS.md` and reviewed later. Defaults below are provisional.

| # | Point | Options | Proposed default |
|---|---|---|---|
| O1 | Status `in_review` exists in BR, DB and the settlement check, but **no spec command moves submitted → in_review** | (a) reviewer "starts review" (explicit claim) · (b) set at submission, `submitted` unused · (c) opening the page | (a), as a soft claim: shows who is on it, blocks nobody, decisions accepted from both states |
| O2 | BR-3.4 ties the clip to the version *in force*; the participant may have accepted an older one | (a) `TERMS_OUTDATED`: accept, then submit · (b) submit under the current version silently · (c) under the accepted version | (a): the only one satisfying BR-3.4 and BR-8.2 together; `cmd_campaign_join` already records it |
| O3 | **TP §3.2 wants short links caught as duplicates; SEC §3.4 forbids opening them** | (a) refuse unresolvable short links, ask for the full one · (b) accept and let the reviewer paste the id · (c) resolve on the server | (a). (c) breaks a security rule; official adapters may do it in M11. `youtu.be` and `instagr.am` are accepted |
| O4 | `social_accounts_platform_handle` counts unverified rows, so anybody can occupy another's handle | (a) partial index for verified only · (b) keep it; an unverified claim lapses after N hours and may be taken over · (c) support resolves | (b): DB §2, SEC §5 and an existing test (`records.test.ts:153`) want the index. Takeover deletes only an unverified row no clip uses |
| O5 | Who reviews: API §3.4 = reviewer + campaign_manager; BR §1 gives the queue to the reviewer only; nav.ts shows it to the reviewer only | allow both / reviewer only | Both: BR does not forbid it, API is explicit; add the role to nav |
| O6 | When may the client give an opinion, and does the agency wait? BR-3.7 is silent | wait for it / never wait / wait N hours | Never wait, never change status; possible only until the agency decides; the queue shows it. Recording the agency's differing decision as a further row satisfies "both recorded" |
| O7 | Clippers can read the client's opinion rows and `reviewer_id` today | leave / hide client rows / hide both | Hide client rows by policy; screens never show the reviewer's name. BR-3.5 needs only the reason to reach the clipper |
| O8 | A rejected clip keeps its key: a wrong-account rejection locks the true owner out of their own link | keep / free it on R7 / owner-only release command | Keep (BR-3.2 is system-wide, BR-7.7 may revive a rejection). Record as a known limit; support case |
| O9 | Unreviewed clips when a running campaign is cancelled (BR-2.10 silent; settlement demands none) | auto-reject / still reviewed | Still reviewed (as BR-3.8); expiry still runs. `clipper_campaigns` hides cancelled campaigns, so the clip reader must supply the title |
| O10 | Suspended clipper with a clip in `needs_changes` | allow resubmission / refuse and let it expire / stop the clock | Refuse (BR-8.4 "prevents submitting"); clock runs. Harsh if reinstated later: flag to the owner |
| O11 | Error for a wrong state: API = `INVALID_TRANSITION`, M4 commands = `INVALID_STATE` (table guard = `INVALID_TRANSITION`) | — | Follow M4 |
| O12 | Changing one's mind after approve/reject: no rule | undo window / none | None: approved leaves only by suspension/reversal (M6), rejected only by appeal |
| O13 | BR-1.3 "same social account" for staff | record staff handles / manual | Not enforceable: staff handles are not stored. Reviewer attention; report it |
| O14 | API §2: `idempotency_key` on every state change; M4 uses it only for money | add / skip | Skip: the link itself is the key. `CLIP_DUPLICATE` with detail `own` lets the form say "you already submitted this" after a double click |
| O15 | SEC §4: consent when linking an account, with date and text version; no column | column / audit row / defer | A checkbox plus audit fields (`consent_at`, text version) on `social_account.added`; text is a legal draft |
| O16 | Where the account check lives: sitemap has no page; nav gives `clippers` to M8/community, `review` to reviewer | new nav item / tab in review / wait for M8 | New item `accounts` for reviewer + community; M8 may fold it into the clipper file |
| O17 | Handles: application allows ASCII `[A-Za-z0-9._-]{2,60}` | same rule / per platform | Per-platform normaliser (strip `@`, accept a pasted profile link); YouTube handles may contain Arabic letters ○, so allow letters there. The table allows 1–80 |
| O18 | Enabled platforms at launch | setting / all five | All five (RM §4); the campaign's own `platforms` decides |
| O19 | A verified account whose handle later changes | new account / re-check | New account and check; old one stays with its clips. No edit command |
| O20 | Pausing between opening the form and submitting | — | Refused with `SUBMISSIONS_CLOSED` / `paused`; the form keeps the link |
| O21 | RM puts "my clips", "clips", "my accounts" in M7, nav.ts and the RM M5 bullets in M5 | — | M5 builds working screens without numbers; M7 adds views, rewards, appeal |

DB doc drift to correct with the module: DB §4 and §2 (new columns), DB §9 (client sees the handle through a reader), API §2.2 (new codes), SEC §3.6 if the secret key gets a new use, BR §3 code list (R7), BR §11 (new settings).

## 7. Tests the gate requires

### 7.1 Database (`supabase/tests/clips.test.ts`, names start with the rule)

Submission
1. BR-3.1 an approved, joined clipper with a verified account submits; status `submitted`; stats and audit row written.
2. BR-3.1 / BR-8.4 refused for applicant, suspended and banned clipper.
3. BR-3.1 refused when never joined, left, removed; an unseen campaign is `NOT_FOUND`.
4. BR-3.1 refused for an unverified account, another clipper's account (`NOT_FOUND`), and an account of another platform.
5. BR-3.1 refused for a platform outside the campaign.
6. BR-3.1 / BR-2.5 / BR-2.7 / BR-2.13 refused when paused, completed, cancelled, before `starts_at`, after `ends_at`, and when `submissions_closed_at` is set; open again after resume.
7. BR-3.2 every link of §4.4: same key letter → `CLIP_DUPLICATE`; different → accepted; each refusal with its code (table-driven).
8. BR-3.2 duplicate refused across campaigns, across clippers, and against a rejected clip; the answer does not say whose it is.
9. BR-3.2 twenty connections submit equivalent forms at once: exactly one clip.
10. BR-3.2 `cmd_clip_submit` takes no id argument, and the stored `url` is canonical, without tracking parameters.
11. BR-3.3 a link carrying another handle is refused; without a handle it is accepted for the reviewer to check; R7 rejects it.
12. BR-3.4 the clip stores the version in force; a later version changes neither the clip nor a resubmission; an old acceptance gives `TERMS_OUTDATED`.
13. BR-3.4 publishing a version while clips are submitted concurrently: each clip has the version in force at its commit.
14. API §6 the 31st submission in an hour is `RATE_LIMITED` also by direct call; the limit follows the setting.

Review
15. BR-3.5 approve, request changes and reject from `submitted` and `in_review`; each writes one review and one audit row.
16. BR-3.5 reject / request changes without code, without note, with blank note, with inactive, unknown or wrong-kind code, or R6 by hand: refused.
17. BR-3.5 every role × `cmd_clip_review`: reviewer, manager, owner pass; finance and community `FORBIDDEN`; client, clipper, outsider `NOT_FOUND`; owner without the second step is not staff.
18. Two reviewers decide at once: one decision, the other `INVALID_STATE`.
19. BR-3.6 request changes sets the deadline from the setting; resubmitting in time returns to `in_review`, keeps `submitted_at`, link and version.
20. BR-3.6 resubmission after the deadline is refused even before the task ran; by another clipper `NOT_FOUND`; on a clip not awaiting a fix `INVALID_STATE`.
21. BR-3.6 the task rejects with R6, no reviewer, notifies the clipper; second run changes nothing; it also runs for completed and cancelled campaigns.
22. BR-3.6 expiry and resubmission at the same moment give one consistent result.
23. BR-3.7 opinion off → `CLIENT_REVIEW_OFF`; on → owner and `review_clips` member pass; other member `FORBIDDEN`; other brand `NOT_FOUND`; status unchanged.
24. BR-3.7 client rejects, agency approves: the clip is approved and both rows remain; also the reverse.
25. BR-3.8 a clip submitted before closing is reviewed after pause, closing, completion and cancellation; not after settlement.
26. BR-2.8 settlement is blocked while a clip waits and possible once decided or expired.
27. The table guard refuses every arrow not listed in §3.2, even for the database owner; key columns do not change.
28. BR §9 each decision notifies only that clipper; "awaiting opinion" reaches only owner / `review_clips` holders, once per campaign while unread.

Accounts and access
29. Adding returns a code; the handle is unique regardless of case, `@` and spaces; taken → `ACCOUNT_TAKEN`.
30. O4 an old unverified claim can be taken over; a verified one, or one with clips, never.
31. Verify: reviewer, community, owner only; refusing needs a note; the clipper sees the note; removal refused when a clip uses the account.
32. Access matrix: new functions in `callable`; client's rows hidden from the clipper; readers give no rows to other brands, clippers, applicants, `anon`; the client's reader carries the handle and no code, note or id of the account.
33. `rejection_reasons`: R7 present; save by manager/owner only; R6 cannot be switched off.

### 7.2 Unit
34. Zod rules for link, note, reason, handle; every new error code has a sentence in both languages; nav roles of `review` and `accounts`.
35. If the form checks links locally: the same table of §4.4 runs against the TypeScript copy.

### 7.3 Stack (`tests/stack/`)
36. Direct Data API: inserting/updating `clips`, `clip_reviews`, `social_accounts` is refused (`42501`) for every signed-in role.
37. Direct `cmd_clip_submit` / `cmd_clip_review` meets the same refusals; `cmd_run_due_clips` refused to signed-in people.
38. TP §7 a submitted link to a listening local address is refused **and the listener receives no request**.
39. The expiry job is registered once in `cron.job` on the local stack.

### 7.4 Browser journeys (`tests/e2e/`)
40. ر٢ part: clipper adds an account → reviewer verifies it → clipper joins → submits → reviewer approves → the clipper sees "accepted" with no invented view number.
41. Fix loop: request changes → the clipper sees reason, note and time left → resubmits → approved.
42. ر٣ part: rejected → reason label and note visible to the clipper (the appeal itself is M7/M8).
43. Client opinion: on for the campaign → client rejects with a reason → agency approves → both shown to client and agency, not to the clipper.
44. Duplicate by another form and a short link: each sentence says what to do; the typed link stays in the field.
45. A reviewer opens only what the role allows; finance gets "not found" at `/admin/review`.
46. Keyboard only: submit and decide; language switched mid-journey; quality and screenshot specs for all new pages at three widths.
47. XSS/SQL payloads in note, resubmission note and handle are shown as text.

Not provable automatically: that the clip really belongs to the account, and its quality (TP §11). Not to be claimed: any platform connection.
