# Module 4 — the database contract the application layer codes against

Written 23 December 2026 from the working tree of `/home/user/nn` (branch `claude/sharp-newton-sby8nt`, HEAD `073820b`).

**How this was produced.** By reading the migrations, the tests and the generated types. Nothing was executed for it: no test suite, build, type check or database command. "As tested" means a test in `campaigns.test.ts` asserts the behaviour; it does not mean the test was run for this document. A statement marked *inferred* follows from the code but is asserted by no test that was read. The specification documents were used only to list where they disagree with the database (§9.10).

**Working tree note.** `platform/docs/DEVELOPER-GUIDE.md` and `platform/.gitignore` carry uncommitted edits made by someone else. The guide's lines 24-29 now say a module's own migrations "may still be corrected in place" until the module is closed. That text is uncommitted; it is quoted here as the working tree has it, not as an approved rule.

## Citations

Every citation is `ALIAS:line` or `ALIAS:from-to`.

| Alias | File |
|---|---|
| M01 | `/home/user/nn/platform/supabase/migrations/20261222000100_foundation.sql` |
| M02 | `/home/user/nn/platform/supabase/migrations/20261222000200_identity.sql` |
| M03 | `/home/user/nn/platform/supabase/migrations/20261222000300_campaigns.sql` |
| M05 | `/home/user/nn/platform/supabase/migrations/20261222000500_ledger.sql` |
| M06 | `/home/user/nn/platform/supabase/migrations/20261222000600_finance.sql` |
| M07 | `/home/user/nn/platform/supabase/migrations/20261222000700_operations.sql` |
| M08 | `/home/user/nn/platform/supabase/migrations/20261222000800_access_baseline.sql` |
| M09 | `/home/user/nn/platform/supabase/migrations/20261222000900_reference_data.sql` |
| M10 | `/home/user/nn/platform/supabase/migrations/20261222001000_authz.sql` |
| M11 | `/home/user/nn/platform/supabase/migrations/20261222001100_access_policies.sql` |
| M12 | `/home/user/nn/platform/supabase/migrations/20261222001200_identity_commands.sql` |
| M13 | `/home/user/nn/platform/supabase/migrations/20261222001300_public_site.sql` |
| M14 | `/home/user/nn/platform/supabase/migrations/20261222001400_campaign_content.sql` |
| M15 | `/home/user/nn/platform/supabase/migrations/20261222001500_campaign_lifecycle.sql` |
| M16 | `/home/user/nn/platform/supabase/migrations/20261222001600_clients_clippers_funding.sql` |
| T | `/home/user/nn/platform/supabase/tests/campaigns.test.ts` |
| AM | `/home/user/nn/platform/supabase/tests/access-matrix.ts` |
| W | `/home/user/nn/platform/supabase/tests/world.ts` |
| SHIM | `/home/user/nn/platform/supabase/tests/shim/supabase_shim.sql` |
| DA | `/home/user/nn/platform/tests/stack/direct-api.test.ts` |
| TY | `/home/user/nn/platform/lib/supabase/database.types.ts` |
| CFG | `/home/user/nn/platform/supabase/config.jsonc` |
| DG | `/home/user/nn/platform/docs/DEVELOPER-GUIDE.md` |
| PR | `/home/user/nn/PROGRESS.md` |
| BR | `/home/user/nn/docs/specs/BUSINESS-RULES.md` |
| API | `/home/user/nn/docs/specs/API-SPECIFICATION.md` |

Application files are cited by their path under `/home/user/nn/platform/`, for example `lib/errors.ts:36-44`.

## Two corrections to the names in the task

- There is no table `campaign_terms`. The table is `public.campaign_terms_versions` (M03:101-114).
- `campaign_stats` is a table, not a view (M06:117-127). The only views in the whole schema are `clipper_campaigns` (M11:100-116, replaced by M15:877-897) and `clipper_campaign_terms` (M11:119-123); a search of every migration for `create view` finds no other.

---

## 0. Rules that hold for every call

### 0.1 How a call reaches the database

- The Data API exposes schema `public` only, and cuts any list at 200 rows (CFG:10, CFG:12).
- `authenticated` can only SELECT, through row-level security. Every write is a `public.cmd_*` function, `security definer`, with an empty search path (DG:35-37; M08:19-32).
- A function can be called only if the grant block at the end of the latest migration names it: M16:388-456. The same list is written in AM:209-264 and tested from there.
  - `authenticated`: M16:396-448.
  - `anon` and `authenticated`: `invite_preview(text)`, `signup_options()` (M16:449).
  - `service_role` only: `cmd_rate_limit`, `cmd_submit_inquiry`, `cmd_file_attest`, `cmd_file_release`, `cmd_run_due_campaigns` (M16:450-456; AM:263). A signed-in user who calls one gets PostgreSQL error `42501` (DA:269-270; as tested for `cmd_file_attest`, T:916).
- Service-role calls belong in `lib/supabase/system.ts` and nowhere else (DG:78-79, DG:148-150). Today that file holds `countAttempt` and `submitInquiry` only (`lib/supabase/system.ts:28-37`, `:50-62`).
- *Inferred:* with the secret key there is no user, so `authz.uid()` is null and every user command answers `UNAUTHENTICATED`. The server cannot act "as the system" through a user command.

### 0.2 Errors

- `internal.fail(code, detail)` is `raise exception '%', p_code using detail = coalesce(p_detail, '')` (M12:21-25). Through the Data API the code is the `message` of the error body (DA:300-309) and the detail is its `details` (DG:70-72). When a function passes no detail, the detail is an empty string, never null (M12:21-25). How PostgREST shows an empty detail was not checked.
- "It does not exist" and "it is not yours" are the same `NOT_FOUND` (DG:73).
- A suspended account, a session that skipped the second step on an account that has one, and an idle session all get `UNAUTHENTICATED`, not `FORBIDDEN`: `authz.uid()` returns null for them (M10:77-83). As tested for a suspended account: T:171.
- Three codes come from the trigger `campaigns_guard`, not from a command: `CAMPAIGN_LOCKED`, `INVALID_TRANSITION`, `TERMS_FROZEN` (M15:17-55). *Inferred:* no command reaches them, because each command checks the state first. The tests reach them with direct updates (T:297-301, T:589-594, T:599-633).
- The ledger has its own codes: `IDEMPOTENCY_KEY_REUSED` with the detail `this idempotency key was already used for a different transaction` (M05:302-303), `LIVE_LEDGER_DISABLED` (M05:144-147), `INSUFFICIENT_BALANCE` (M05:176-177). *Inferred:* the Module 4 commands check before they post, so these are a second line of defence and are not expected on a screen.
- No `VALIDATION_FAILED` raised by a Module 4 function carries a detail. The database never says which field failed.

### 0.3 Who the database thinks the caller is (M10)

| Helper | True when | Lines |
|---|---|---|
| `authz.uid()` | profile exists and is `active`; second step done if the account has one; session not idle | M10:77-83 |
| `authz.agency_roles()` | the caller's agency roles, **only at `aal2`**; empty otherwise | M10:105-108 |
| `authz.is_agency()` | holds any agency role (at `aal2`) | M10:110-113 |
| `authz.is_owner()` | holds `agency_owner` | M10:115-118 |
| `authz.has_agency_role(a, b…)` | holds one of the roles, **or is the agency owner** | M10:121-124 |
| `authz.brand_orgs()` | brand organisations the caller belongs to, **while the organisation is `active`** | M10:127-133 |
| `authz.brand_orgs_with(p)` | those where the caller is `brand_owner` or has `permissions.<p> = true` | M10:136-143 |
| `authz.is_brand_owner(org)` | `brand_owner` of that active brand organisation | M10:145-152 |
| `authz.brand_campaign(c)` | campaign `c` belongs to one of `brand_orgs()` | M10:167-171 |
| `authz.brand_campaign_with(c, p)` | campaign `c` belongs to one of `brand_orgs_with(p)` | M10:173-178 |
| `authz.clipper_id()` | the caller has a clipper profile, in any status | M10:155-158 |
| `authz.clipper_approved()` | that profile is `approved` | M10:160-164 |
| `authz.clipper_in_campaign(c)` | a participant row exists, in any status | M10:181-186 |
| `authz.clipper_active_in_campaign(c)` | participant `joined`, clipper `approved`, campaign `active` or `paused` | M14:141-150 |

Brand permission keys: `request_campaign`, `review_clips`, `view_billing`, `manage_team` (`lib/auth/context.ts:7`; validated by `internal.valid_permissions`, M12:216-223). A brand owner passes every permission check (M10:142).

Personas named below are those of the test world (W:10-33): agency `owner`, `manager`, `reviewer`, `finance`, `community`, all acting at `aal2` (W:52-60, T:28); `owner_aal1`; brand A `ownerA`, `memberA` (no permission), `billingA` (`view_billing`), `teamA` (`manage_team`), `suspendedA` (suspended account); `ownerB`; `clipperX` and `clipperY` (approved); `applicantZ` (applied); `outsider` (signed in, no profile); `anon`. A member holding `request_campaign` is made inside one test (T:155-156); no test persona holds `review_clips`.

### 0.4 Checks that many commands share

- **ACTOR(campaign)** is `internal.campaign_actor` (M14:73-96). In order: `UNAUTHENTICATED` (no valid session, 78-80) → `NOT_FOUND` (no such campaign, 81-84) → answers `'agency'` for a campaign manager or the owner (85-87) → answers `'brand'` when the campaign's organisation is in `brand_orgs_with('request_campaign')` (88-90) → `FORBIDDEN` for other agency staff and for other members of that brand (91-93) → `NOT_FOUND` for everyone else: another brand, a clipper, an outsider (94).
- **MANAGER(campaign)** is `internal.campaign_for_manager` (M15:86-96): ACTOR, then `FORBIDDEN` unless the answer is `'agency'`. It locks the campaign row. So a client who may request campaigns gets `FORBIDDEN` from a manager command on their own campaign, and another client gets `NOT_FOUND`.
- **ROLE(r…)** is `internal.require_agency_role` (M16:119-131): `UNAUTHENTICATED` → `NOT_FOUND` when the caller is not agency staff → `FORBIDDEN` when staff without one of the roles. The owner always passes.
- **REASON(text)** is `internal.required_reason` (M15:74-83): trims; `VALIDATION_FAILED` above 1000 characters; `REASON_REQUIRED` when empty or shorter than 3 characters.
- Cleaning helpers. `clean_text(v, max)`: trims, turns empty into null, `VALIDATION_FAILED` above `max` (M13:51-60). `clean_name(v, max)`: collapses runs of white space, trims, `VALIDATION_FAILED` when empty or above `max` (M12:47-56). `clean_amount(v, required)`: `VALIDATION_FAILED` when null and required, when `<= 0`, or above 100,000,000,000 halalas (M15:116-123). `clean_platforms(v)`: removes duplicates, sorts, `VALIDATION_FAILED` when null or empty (M15:104-114). `is_http_url(v)`: `^https?://[a-z0-9]([a-z0-9.-]*[a-z0-9])?(:[0-9]{2,5})?(/[^\s]*)?$`, case-insensitive, at most 500 characters (M13:62-65).
- Notifications. `internal.notify(user, kind, title_ar, title_en, link)` (M14:105-111). `internal.notify_agency(roles, …)` writes one row for every active agency member who holds one of the roles **or `agency_owner`**, except the caller (M14:114-124). `internal.notify_brand(org, …)` writes one row for every active member of the organisation who is `brand_owner` or has `request_campaign`, except the caller (M14:127-137). A row carries `kind`, `title_ar`, `title_en` and `link` only; `body_ar` and `body_en` stay null.
- Links. `internal.campaign_link(panel, id)` is `'/' || panel || '/campaigns/' || id` with the panel `admin`, `brand` or `clipper` (M15:98-101).
- State changes. `internal.campaign_transition` sets `status`, **overwrites `status_reason`** (with null when no reason is given), writes a `campaign_state_events` row and an audit row `campaign.<new status>` (M15:58-72).
- A null id behaves like an unknown id (*inferred* from the lookups; not tested).

---

## 1. Functions

Format of each entry: signature and return; **In** (order, SQL type, whether null is accepted); **Who**; **Errors**, in the order the function checks them; **Does** (state, notifications, audit, ledger).

### 1.1 Session, and the older functions Module 4 leans on

#### `session_context()` returns `jsonb` — M12:62-133

- **In:** nothing.
- **Returns:** `null` when there is no signed-in user (M12:76-78, 81-83). Otherwise one object with the keys `user_id`, `email`, `email_confirmed`, `has_profile`, `full_name`, `locale`, `status`, `aal`, `agency_roles`, `mfa_enrolled`, `mfa_required`, `session_expired`, `brands`, `clipper` (M12:110-132). `brands` is an array of `{org_id, name_ar, name_en, roles, permissions}` for **active** brand organisations, ordered by creation (M12:124-129). `clipper` is `{status, display_name}` or null (M12:130-131).
- **Who:** any signed-in session. It raises nothing.
- **Does:** records session activity (M12:96-108). It is not a pure read.
- **Watch:** `agency_roles` is the raw list, not gated on the second step (M12:86-89, 119), while the database gives a session below `aal2` no agency role at all (M10:105-108). `requireAgency` asks for `aal2` (`lib/auth/guards.ts:37-44`).

#### `cmd_rate_limit(p_bucket text, p_subject text)` returns `jsonb` — M12:526-556 — service_role only

Described in §7.

#### `team_members(p_org_id uuid)` returns table — M12:488-511

- **Returns columns:** `membership_id uuid`, `user_id uuid`, `full_name text`, `email text`, `roles public.member_role[]`, `permissions jsonb`, `joined_at timestamptz`; ordered by joining date; no row limit of its own.
- **Who:** the owner; any agency staff for the agency organisation; a campaign manager for any other organisation; a member of that brand organisation (M12:496-501).
- **Errors:** `UNAUTHENTICATED` (493-495) → `NOT_FOUND` for everyone else (502).
- **Use in Module 4:** the people of one client, on the client's page.

#### `cmd_invite_member(p_org_id uuid, p_email text, p_roles public.member_role[], p_permissions jsonb default '{}')` returns `jsonb` — M12:288-341

- **In:** `p_org_id` required; `p_email` required, lower-cased and trimmed, at most 254 characters; `p_roles` required, at least one; `p_permissions` optional, null is read as `{}`.
- **Returns:** `{invitation_id, token, expires_at}` (M12:340). The token is shown here once; only its hash is stored (M12:286-287, 333-335). As tested: a 64-character hexadecimal token (DA:311-313).
- **Who (for a brand organisation):** its `brand_owner`, or a campaign manager or the owner on its behalf (M12:253). A member with `manage_team` may invite plain `brand_member`s and may not hand out a permission they do not hold (M12:256-258, 309-317). The organisation must be `active` (M12:238-241).
- **Errors, in order:** `UNAUTHENTICATED` (235-237) → `NOT_FOUND` (organisation missing or not active, 238-241; or the caller is neither a member nor agency staff, 260-262) → `FORBIDDEN` (263) → `VALIDATION_FAILED` (email, 304-306; no role or invalid permissions, 275-277) → `ROLE_ORG_MISMATCH` (a non-brand role for a brand organisation, 278-280) → `FORBIDDEN` (the `manage_team` limits, 309-317) → `ALREADY_MEMBER` (320-323). `REAUTH_REQUIRED` and `CLIPPER_CANNOT_BE_STAFF` apply to the agency's own team only (247-249, 324-327).
- **Does:** expires an earlier pending invitation for the same address (330-331); inserts the invitation; audit `team.invited` (338-339). It writes no notification and sends nothing: delivering the token is the application's job.
- **Use in Module 4:** a manager invites a new client's first owner. As tested: T:1107.
- **Watch:** a suspended client organisation cannot be invited into (`NOT_FOUND`), because of M12:238 (*inferred*).

#### `cmd_update_inquiry(p_id uuid, p_status text, p_note text default null)` returns `void` — M13:144-172

- **In:** `p_id` required; `p_status` text, one of `new`, `in_progress`, `closed`; `p_note` optional, at most 2000 characters.
- **Who:** owner, campaign manager, community.
- **Errors, in order:** `VALIDATION_FAILED` (note above 2000 characters; cleaned in the declare section, 149) → `UNAUTHENTICATED` (151-153) → `NOT_FOUND` (caller is none of the three roles, 154-156) → `VALIDATION_FAILED` (status, 157-159) → `NOT_FOUND` (no such inquiry, 160-163).
- **Does:** sets the status; `note = coalesce(new, old)`, so a note cannot be cleared; sets `handled_by` and `handled_at`, or clears both when the status returns to `new`; audit `inquiry.updated`. No notification.
- **Already wired:** `lib/site/actions.ts:148-163`.

### 1.2 Drafts

#### `cmd_campaign_create_draft(p_org_id uuid, p_title_ar text, p_title_en text, p_objective text, p_audience_note text, p_category text, p_platforms public.platform_t[], p_requested_budget bigint)` returns `uuid` — M15:127-167

| # | Parameter | Null accepted | Rule |
|---|---|---|---|
| 1 | `p_org_id uuid` | no | a brand organisation that is active |
| 2 | `p_title_ar text` | no | 1 to 160 characters after cleaning (`clean_name`) |
| 3 | `p_title_en text` | yes | at most 160 |
| 4 | `p_objective text` | yes here; needed to submit | at most 2000 |
| 5 | `p_audience_note text` | yes | at most 1000 |
| 6 | `p_category text` | yes | at most 60; free text, the database has no list of categories |
| 7 | `p_platforms public.platform_t[]` | no | at least one of `tiktok`, `instagram`, `youtube`, `snapchat`, `x` (M01:23) |
| 8 | `p_requested_budget bigint` | yes here; needed to submit | halalas, 1 to 100,000,000,000 |

- **Returns:** the new campaign's id.
- **Who and errors, in order:** `UNAUTHENTICATED` (142-144) → `NOT_FOUND` unless the organisation is a brand, is active, and the caller is agency staff or one of its members (146-150) → `FORBIDDEN` unless the caller is a campaign manager or the owner, or the brand's owner, or a member with `request_campaign` (151-153) → `VALIDATION_FAILED` (157-160).
- **As tested:** `ownerA` succeeds (T:152-153); `memberA` is `FORBIDDEN` until given `request_campaign` (T:154-156); `reviewer`, `finance`, `community` are `FORBIDDEN` (T:166-168); `ownerB` and `clipperX` get `NOT_FOUND` (T:169-170); a suspended account gets `UNAUTHENTICATED` (T:171); the agency's own organisation as `p_org_id` is `NOT_FOUND` (T:174); bad input is `VALIDATION_FAILED` (T:175-176).
- **Does:** inserts the campaign in `draft` with `created_by` = caller and `managed_by` = caller only when the caller is agency staff (160; as tested T:159-162); the `code` is generated, `CM-` followed by a sequence number padded to four digits (M03:30-31); state event null → draft (162-163); audit `campaign.created` with `{org_id, on_behalf}` (164-165). **No notification**: a client is not told when the agency opens a draft for it.

#### `cmd_campaign_update_draft(p_campaign uuid, p_title_ar text, p_title_en text, p_objective text, p_audience_note text, p_category text, p_platforms public.platform_t[], p_requested_budget bigint)` returns `void` — M15:169-198

- **In:** the campaign id, then the same seven fields with the same rules. The call replaces all seven: a null clears the field (188-196).
- **Who:** ACTOR (181).
- **Errors, in order:** ACTOR errors → `INVALID_STATE` unless the campaign is `draft` (184-187) → `VALIDATION_FAILED` (189-195).
- **Does:** audit `campaign.draft_updated` with `{side}` (197). No notification.

#### `cmd_campaign_submit(p_campaign uuid)` returns `void` — M15:201-224 — draft → in_review

- **Who:** ACTOR.
- **Errors, in order:** ACTOR errors → `INVALID_STATE` unless `draft` (209-211) → `CAMPAIGN_INCOMPLETE` with the detail a comma-separated list, in this order, of what is missing: `objective`, `requested_budget`, `raw_content` (212-219). `raw_content` means no content item of kind `raw` exists; an item that is a link counts (214).
- **As tested:** detail `objective,requested_budget,raw_content` (T:184) and `raw_content` (T:190).
- **Does:** draft → in_review (220); notifies campaign managers and the owner, kind `campaign.submitted`, `حملة بانتظار المراجعة: <code>` / `Campaign waiting for review: <code>`, link `/admin/campaigns/<id>` (221-223; as tested T:203-206).

#### `cmd_campaign_return(p_campaign uuid, p_note text)` returns `void` — M15:227-241 — in_review → draft

- **In:** `p_note` required, 3 to 1000 characters.
- **Who:** MANAGER (230).
- **Errors, in order:** MANAGER errors → REASON errors (231) → `INVALID_STATE` unless `in_review` (233-235).
- **Does:** sets `managed_by` if it was empty (236); in_review → draft with the note as the reason (237); notifies the client, kind `campaign.returned`, `مطلوب تعديل على الحملة: <code>` / `Changes requested on campaign: <code>`, link `/brand/campaigns/<id>` (238-240).
- **Watch:** the note sits in `campaigns.status_reason` only until the next transition overwrites it (M15:66). The lasting copy is the `reason` of the timeline row (as tested T:221-223).

### 1.3 Content (the upload sequence itself is in §5)

`internal.campaign_takes_content(status)` is true for `draft`, `in_review`, `approved`, `active`, `paused` (M14:99-102). Every content command answers `INVALID_STATE` outside those states.

#### `cmd_campaign_prepare_upload(p_campaign uuid, p_mime text, p_size bigint)` returns `jsonb` — M14:204-227

- **In:** all three required. `p_mime` is one of the six accepted types (§5.1). `p_size` is the size in bytes the browser reports.
- **Returns:** `{"bucket": "campaign-assets", "path": "<campaign id>/<random uuid>", "max_bytes": <limit for this type>}` (223-226).
- **Who:** ACTOR (207).
- **Errors, in order:** ACTOR errors → `INVALID_STATE` (210-213) → `FILE_TYPE_NOT_ALLOWED` (214-216) → `FILE_TOO_LARGE` when the size is null, below 1 or above the limit (217-219) → `TOO_MANY_FILES` when the campaign already has 50 content items (220-222).
- **Does:** nothing. No row, no lock, no audit, no reservation of the path.

#### `cmd_file_attest(p_bucket text, p_path text, p_mime text, p_size bigint)` returns `void` — M14:231-246 — service_role only

- **In:** all four required. The type and size are what the **server** found in the stored file.
- **Errors, in order:** `FILE_TYPE_NOT_ALLOWED` (234-236) → `FILE_TOO_LARGE` (237-239) → `UPLOAD_NOT_FOUND` when no object has that bucket and name (240-242).
- **Does:** writes or replaces the row of `internal.upload_checks` for that bucket and path (243-245). No audit.
- **Watch:** it accepts any bucket name and trusts the type and size it is given. The check of the first bytes is the application's work.

#### `cmd_campaign_add_asset(p_campaign uuid, p_path text, p_kind public.asset_kind, p_title text)` returns `uuid` — M14:258-295

- **In:** `p_campaign`, `p_path` (as returned by prepare), `p_kind` (`raw`, `brief`, `brand`, `other`; M01:31) required; `p_title` optional, at most 160 characters.
- **Returns:** the id of the new `campaign_assets` row.
- **Who:** ACTOR (262), and the caller must be the person who uploaded the object.
- **Errors, in order:** ACTOR errors → `INVALID_STATE` (268-271) → `UPLOAD_NOT_FOUND` when the kind or the path is null, when the first segment of the path is not this campaign's id, or when no object in `campaign-assets` has that name **and `owner_id = auth.uid()`** (272-276) → `UPLOAD_NOT_FOUND` when the server has not attested the file (277-280) → `TOO_MANY_FILES` (281-283) → `VALIDATION_FAILED` when the title is above 160 characters (289).
- **Does:** consumes the attestation (277); inserts `files` with the type and size **the server attested**, `owner_user_id` = caller, `org_id` = the campaign's organisation, `purpose = 'campaign_asset'` (285-287; as tested T:934-935); the file's `scan_status` stays `pending` (as tested T:936-937); inserts `campaign_assets` (288-291); audit `campaign.asset_added` with `{campaign_id, kind, mime, size_bytes, side}` (292-293). No notification.
- **Starting visibility:** `visible_to_clippers = (kind = 'raw' and (side = 'agency' or status in ('draft', 'in_review')))` (M14:251-255). Briefs, brand files and "other" start hidden. Raw content a client adds after approval starts hidden (as tested T:866-885).

#### `cmd_campaign_add_link(p_campaign uuid, p_url text, p_kind public.asset_kind, p_title text)` returns `uuid` — M14:298-324

- **In:** `p_url` required, trimmed, must pass `is_http_url`; `p_kind` required; `p_title` optional, at most 160.
- **Who:** ACTOR (302).
- **Errors, in order:** ACTOR errors → `INVALID_STATE` (307-310) → `VALIDATION_FAILED` (kind null or bad address, 311-313; as tested T:829-831) → `TOO_MANY_FILES` (314-316) → `VALIDATION_FAILED` (title above 160, 318).
- **Does:** inserts a `campaign_assets` row with `url` and no file, same starting visibility rule (317-320); audit `campaign.asset_added` with `{campaign_id, kind, link: true, side}` (321-322).

#### `cmd_campaign_remove_asset(p_asset uuid)` returns `jsonb` — M14:329-357

- **Returns:** `null` for a link; `{"bucket", "path"}` for a file, so the server can delete the object (355-356; as tested T:850-851).
- **Who:** ACTOR on the item's campaign (344). The agency while the campaign takes content; the client **only while the campaign is `draft`** (346).
- **Errors, in order:** item missing → `UNAUTHENTICATED` when there is no valid session, else `NOT_FOUND` (337-343) → ACTOR errors → `INVALID_STATE` (346-348; as tested for a client after submitting, T:854).
- **Does:** deletes the item, then its `files` row (349-352); audit `campaign.asset_removed` with `{campaign_id, kind, title}` (353-354). The stored object is **not** deleted by the database.

#### `cmd_campaign_set_asset_visibility(p_asset uuid, p_visible boolean)` returns `void` — M14:360-381

- **Who:** the agency side only (campaign manager, owner).
- **Errors, in order:** item missing → `UNAUTHENTICATED` or `NOT_FOUND` (365-371) → ACTOR errors, then `FORBIDDEN` unless `'agency'` (372-374; as tested for `ownerA` and `reviewer`, T:860-861) → `VALIDATION_FAILED` when `p_visible` is null (375-377).
- **Does:** sets `visible_to_clippers`; audit `campaign.asset_visibility` (378-380). No notification.
- **Watch:** there is no check of the campaign's state. It works on a completed, settled or cancelled campaign too.

#### `cmd_file_release(p_bucket text, p_path text)` returns `boolean` — M14:385-393 — service_role only

- **Returns:** `false` when a `files` row still points at that bucket and path; otherwise deletes the attestation, if any, and returns `true` (as tested T:940-943). It raises nothing. The server deletes the object only after `true`.

#### `campaign_content(p_campaign uuid)` returns table — M14:397-415

- **Returns columns:** `id uuid`, `kind public.asset_kind`, `title text` (nullable), `url text` (null for a file), `file_id uuid` (null for a link), `mime text` and `size_bytes bigint` (null for a link), `visible_to_clippers boolean`, `created_at timestamptz`, `added_by_name text` (nullable), `added_by_side text` (`'agency'`, `'brand'` or null). Ordered by `created_at`, `id`.
- **Who:** any agency staff, and any member of the campaign's brand (413). Everyone else gets **no rows and no error** (as tested for `ownerB` and `clipperX`, T:846-847).
- **Watch:** it returns neither the bucket nor the path. A download needs the `files` row (§5.6).

### 1.4 Review, terms and approval

#### `cmd_campaign_set_terms(p_campaign uuid, p_terms jsonb)` returns `jsonb` — M15:286-371

- **In:** the campaign id and one JSON object, described key by key in §4.1. A null `p_terms` is read as `{}` and then fails validation (290, 311-314).
- **Returns:** `{"fee_amount": <halalas>}` (370).
- **Who:** MANAGER (289). As tested: `ownerA` and `finance` get `FORBIDDEN`, `clipperX` gets `NOT_FOUND` (T:253-255).
- **Errors, in order:** MANAGER errors → `INVALID_STATE` unless `in_review` (307-309; as tested after approval, T:295) → `VALIDATION_FAILED`, with no detail, for anything wrong in the object (311-343; as tested T:256-271).
- **Does:** writes every commercial column in one update (346-364) and sets `managed_by` if empty (363); audit `campaign.terms_set` with the amounts before and after (365-369). No state change, no notification.
- **Watch:** each call replaces everything. A key left out goes back to its default, not to its previous value (as tested for an unused rate, T:272-278).

#### `cmd_campaign_publish_terms(p_campaign uuid, p_body_ar text, p_body_en text, p_requirements jsonb, p_change_note text default null, p_changes jsonb default null)` returns `int` — M15:391-465

- **In:** see §4.3 and §4.4. `p_body_ar` required; `p_body_en`, `p_requirements`, `p_change_note`, `p_changes` accept null.
- **Returns:** the new version number, `coalesce(current_terms_version, 0) + 1` (438).
- **Who:** MANAGER (401). As tested: `ownerA` gets `FORBIDDEN` on their own campaign (T:321).
- **Errors, in order:** MANAGER errors → `VALIDATION_FAILED` when the note is above 1000 characters (405) → `INVALID_STATE` unless the status is `in_review`, `approved`, `active` or `paused` (409-411) → `VALIDATION_FAILED` for the body, the requirements or the shape of the changes (412-420) → while `in_review`: `VALIDATION_FAILED` when `p_changes` is not empty (421-424) → after approval: `REASON_REQUIRED` when the note is missing or shorter than 3 characters (426-428; as tested T:320), `VALIDATION_FAILED` for a change key outside the five allowed or a price the pricing model does not use (429-435; as tested T:322-325), `VALIDATION_FAILED` for a bad value (448-450).
- **Does:** updates the prices and limits named in `p_changes` together with `current_terms_version` (440-447); inserts the `campaign_terms_versions` row with the commercial snapshot taken after the update (451-453); audit `campaign.terms_published` with `{version, changes, note}` (454-455). When the campaign is `active` or `paused`, writes one notification for every participant whose status is `joined`: kind `campaign.terms_updated`, `تحديث على تعليمات الحملة: <code>` / `Campaign instructions updated: <code>`, link `/clipper/campaigns/<id>` (457-463; as tested T:343-346). The client is not notified.

#### `cmd_campaign_approve(p_campaign uuid)` returns `void` — M15:468-497 — in_review → approved

- **Who:** MANAGER (471).
- **Errors, in order:** MANAGER errors → `INVALID_STATE` unless `in_review` (474-476) → `TERMS_INCOMPLETE` with the detail a comma-separated list, in this order, of `commercial_terms` (one of `pricing_model`, `rewards_budget`, `fee_amount`, `starts_at`, `ends_at` is null, 477-480) and `instructions` (no version published, 481-483) → `CAMPAIGN_ENDED` when `ends_at <= now()` (487-489).
- **As tested:** detail `commercial_terms,instructions` (T:286) and `instructions` (T:288).
- **Does:** sets `managed_by` if empty (490); in_review → approved (491); notifies the client, kind `campaign.approved`, `اعتُمدت الحملة: <code>` / `Campaign approved: <code>`, link `/brand/campaigns/<id>` (492-493); notifies finance and the owner, kind `campaign.awaiting_funding`, `حملة بانتظار التمويل: <code>` / `Campaign waiting for funding: <code>`, link `/admin/campaigns/<id>` (494-496). As tested: T:302-309.
- From here the trigger freezes the terms (§3.3).

### 1.5 Running a campaign

#### `cmd_campaign_activate(p_campaign uuid)` returns `void` — M15:524-547 — approved → active

- **Who:** MANAGER.
- **Errors, in order:** MANAGER errors → `INVALID_STATE` unless `approved` (529-531) → `CAMPAIGN_NOT_FUNDED` when the campaign has no standing funding entry or its budget account holds less than `rewards_budget` (532-535) → `CAMPAIGN_NOT_STARTED` when `starts_at > now()` (536-538) → `CAMPAIGN_ENDED` when `ends_at <= now()` (539-541).
- **As tested:** not funded T:356, T:360; `finance` and `ownerA` `FORBIDDEN` T:363-364; not started T:366; ended T:368.
- **Does:** creates the `campaign_stats` row, or resets it, with `remaining = rewards_budget` (542-543); approved → active; notifies the client, kind `campaign.active`, `بدأت الحملة: <code>` / `Campaign is live: <code>`, link `/brand/campaigns/<id>` (545-546). Clippers are not notified. From now on every approved clipper sees the campaign in `clipper_campaigns` (as tested T:373-374).
- **Watch:** nothing activates a campaign automatically (§3.4).

#### `cmd_campaign_pause(p_campaign uuid, p_reason text)` returns `void` — M15:550-565 — active → paused

- **In:** `p_reason` required, 3 to 1000 characters.
- **Errors, in order:** MANAGER errors → REASON errors → `INVALID_STATE` unless `active` (556-558).
- **Does:** clears a pending pause request; active → paused with the reason; notifies the client, kind `campaign.paused`, `أُوقفت الحملة مؤقتاً: <code>` / `Campaign paused: <code>`, brand link (563-564). Participants are not notified.

#### `cmd_campaign_resume(p_campaign uuid)` returns `void` — M15:568-582 — paused → active

- **Errors, in order:** MANAGER errors → `INVALID_STATE` unless `paused` → `CAMPAIGN_ENDED` when `ends_at <= now()` (576-578; as tested T:455).
- **Does:** paused → active; notifies the client with the kind `campaign.active` — the same kind as activation — and the titles `استُؤنفت الحملة: <code>` / `Campaign resumed: <code>`, brand link (580-581).

#### `cmd_campaign_request_pause(p_campaign uuid, p_reason text)` returns `void` — M15:585-606

- **Who:** the client side only: the brand's owner or a member with `request_campaign`.
- **Errors, in order:** ACTOR errors (588) → REASON errors (589) → `FORBIDDEN` when the caller is on the agency side (592-594) → `INVALID_STATE` unless `active` (596-598).
- **Does:** sets `pause_requested_at`, `pause_requested_by`, `pause_request_note` on the campaign (599-601). A second request replaces the first; there is no check for a pending one. Audit `campaign.pause_requested` (602). Notifies campaign managers and the owner, kind `campaign.pause_requested`, `العميل يطلب إيقاف الحملة: <code>` / `The client asks to pause campaign: <code>`, link `/admin/campaigns/<id>` (603-605). The state does not change.
- **As tested:** T:394-418.

#### `cmd_campaign_dismiss_pause_request(p_campaign uuid)` returns `void` — M15:609-625

- **Errors, in order:** MANAGER errors → `INVALID_STATE` when no request is pending (614-616).
- **Does:** clears the three columns (617-619); audit `campaign.pause_request_dismissed` (620-621); notifies **only the person who asked**, kind `campaign.pause_request_dismissed`, `لم يُنفَّذ طلب إيقاف الحملة: <code>` / `The pause request was not applied: <code>`, brand link (622-624).
- **Watch:** it takes no reason. The client learns only that the request was not applied.

#### `cmd_campaign_complete(p_campaign uuid)` returns `void` — M15:647-656 — active or paused → completed

- **Errors, in order:** MANAGER errors → `INVALID_STATE` unless `active` or `paused`.
- **Does** (`internal.campaign_complete`, M15:628-645): sets `completed_at` and `completion_reason = 'manual'`, closes submissions, clears a pending pause request, moves to `completed`, notifies the client, kind `campaign.completed`, `اكتملت الحملة: <code>` / `Campaign completed: <code>`, brand link (643-644). Participants are not notified.

#### `cmd_campaign_cancel(p_campaign uuid, p_reason text)` returns `void` — M15:770-803

- **In:** `p_reason` required, 3 to 1000 characters.
- **Who:** in `draft`, `in_review`, `approved`: whoever passes ACTOR — a campaign manager, the owner, the client's owner, a client member with `request_campaign`. In `active`, `paused`: **the agency owner only**.
- **Errors, in order:** ACTOR errors (773) → REASON errors (774; as tested T:485) → in `active` or `paused`, `FORBIDDEN` unless the caller is the agency owner (781-784) → `INVALID_STATE` in `completed`, `cancelled`, `settled` (789-791).
- **Does, before the campaign ran:** `internal.campaign_refund_funding` (M15:728-765) returns to the client's refundable account everything the client paid for this campaign: it reverses the allocation if there was one, marks `pending` funding records `failed` (755), and posts one ledger entry of kind `campaign_settled`, key `campaign_refund:<campaign id>`, memo `cancelled before it ran: refunded in full` (762-763). Audit `campaign.funding_refunded` with `{amount}` when anything was refunded (793-795). As tested: T:482-525, the totals at T:500.
- **Does, while the campaign runs:** closes submissions and clears a pending pause request (785-788). Nothing is refunded at this point; what is left waits for `cmd_campaign_settle`.
- **Then:** → cancelled with the reason (792). Notification: when the caller is on the agency side, the client gets `campaign.cancelled`, `أُلغيت الحملة: <code>` / `Campaign cancelled: <code>`, brand link (797-798); when the caller is on the client side, campaign managers and the owner get `campaign.cancelled`, `ألغى العميل الحملة: <code>` / `The client cancelled campaign: <code>`, admin link (800-801). Participants are not notified.

#### `cmd_campaign_settle(p_campaign uuid)` returns `jsonb` — M15:810-872

- **Returns:** `{"returned_to_client": <halalas; 0 when nothing was left>, "txn_id": <uuid; null when nothing was left>}` (871).
- **Who:** finance, owner.
- **Errors, in order:** `UNAUTHENTICATED` (818-820) → `NOT_FOUND` when the caller is not agency staff (821-823) → `FORBIDDEN` when staff without `finance` (824-826) → `NOT_FOUND` when there is no such campaign (827-830) → `INVALID_STATE` unless the campaign is `completed`, or is `cancelled`, not settled yet and still holds its funding entry (831-834) → `SETTLE_BLOCKED` with the detail a comma-separated list, in this order, of:
  - `clips_in_review` — a clip in `submitted`, `in_review` or `needs_changes` (836-838);
  - `open_appeals` — an open appeal on one of its clips (839-842);
  - `reserved_balance` — the campaign's reserved account is above zero (843-845);
  - `earning_window` — an approved clip whose `submitted_at + earning_window_days` is still in the future (846-850).
- **Does:** moves what is left in the budget account to the client's refundable account: ledger kind `campaign_settled`, key `campaign_settled:<campaign id>`, memo `unspent rewards budget` (855-861). `completed` → `settled` (862-863); a cancelled campaign stays `cancelled` and gets the audit row `campaign.settled` instead (864-866). Sets `campaign_stats.remaining = 0` (867) and `settled_at = now()` (868), which locks the row for good (§3.3). Notifies the client, kind `campaign.settled`, `سُوّيت الحملة مالياً: <code>` / `Campaign settled: <code>`, brand link (869-870).
- **As tested:** T:527-549, T:563-576, T:589-594.
- **Watch:** a campaign cancelled before it ran answers `INVALID_STATE`: the cancellation already reversed its funding entry (M15:762-763, 831-832), and nothing is left to settle.

#### `cmd_run_due_campaigns()` returns `int` — M15:708-711 — service_role only

- **Returns:** how many campaigns this run completed. It raises nothing of its own. See §3.4.

### 1.6 Clippers and campaigns

#### `cmd_campaign_join(p_campaign uuid, p_terms_version int)` returns `void` — M15:901-955

- **In:** both required. `p_terms_version` is the version of the instructions the clipper read and accepted.
- **Who:** a clipper whose profile is `approved`.
- **Errors, in order:** `UNAUTHENTICATED` (910-912) → `NOT_FOUND` when the caller has no clipper profile (913-916) → `CLIPPER_NOT_APPROVED` (917-919) → `FORBIDDEN` when the clipper was removed from this campaign (923-925) → `NOT_FOUND` when the campaign does not exist, or the caller is not a current participant and the campaign is not `active`, or is a current participant and the campaign is neither `active` nor `paused` (927-930) → `CAMPAIGN_CLOSED` when `ends_at <= now()`, or submissions are closed and the caller is not a current participant (931-933) → `TERMS_OUTDATED` when the version is not the current one, null included (934-936).
- **Does:** the first time, inserts the participant row; otherwise sets `status = 'joined'` and the accepted version, keeping `joined_at` for someone already joined (938-946). The same command therefore also brings back someone who left, and records a participant's acceptance of a newer version. Updates `campaign_stats.clippers_count` (947-951). Audit `campaign.terms_accepted` with `{campaign_id, version, first_time}` (952-954). No notification.
- **As tested:** T:713-742 (`TERMS_OUTDATED` T:717-718, T:727; `NOT_FOUND` T:719, T:740); `CAMPAIGN_CLOSED` T:473; `CLIPPER_NOT_APPROVED` T:672, T:774, T:776.
- **Watch:** it does not look at `clipper_cap` or at any limit on how many clippers may join.

#### `cmd_campaign_leave(p_campaign uuid)` returns `void` — M15:957-975

- **Errors, in order:** `UNAUTHENTICATED` (962-964) → `NOT_FOUND` unless the caller has a `joined` row in that campaign (965-969).
- **Does:** `joined` → `left`; updates `clippers_count`; audit `campaign.left`. No check of the campaign's state or of the clipper's status; no notification.

#### `cmd_campaign_remove_participant(p_campaign uuid, p_clipper uuid, p_reason text)` returns `void` — M15:978-997

- **Errors, in order:** MANAGER errors (981) → REASON errors (982) → `NOT_FOUND` when the clipper has no row in this campaign or is already removed (984-988).
- **Does:** `joined` or `left` → `removed`; the clipper can never join this campaign again (M15:923-925). Updates `clippers_count`; audit `campaign.participant_removed` with the reason (993-994). Notifies the clipper, kind `campaign.removed`, `أُخرجت من الحملة: <code>` / `You were removed from campaign: <code>`, **link null** (995-996). The reason is not in the notification.
- **Watch:** no check of the campaign's state.

#### `campaign_participants_list(p_campaign uuid)` returns table — M15:1019-1028

- **Returns columns:** `clipper_id uuid`, `display_name text`, `status public.participant_status`, `accepted_terms_version int`, `joined_at timestamptz`, `clipper_status public.clipper_status`. Ordered by `joined_at`, `clipper_id`.
- **Who:** **any agency staff** (1026). Everyone else, the client included, gets no rows and no error (as tested for `ownerA`, T:817).

#### `campaign_timeline(p_campaign uuid)` returns table — M15:1002-1016

- **Returns columns:** `at timestamptz`, `from_status public.campaign_status` (null on the first row), `to_status public.campaign_status`, `reason text` (nullable), `actor_name text` (null for the system), `actor_side text` (`'system'`, `'agency'` or `'brand'`). Ordered by `at`, `id`.
- **Who:** any agency staff, and any member of the campaign's brand (1014). Others get no rows and no error.

### 1.7 Clients

#### `cmd_client_create(p_name_ar text, p_name_en text, p_commercial_reg text, p_vat_number text, p_billing_email text)` returns `uuid` — M16:23-45

- **In:** `p_name_ar` required, 1 to 160; `p_name_en` null accepted, at most 160; `p_commercial_reg` null accepted, at most 40; `p_vat_number` null accepted, at most 40; `p_billing_email` null accepted, lower-cased, must look like an address, at most 254 (M16:10-19). As tested with nulls: T:1096.
- **Who:** campaign manager, owner.
- **Errors, in order:** `UNAUTHENTICATED` (30-32) → `NOT_FOUND` when not agency staff (33-35; as tested for `ownerA`, T:1098) → `FORBIDDEN` (36-38; as tested for `reviewer`, T:1097) → `VALIDATION_FAILED` (40-41).
- **Does:** inserts an organisation of type `brand` (39-42); audit `client.created` (43). It creates **no membership and no invitation**; the client's people are invited afterwards with `cmd_invite_member` (M16:21-22). The function itself checks for no duplicate.

#### `cmd_client_update(p_org_id uuid, p_name_ar text, p_name_en text, p_commercial_reg text, p_vat_number text, p_billing_email text)` returns `void` — M16:48-78

- **In:** the organisation id, then the same five fields with the same rules. The call replaces all five; a null clears the field (67-73).
- **Who:** campaign manager, owner; the client's own `brand_owner`.
- **Errors, in order:** `UNAUTHENTICATED` (55-57) → `NOT_FOUND` unless the organisation is a brand and the caller is agency staff or one of its members (58-63) → `FORBIDDEN` (64-66) → `VALIDATION_FAILED` (68-72).
- **As tested:** `ownerA` and `manager` succeed; `memberA` `FORBIDDEN`; `ownerB` `NOT_FOUND`; a bad address `VALIDATION_FAILED`; the agency's own organisation `NOT_FOUND` (T:1111-1116).
- **Does:** audit `client.updated` with the values before (74-77). No notification.
- **Watch:** the owner of a suspended client gets `NOT_FOUND`, because `brand_orgs()` lists active organisations only (M10:127-133; *inferred*).

#### `cmd_client_set_status(p_org_id uuid, p_status public.org_status, p_reason text)` returns `void` — M16:81-109

- **In:** `p_status` is `active` or `suspended` (M01:16). `p_reason` is required, 3 to 1000 characters, when suspending; null is accepted when activating (as tested T:1130).
- **Who:** campaign manager, owner.
- **Errors, in order:** `VALIDATION_FAILED` when the reason is above 1000 characters (85) → `UNAUTHENTICATED` (87-89) → `NOT_FOUND` when not agency staff (90-92; as tested for `ownerA`, T:1124) → `FORBIDDEN` (93-95; as tested for `finance`, T:1123) → `NOT_FOUND` when the id is not a brand organisation (96-99) → `VALIDATION_FAILED` when the status is null (100-102) → `REASON_REQUIRED` (103-105; as tested T:1125).
- **Does:** sets the status (106); audit `client.<status>` with the status before and the reason (107-108). No notification. A suspended client drops out of `brand_orgs()`, so its members read nothing and can do nothing (as tested T:1127-1129). Nothing is deleted. The function does not refuse setting the status the organisation already has.

### 1.8 Clipper applications and clipper status

#### `cmd_clipper_decide_application(p_application uuid, p_decision text, p_note text default null)` returns `void` — M16:135-170

- **In:** `p_decision` is the text `approved` or `rejected`. `p_note` is required, 3 to 1000 characters, when rejecting; optional when approving.
- **Who:** community, campaign manager, owner (142).
- **Errors, in order:** `VALIDATION_FAILED` when the note is above 1000 characters (140) → ROLE errors (142; as tested `reviewer` and `finance` `FORBIDDEN`, T:678-679) → `NOT_FOUND` (143-146) → `VALIDATION_FAILED` when the decision is neither word (147-149; as tested T:682) → `ALREADY_DECIDED` (150-152; as tested T:691) → `REASON_REQUIRED` (153-155; as tested T:683).
- **Does:** sets the application's `status`, `decided_by`, `decided_at`, `decision_note` (156-158). On approval, the clipper profile goes `applied` → `approved` with `approved_by` and `approved_at`, and only from `applied` (159-163). Audit `clipper.application_approved` or `clipper.application_rejected` (164-165). Notifies the applicant: kind `clipper.application_approved`, `قُبل طلب انضمامك` / `Your application was approved`, link `/clipper/campaigns`; or kind `clipper.application_rejected`, `لم يُقبل طلب انضمامك` / `Your application was not approved`, link `/clipper/application` (166-169).
- The applicant reads the note on their own application row (M16:114-117) and may apply again after a rejection (as tested T:698-711).

#### `cmd_clipper_suspend(p_clipper uuid, p_reason text)` returns `void` — M16:174-193

- **Who:** campaign manager, owner. **Not community** (180; as tested `FORBIDDEN`, T:767).
- **Errors, in order:** ROLE errors (180) → REASON errors (181) → `NOT_FOUND` (182-185) → `INVALID_STATE` unless the clipper is `approved` (186-188).
- **Does:** `approved` → `suspended`, stores `suspension_reason` on the clipper profile (189); audit `clipper.suspended`; notifies the clipper, kind `clipper.suspended`, `أُوقف حسابك مؤقتاً` / `Your account was suspended`, link `/clipper` (192). The reason is not in the notification; the clipper can read `suspension_reason` on their own profile row (M11:41-44).
- **Effect on campaigns:** a suspended clipper cannot join (`CLIPPER_NOT_APPROVED`) and stops seeing campaign content (as tested T:773-776); the participant rows are untouched.

#### `cmd_clipper_reinstate(p_clipper uuid)` returns `void` — M16:195-212

- **Who:** campaign manager, owner (200; as tested `community` `FORBIDDEN`, T:781).
- **Errors, in order:** ROLE errors → `NOT_FOUND` (201-204) → `INVALID_STATE` unless `suspended` (205-207).
- **Does:** `suspended` → `approved`, clears `suspension_reason` (208); audit `clipper.reinstated`; notifies the clipper, kind `clipper.reinstated`, `أُعيد تفعيل حسابك` / `Your account is active again`, link `/clipper` (211).
- No command sets the status `banned`; the word appears only in the enum (M01:21).

#### `clipper_applications_list(p_status public.application_status default 'pending')` returns table — M16:215-229

- **In:** `pending`, `approved` or `rejected` (M01:22); defaults to `pending`.
- **Returns columns:** `id uuid`, `user_id uuid`, `display_name text`, `full_name text`, `email text`, `country text`, `city text`, `bio text`, `answers jsonb`, `sample_links text[]`, `status public.application_status`, `decision_note text`, `created_at timestamptz`, `decided_at timestamptz`. `country`, `city`, `bio`, `decision_note`, `decided_at` can be null (M02:83-96, M02:101-111). Ordered by `created_at`, **at most 200 rows** (227-228).
- **Who:** community, campaign manager, owner (226). Others get no rows and no error.

### 1.9 Funding (the model and the VAT cases are in §6)

#### `campaign_funding(p_campaign uuid)` returns `jsonb` — M16:267-285

- **Returns:** `null` when the campaign does not exist or the caller may not see it (272-275). Otherwise:

| Key | Type | Meaning | Line |
|---|---|---|---|
| `due` | object or null | `{rewards, fee, vat, total, vat_base, vat_rate}`; null until the terms are set | 277; M16:249-251, 261-262 |
| `funded` | boolean | a standing funding entry exists | 278 |
| `received` | integer, halalas | sum of this campaign's funding records in `pending` or `confirmed` | 279-280 |
| `client_balance` | integer, halalas | the client's funding account, across all its campaigns | 281 |
| `budget_balance` | integer, halalas | this campaign's budget account | 282 |
| `refundable` | integer, halalas | the client's refundable account, across all its campaigns | 283 |
| `simulated` | boolean | the ledger is in simulated mode | 284 |

- **Who:** finance, campaign manager, owner; the client's owner and members with `view_billing` (273). As tested: visible to `owner`, `finance`, `manager`, `ownerA`, `billingA`; null for `reviewer`, `community`, `memberA`, `teamA`, `ownerB`, `clipperX` (T:1086-1087).
- **Errors:** `VAT_BASE_UNSET`, only when the ledger is live and the setting `vat_base` is undecided (M16:256-257; as tested T:1078).

#### `cmd_funding_record(p_campaign uuid, p_amount bigint, p_method public.funding_method, p_provider_ref text, p_idempotency_key text)` returns `uuid` — M16:289-337

- **In:** `p_campaign` required; `p_amount` required, halalas, 1 to 100,000,000,000; `p_method` required, `simulated`, `bank_transfer` or `provider` (M01:61); `p_provider_ref` null accepted, at most 120 characters; `p_idempotency_key` required, 8 to 120 characters.
- **Returns:** the id of the funding record. The same key sent again returns the same id and records nothing.
- **Who:** finance, owner (299).
- **Errors, in order:** ROLE errors (299) → `VALIDATION_FAILED` when the key is null or not 8 to 120 characters (300-302) → `IDEMPOTENCY_KEY_REUSED`, no detail, when the key was used for another campaign or another amount (303-307; as tested T:1021) → `NOT_FOUND` (310-313) → `INVALID_STATE` unless the campaign is `approved` (314-316) → `ALREADY_FUNDED` (317-319; as tested T:1067) → `VALIDATION_FAILED` when the method is null (320-322) → `SIMULATION_ONLY` when the ledger is simulated and the method is not `simulated` (323-325; as tested T:1011-1012) → `VALIDATION_FAILED` for the amount (326) or a reference above 120 characters (329).
- **Does:** inserts a `funding_records` row, `status = 'pending'`, `is_simulated` = the ledger's mode, `recorded_by` = caller (328-330). Posts one ledger entry of kind `funding_recorded`, key `funding:<record id>`, from the external account to the client's funding account, memo `received from the client` (331-333). Audit `funding.recorded` with `{campaign_id, amount, method, simulated}` (334-335). No notification.
- **Watch:** several records may be made for one campaign; the amount need not equal what is due. The command does not compare the amount with `due.total`.

#### `cmd_funding_confirm(p_campaign uuid)` returns `jsonb` — M16:342-385

- **Returns:** the first time, `{"funded": true, "txn_id", "rewards", "fee", "vat", "total", "vat_base", "vat_rate"}` (384). On a repeat, `{"funded": true, "repeat": true}` and nothing else (356-358; as tested T:1059).
- **Who:** finance, owner (351).
- **Errors, in order:** ROLE errors → `NOT_FOUND` (352-355) → (already funded: returns the repeat object, before the state check) → `INVALID_STATE` unless `approved` (359-361; as tested after a cancellation, T:510) → `VAT_BASE_UNSET` on a live ledger with the base undecided (362; M16:256-257) → `FUNDING_INSUFFICIENT` when the client's funding account holds less than `due.total` (363-365; as tested T:1054).
- **Does:** posts one balanced ledger entry of kind `campaign_funded`, key `campaign_funded:<campaign id>`: debit the client's funding account by the total; credit the campaign budget by the rewards, the agency's fee account by the fee when above zero, the VAT account by the VAT when above zero; memo `vat base: <base>` (367-377). Marks the campaign's `pending` funding records `confirmed` with `confirmed_by` and `confirmed_at` (378-380). Audit `funding.confirmed` (381). Notifies campaign managers and the owner, kind `campaign.funded`, `اكتمل تمويل الحملة: <code>` / `Campaign funded: <code>`, link `/admin/campaigns/<id>` (382-383). **The client is not notified.** The state stays `approved`; activation is a separate step.

### 1.10 Every notification a Module 4 function writes

| Kind | Written by | Goes to | Link |
|---|---|---|---|
| `campaign.submitted` | submit | campaign managers, owner | `/admin/campaigns/<id>` |
| `campaign.returned` | return | client: owner and `request_campaign` members | `/brand/campaigns/<id>` |
| `campaign.approved` | approve | client | `/brand/campaigns/<id>` |
| `campaign.awaiting_funding` | approve | finance, owner | `/admin/campaigns/<id>` |
| `campaign.funded` | funding confirm | campaign managers, owner | `/admin/campaigns/<id>` |
| `campaign.active` | activate, resume | client | `/brand/campaigns/<id>` |
| `campaign.paused` | pause | client | `/brand/campaigns/<id>` |
| `campaign.pause_requested` | request pause | campaign managers, owner | `/admin/campaigns/<id>` |
| `campaign.pause_request_dismissed` | dismiss pause request | the person who asked | `/brand/campaigns/<id>` |
| `campaign.completed` | complete (manual or automatic) | client | `/brand/campaigns/<id>` |
| `campaign.cancelled` | cancel | client, or campaign managers and owner when the client cancelled | brand or admin link |
| `campaign.settled` | settle | client | `/brand/campaigns/<id>` |
| `campaign.terms_updated` | publish terms while active or paused | every `joined` participant | `/clipper/campaigns/<id>` |
| `campaign.removed` | remove participant | the clipper | **null** |
| `clipper.application_approved` | decide application | the applicant | `/clipper/campaigns` |
| `clipper.application_rejected` | decide application | the applicant | `/clipper/application` |
| `clipper.suspended` | suspend | the clipper | `/clipper` |
| `clipper.reinstated` | reinstate | the clipper | `/clipper` |

Lines: M15:221-223, 238-240, 457-463, 492-496, 545-546, 563-564, 580-581, 603-605, 622-624, 643-644, 797-801, 869-870, 995-996; M16:166-169, 192, 211, 382-383. The two group helpers skip the caller (M14:123, 136), and "client" means the owner and the members with `request_campaign` — a member with only `view_billing` or `review_clips` is not notified.

Writes nothing: create draft, update draft, add or remove content, change visibility, set terms, publish terms during review, join, leave, create or update a client, suspend or reactivate a client, record funding, close submissions early.

---

## 2. What a screen can read directly through row-level security

Reads use the signed-in person's client. `anon` has no grant on any table (M08:19-23). An outsider — signed in, no profile — has no `authz.uid()` (M10:77-83) and reads nothing. The API cuts every list at 200 rows (CFG:12).

Words used below:

- **staff** — any agency role, at `aal2`. A staff session below `aal2` has no agency role at all (M10:105-108).
- **brand** — any member of the organisation that owns the row, with any permission or none, while that organisation is `active` (M10:127-133).
- **clipper applied / approved / suspended** — the status on `clipper_profiles`.

### 2.1 The whole picture in one table

"–" means no rows. The policy is cited in the last column; the tested expectation is the matching line of AM:28-166.

| Object | Staff | Brand | Clipper applied | Clipper approved | Clipper suspended | Policy |
|---|---|---|---|---|---|---|
| `campaigns` | all rows, whole row | their organisation's campaigns in every state, whole row | – | – | – | M11:68-71 |
| `campaign_terms_versions` | all | their campaigns' versions, with the `terms` snapshot | – | – | – | M11:73-76 |
| `campaign_assets` | all | all items of their campaigns, hidden ones included | – | items marked visible, of campaigns they are `joined` in, while `active` or `paused` | – | M14:186-191 |
| `files` | all | files of their organisation; their own uploads | – | files behind the items in the previous cell | – | M14:178-184 |
| `campaign_participants` | all | rows of their campaigns (clipper ids only) | own rows | own rows | own rows | M11:85-90 |
| `campaign_state_events` | all | their campaigns | – | – | – | M11:92-95 |
| `campaign_stats` | all | their campaigns | – | – | – | M11:207-210 |
| `funding_records` | **owner, manager, finance only** | **owner and members with `view_billing` only** | – | – | – | M11:164-168 |
| `clipper_campaigns` (view) | – | – | – | every `active` campaign, plus campaigns they have a participant row in while `active`, `paused`, `completed`, `settled` | only campaigns they have a participant row in, in those four states | M15:893-897 |
| `clipper_campaign_terms` (view) | – | – | – | versions of the campaigns in the previous row | same | M11:119-123 |
| `organizations` | all | their own organisation | – | – | – | M11:20-23 |
| `memberships` | all | all memberships of their organisation | – | – | – | M11:25-30 |
| `invitations` (without `token_hash`) | owner: all; manager: clients' only | owner and members with `manage_team` | – | – | – | M11:33-39 |
| `profiles` | all | own row only | own row | own row | own row | M11:15-18 |
| `clipper_profiles` | all | – | own row | own row | own row | M11:41-44 |
| `clipper_applications` | **owner, manager, community only** | – | own rows | own rows | own rows | M16:113-117 |
| `inquiries` | **owner, manager, community only** | – | – | – | – | M13:39-42 |
| `settings` | all staff, every key | – | – | – | – | M11:219-220 |
| `notifications` | own rows | own rows | own rows | own rows | own rows | M11:222-225 |

Reading the brand column by permission: `request_campaign`, `review_clips` and `manage_team` change **nothing** about what a member reads from the campaign tables. Only two things differ between members: `funding_records` and `campaign_funding()` need `view_billing` or ownership (M11:164-168; M16:273), and `invitations` need `manage_team` or ownership (M11:38). As tested: AM:68-93, AM:134-138, AM:155.

Other cases:

- A member of a **suspended** client reads nothing from any row in the brand column (as tested T:1127-1129).
- An **outsider** and **anon** read nothing.
- A brand member cannot read other people's `profiles` or any `clipper_profiles` (M11:15-18, 41-44). Names of teammates come from `team_members()` (M12:488-511). Names of clippers do not come from anywhere on the brand side (§9.2).

### 2.2 `campaigns` — M03:27-90 and M14:43-46

| Column | Type | Null |
|---|---|---|
| `id` | uuid | no |
| `org_id` | uuid | no |
| `code` | text, unique, generated `CM-` + sequence padded to 4 digits (M03:30-31) | no |
| `title_ar` | text, 1 to 160 | no |
| `title_en`, `objective`, `audience_note`, `category` | text | yes |
| `status` | `campaign_status`: `draft`, `in_review`, `approved`, `active`, `paused`, `completed`, `cancelled`, `settled` (M01:27-29); default `draft` | no |
| `status_reason` | text; overwritten on every transition (M15:66) | yes |
| `platforms` | `platform_t[]`, at least one | no |
| `pricing_model` | `pricing_t`: `cpm`, `fixed`, `hybrid` (M01:30) | yes |
| `rate_per_1000`, `fixed_reward` | bigint, above 0 | yes |
| `min_views` | bigint, 0 or more, default 0 | no |
| `clip_cap`, `clipper_cap` | bigint, above 0 | yes |
| `requested_budget`, `rewards_budget` | bigint, above 0 | yes |
| `fee_amount` | bigint, 0 or more | yes |
| `fee_model` | jsonb | yes |
| `review_reserve_pct`, `close_submissions_pct` | numeric(5,2), 0 to 100 | yes |
| `earning_window_days` | int, above 0 | yes |
| `hold_days` | int, 0 or more | yes |
| `client_can_review` | boolean, default false | no |
| `audience_rule` | jsonb; no command writes it | yes |
| `starts_at`, `ends_at`, `submissions_closed_at`, `completed_at`, `settled_at` | timestamptz | yes |
| `completion_reason` | text: `ended`, `budget_exhausted`, `manual` | yes |
| `managed_by`, `created_by` | uuid → `profiles` | yes |
| `current_terms_version` | int | yes |
| `is_demo` | boolean | no |
| `created_at`, `updated_at` | timestamptz | no |
| `pause_requested_at` | timestamptz (M14:43-46) | yes |
| `pause_requested_by` | uuid → `profiles` | yes |
| `pause_request_note` | text | yes |

All amounts are halalas. Two table checks matter to screens: `ends_at > starts_at` (M03:73), and `campaigns_terms_complete` (M03:75-89): outside `draft`, `in_review` and `cancelled`, the row must hold the pricing model, the rewards budget, the fee amount, both dates, a current terms version, and the price or prices its pricing model needs.

**What the brand sees is the whole row.** That includes `rewards_budget`, `fee_amount`, `fee_model`, `review_reserve_pct`, `managed_by` and `status_reason`, for every member of the client, with or without `view_billing` (M11:68-71). The schema has no column-level restriction on this table.

### 2.3 What must never reach a clipper, and how the schema keeps it away

The columns a clipper must never be offered are listed once, in AM:206: `fee_amount`, `fee_model`, `rewards_budget`, `requested_budget`, `review_reserve_pct`, `status_reason`, `managed_by`, `created_by`, `org_id`.

How they are kept away:

1. `campaigns_read` has no branch for clippers, so a clipper reads **no row** of `campaigns` (M11:8-9, M11:68-71; AM:68-69; as tested T:755).
2. A clipper reads campaigns only through the view `clipper_campaigns`, which names its columns one by one and names none of those nine (M15:877-888). The view is `security_barrier` (M15:877) and runs with its owner's rights — no migration sets `security_invoker` — which is how it reads `campaigns` and the ledger on the clipper's behalf (*inferred* from the definition; the behaviour is as tested, T:748-750).
3. The budget reaches a clipper only as a whole percentage, `budget_remaining_pct`, 0 to 100, computed from the ledger balance of the campaign's budget account; it is null before the campaign has such an account (M15:884-886; as tested 75 at T:748-750 and 10 at T:476).
4. The instructions reach a clipper through `clipper_campaign_terms`, which leaves out the `terms` column (M11:119-123). That column holds the commercial snapshot, with `rewards_budget` and `fee_amount` in it (M15:374-383). As tested: T:752-754.
5. `campaign_terms_versions`, `campaign_stats` (it has `spent`, `reserved`, `remaining`), `funding_records` and `campaign_state_events` have no branch for clippers (M11:73-76, 92-95, 164-168, 207-210).
6. `campaign_content()`, `campaign_timeline()`, `campaign_participants_list()` and `campaign_funding()` answer a clipper with nothing (M14:413; M15:1014, 1026; M16:273).

**For the application:** a clipper screen must select from `clipper_campaigns` and `clipper_campaign_terms` only, never from `campaigns` (DG:105-106). A query against `campaigns` on a clipper screen returns an empty list, not an error.

### 2.4 `clipper_campaigns` (view) — M15:877-897

| Column | Type | Null |
|---|---|---|
| `id` | uuid | no |
| `code`, `title_ar` | text | no |
| `title_en`, `objective`, `audience_note`, `category` | text | yes |
| `status` | `campaign_status` | no |
| `platforms` | `platform_t[]` | no |
| `pricing_model` | `pricing_t` | yes in the type; always set on a campaign a clipper can see, like `starts_at`, `ends_at` and `current_terms_version` (M03:75-89) |
| `rate_per_1000`, `fixed_reward`, `clip_cap`, `clipper_cap` | bigint | yes |
| `min_views` | bigint | no |
| `earning_window_days`, `hold_days` | int | yes |
| `audience_rule` | jsonb | yes |
| `starts_at`, `ends_at`, `submissions_closed_at` | timestamptz | yes |
| `current_terms_version` | int | yes |
| `is_demo` | boolean | no |
| `brand_name_ar` | text | no |
| `brand_name_en` | text | yes |
| `joined` | boolean; true only when the caller's participant row is `joined` | no |
| `budget_remaining_pct` | int, 0 to 100 | yes |
| `accepted_terms_version` | int; null when the caller has no participant row | yes |
| `participation` | `participant_status`: `joined`, `left`, `removed`; null when no row | yes |

Generated type: TY:1241.

Rows (M15:893-897): the caller must have a clipper profile, and either the campaign is `active` and the caller is `approved`, or the caller has a participant row (in any status) and the campaign is `active`, `paused`, `completed` or `settled`.

- A campaign in `draft`, `in_review` or `approved` is never listed. Neither is a `cancelled` one, even for its participants.
- A clipper who left, or was removed, keeps the row, with `joined = false` and `participation` `left` or `removed`.
- A suspended clipper keeps the rows of campaigns they have a participant row in, and loses the open list.
- As tested: `clipperX` sees A; `clipperY` sees A and B, B being paused (AM:94-95); a clipper who has not joined gets `joined: false`, `participation: null` (T:748-750).

To decide whether "join" or "accept the new version" is offered, a screen has `status`, `joined`, `participation`, `submissions_closed_at`, `ends_at`, `current_terms_version`, `accepted_terms_version`. The database decides again in `cmd_campaign_join`.

### 2.5 `clipper_campaign_terms` (view) — M11:119-123

Columns: `campaign_id uuid`, `version int`, `body_ar text`, `body_en text` (nullable), `requirements jsonb`, `change_note text` (nullable), `published_at timestamptz`. Rows: every version of every campaign the caller sees in `clipper_campaigns`. Generated type: TY:1215.

### 2.6 `campaign_terms_versions` — M03:101-114

Columns: `id uuid`, `campaign_id uuid`, `version int` (1 or more), `body_ar text`, `body_en text` (nullable), `requirements jsonb` (default `{}`), `terms jsonb` (default `{}`; the commercial snapshot, §4.5), `change_note text` (nullable), `published_by uuid` (nullable), `published_at timestamptz`. Unique on (`campaign_id`, `version`). Rows can never be updated or deleted (M03:115-118). Rows: staff all; brand their campaigns.

### 2.7 `campaign_assets` — M03:120-128, M14:24-29

Columns: `id uuid`, `campaign_id uuid`, `file_id uuid` (null for a link), `url text` (null for a file), `kind asset_kind`, `title text` (nullable), `visible_to_clippers boolean` (default false), `added_by uuid` (nullable), `created_at timestamptz`. Exactly one of `file_id` and `url` is set, and a file belongs to one item only (M14:24-29).

Rows: staff all; brand all items of their campaigns; a clipper only items with `visible_to_clippers = true`, in a campaign where the clipper is `joined`, is `approved`, and the campaign is `active` or `paused` (M14:186-191, M14:141-150). So content disappears for the clippers when the campaign completes, and for one clipper when they leave, are removed or are suspended (suspension as tested, T:773; the other cases *inferred* from the policy). As tested: AM:71-81.

### 2.8 `files` — M03:3-18

Columns: `id uuid`, `bucket text`, `path text`, `owner_user_id uuid` (nullable), `org_id uuid` (nullable), `campaign_id uuid` (nullable), `mime text`, `size_bytes bigint`, `sha256 text` (nullable), `purpose text`, `scan_status` (default `pending`), `delete_after timestamptz` (nullable), `created_at timestamptz`. Unique on (`bucket`, `path`).

Rows (M14:178-184): the uploader; staff; brand for files of their organisation; a clipper for a file behind a content item they may see (M14:152-157). As tested: AM:63-67 and T:948-996.

### 2.9 `campaign_participants` — M03:131-139

Columns: `id uuid`, `campaign_id uuid`, `clipper_id uuid`, `status participant_status` (default `joined`), `accepted_terms_version int`, `joined_at timestamptz`. Unique on (`campaign_id`, `clipper_id`).

Rows: staff all; brand the rows of their campaigns; a clipper their own rows in any status (M11:85-90). As tested: AM:82-92.

### 2.10 `campaign_state_events` — M03:143-151

Columns: `id`, `campaign_id uuid`, `from_status campaign_status` (null on the first row), `to_status campaign_status`, `actor_id uuid` (null for the system), `reason text` (nullable), `at timestamptz`. Never updated or deleted (M03:153-156). Rows: staff all; brand their campaigns. `campaign_timeline()` returns the same rows with the actor's name and side, which the brand cannot work out from `actor_id` alone.

### 2.11 `campaign_stats` — a table — M06:117-127

Columns: `campaign_id uuid` (key), `approved_views bigint`, `clips_submitted int`, `clips_approved int`, `clippers_count int`, `spent bigint`, `reserved bigint`, `remaining bigint`, all not null with default 0; `updated_at timestamptz`.

Rows: staff all; brand their campaigns (M11:207-210).

What Module 4 keeps up to date: the row is created at activation with `remaining = rewards_budget` (M15:542-543) or at the first join (M15:947-951); `clippers_count` follows join, leave and removal; `remaining` is set to 0 at settlement (M15:867). Module 4 writes nothing else to it: `approved_views`, `clips_submitted`, `clips_approved`, `spent`, `reserved` stay 0. **Before activation there is no row.**

### 2.12 `funding_records` — M06:18-32, M16:232

Columns: `id uuid`, `campaign_id uuid`, `amount bigint` (above 0), `method funding_method` (default `simulated`), `provider_ref text` (nullable), `status funding_status`: `pending`, `confirmed`, `failed` (M01:62; default `pending`), `recorded_by uuid` (nullable), `confirmed_by uuid` (nullable), `confirmed_at timestamptz` (nullable), `is_simulated boolean` (default true), `is_demo boolean`, `created_at timestamptz`, `idempotency_key text` (unique, nullable). Table check: a `simulated` method must have `is_simulated = true` (M06:31).

Rows: owner, manager, finance: all. Brand owner and members with `view_billing`: their campaigns' rows (M11:164-168; AM:134-138). The brand therefore reads `provider_ref`, `idempotency_key`, `recorded_by` too.

### 2.13 `organizations`, `memberships`, `profiles`

- `organizations` (M02:17-29): `id uuid`, `type org_type` (`agency`, `brand`), `name_ar text` (1 to 160), `name_en text` (nullable), `commercial_reg text` (nullable), `vat_number text` (nullable), `billing_email citext` (nullable), `status org_status` (`active`, `suspended`; default `active`), `is_demo boolean`, `created_at`, `updated_at`. Rows: staff all, the agency's own row included; brand their own organisation while active (M11:20-23). The clients list for staff is `type = 'brand'`.
- `memberships` (M02:36-45): `id uuid`, `user_id uuid`, `org_id uuid`, `roles member_role[]`, `permissions jsonb` (default `{}`), `created_at`, `updated_at`. Rows: own rows; staff all; brand all rows of their organisation (M11:25-30).
- `profiles` (M02:3-13): `id uuid`, `full_name text` (1 to 120), `phone text` (nullable), `locale text` (default `ar`), `avatar_file_id uuid` (nullable), `status user_status` (`active`, `suspended`, `deactivated`), `is_demo boolean`, `created_at`, `updated_at`. Rows: own row; staff all (M11:15-18).

### 2.14 `clipper_profiles`, `clipper_applications`

- `clipper_profiles` (M02:83-96): `user_id uuid` (key), `display_name text` (1 to 80), `country text`, `city text`, `bio text` (at most 600), `status clipper_status` (`applied`, `approved`, `suspended`, `banned`; default `applied`), `tier text`, `approved_by uuid`, `approved_at timestamptz`, `suspension_reason text`, `created_at`, `updated_at`; everything after `display_name` except `status` and the two dates is nullable. Rows: own row; **any staff** (M11:41-44).
- `clipper_applications` (M02:101-111): `id uuid`, `user_id uuid`, `answers jsonb`, `sample_links text[]`, `status application_status` (default `pending`), `decided_by uuid` (nullable), `decided_at timestamptz` (nullable), `decision_note text` (nullable), `created_at`. Rows: own rows; owner, manager, community (M16:113-117; AM:51). Reviewer and finance read clipper profiles but not applications.

### 2.15 `inquiries`, `settings`, `notifications`

- `inquiries` (M13:16-32): `id uuid`, `kind inquiry_kind`, `full_name text`, `email citext`, `phone text` (nullable), `org_name text` (nullable), `details jsonb`, `locale text`, `status inquiry_status` (`new`, `in_progress`, `closed`), `handled_by uuid` (nullable), `handled_at timestamptz` (nullable), `note text` (at most 2000, nullable), `created_at`, `updated_at`. Rows: owner, manager, community (M13:39-42).
- `settings` (M05:18-23): `key text`, `value jsonb`, `updated_by uuid` (nullable), `updated_at`. Rows: any staff reads every key (M11:219-220). Nobody else reads it — the client and the clipper cannot read `upload_limits_mb`, `vat_rate` or `ledger_mode` from the table; they get such values only inside a function's answer (`max_bytes` from prepare, `due.vat_rate` and `simulated` from `campaign_funding`).
- `notifications` (M07:3-14): `id`, `user_id uuid`, `kind text`, `title_ar text`, `title_en text` (nullable), `body_ar text` (nullable), `body_en text` (nullable), `link text` (nullable), `read_at timestamptz` (nullable), `created_at`. Rows: own rows only (M11:222-225). No command writes `read_at` (§9.3).

---

## 3. The campaign state machine as the database enforces it

The machine is enforced twice: by the trigger `campaigns_guard` on every update of `campaigns` (M15:17-55), and by one command per arrow. As tested: all 56 pairs of states, T:599-633.

### 3.1 The arrows

| From → to | Command | Who may fire it | What it needs |
|---|---|---|---|
| (new) → `draft` | `cmd_campaign_create_draft` | campaign manager, owner; the client's owner; a client member with `request_campaign` | Arabic title, at least one platform |
| `draft` → `in_review` | `cmd_campaign_submit` | the same people | objective, requested budget, one content item of kind `raw` |
| `in_review` → `draft` | `cmd_campaign_return` | campaign manager, owner | a note of 3 to 1000 characters |
| `in_review` → `approved` | `cmd_campaign_approve` | campaign manager, owner | terms set (§4.1), one version of the instructions published, `ends_at` in the future |
| `approved` → `active` | `cmd_campaign_activate` | campaign manager, owner | funding confirmed and the budget account holding at least `rewards_budget`; `starts_at` reached; `ends_at` not passed |
| `active` → `paused` | `cmd_campaign_pause` | campaign manager, owner | a reason |
| `paused` → `active` | `cmd_campaign_resume` | campaign manager, owner | `ends_at` not passed |
| `active`, `paused` → `completed` | `cmd_campaign_complete` | campaign manager, owner | nothing; reason recorded as `manual` |
| `active`, `paused` → `completed` | the periodic task | the system | `ends_at` reached (`ended`), or budget and reserve both at zero (`budget_exhausted`) |
| `completed` → `settled` | `cmd_campaign_settle` | finance, owner | no blocker (§1.5) |
| `draft`, `in_review`, `approved` → `cancelled` | `cmd_campaign_cancel` | campaign manager, owner; the client's owner; a client member with `request_campaign` | a reason |
| `active`, `paused` → `cancelled` | `cmd_campaign_cancel` | **the agency owner only** | a reason |
| `cancelled` after running → stays `cancelled`, `settled_at` set | `cmd_campaign_settle` | finance, owner | no blocker |

The trigger's own list (M15:24-30): draft → in_review, cancelled; in_review → draft, approved, cancelled; approved → active, cancelled; active → paused, completed, cancelled; paused → active, completed, cancelled; completed → settled. Nothing leaves `cancelled` or `settled`. Any other change of status raises `INVALID_TRANSITION` with the detail `<old> -> <new>` (M15:31).

Two things that look like arrows and are not: a client's pause request is three columns on the row, not a state (M14:42-46; M15:585-606), and "submissions closed" is the column `submissions_closed_at` on a campaign that stays `active` (M15:658-679).

### 3.2 Which command works in which state

| Command | draft | in_review | approved | active | paused | completed | cancelled | settled |
|---|---|---|---|---|---|---|---|---|
| update draft, submit | yes | – | – | – | – | – | – | – |
| return, set terms, approve | – | yes | – | – | – | – | – | – |
| publish terms | – | yes, no price changes | yes, note required | yes, note required | yes, note required | – | – | – |
| record funding, confirm funding | – | – | yes | – | – | – | – | – |
| activate | – | – | yes | – | – | – | – | – |
| pause, request pause | – | – | – | yes | – | – | – | – |
| resume | – | – | – | – | yes | – | – | – |
| complete | – | – | – | yes | yes | – | – | – |
| cancel | yes | yes | yes | owner only | owner only | – | – | – |
| settle | – | – | – | – | – | yes | only if it ran and is not settled | – |
| prepare upload, add file, add link | yes | yes | yes | yes | yes | – | – | – |
| remove content — agency | yes | yes | yes | yes | yes | – | – | – |
| remove content — client | yes | – | – | – | – | – | – | – |
| set content visibility | yes | yes | yes | yes | yes | yes | yes | yes |
| join — newcomer | – | – | – | yes, while submissions are open | – | – | – | – |
| join — current participant accepting a new version | – | – | – | yes | yes | – | – | – |
| leave, remove participant | no row can exist | no row can exist | no row can exist | yes | yes | yes | yes | yes |

Outside its states a command answers `INVALID_STATE`, with two exceptions. Join answers `NOT_FOUND` (M15:927-930). Leave and remove participant check no state at all: they work wherever a participation row exists, and answer `NOT_FOUND` when there is none to change (M15:965-969, 984-988); a row can be created only while the campaign is `active` (M15:927). Sources: the entries of §1.

### 3.3 What `campaigns_guard` freezes, and when

- **A settled campaign is locked.** When the row's `settled_at` is set, every update raises `CAMPAIGN_LOCKED` with the detail `a settled campaign cannot be changed` (M15:21-23). This covers `settled` campaigns and campaigns cancelled while running and then settled. As tested: T:589-594.
- **From approval onwards** — precisely, whenever the status before the update is not `draft` or `in_review` (M15:35):
  - a change of `rewards_budget`, `fee_amount`, `fee_model`, `pricing_model` or `org_id` raises `TERMS_FROZEN` with the detail `budget, fee and pricing model are fixed at approval` (M15:36-42);
  - a change of `rate_per_1000`, `fixed_reward`, `min_views`, `clip_cap` or `clipper_cap` **without a change of `current_terms_version` in the same update** raises `TERMS_FROZEN` with the detail `prices and limits change only with a new version of the instructions` (M15:43-50). As tested: T:297-301.
- **Not frozen by the trigger:** `starts_at`, `ends_at`, `review_reserve_pct`, `close_submissions_pct`, `earning_window_days`, `hold_days`, `client_can_review`, the titles and texts, `managed_by`, `audience_rule`. The trigger would allow changing them; no command does (§9.5).
- The rows of `campaign_terms_versions` and `campaign_state_events` can never be changed or deleted; an attempt raises `IMMUTABLE_RECORD` (M01:84-91; M03:115-118, 153-156).
- The table check `campaigns_terms_complete` (M03:75-89) is a third guard: outside `draft`, `in_review`, `cancelled`, the commercial columns and the terms version cannot be null.

### 3.4 Automatic steps

`internal.campaigns_run_due()` (M15:683-705) looks at every `active` and `paused` campaign, in this order for each:

1. `ends_at <= now()` → completes it with the reason `ended` (692-694).
2. Otherwise, funded and the budget account and the reserved account both at zero → completes it with the reason `budget_exhausted` (695-699).
3. Otherwise, closes submissions if due (701): when `(rewards_budget − budget balance) × 100 >= close_submissions_pct × rewards_budget`, it sets `submissions_closed_at`; the campaign stays active; audit `campaign.submissions_closed`; **no notification** (M15:660-679; BR:52; as tested T:459-478).

An automatic completion has no actor: the timeline shows `actor_side = 'system'` (M15:1007), and the client gets `campaign.completed`.

How it runs: a `pg_cron` job named `clipmode-campaigns-due`, every five minutes, where `pg_cron` can be used (M15:714-720); elsewhere the application must call `cmd_run_due_campaigns()` with the secret key (M15:707-711, 721-722). Running it twice changes nothing the second time (M15:681-682; as tested T:420-457). The job has not been seen running (PR:105).

What is **not** automatic:

- Activation. A funded, approved campaign whose `starts_at` arrives stays `approved` until a manager activates it (M15:524-547; the task looks only at `active` and `paused`, M15:690).
- An `approved` campaign whose `ends_at` passes is not touched. It can no longer be activated (`CAMPAIGN_ENDED`) and its dates cannot be changed, so the only way out is to cancel it.
- Settlement, and anything on a draft or a campaign in review.

---

## 4. Terms, fee, instructions

### 4.1 The JSON `cmd_campaign_set_terms` accepts — M15:280-371

One object. Amounts are whole halalas. The command works only while the campaign is `in_review`, and every call replaces all of these columns.

| Key | JSON type | Required | Rule | Line |
|---|---|---|---|---|
| `pricing_model` | string | yes | `cpm`, `fixed` or `hybrid` | 311-315 |
| `rate_per_1000` | integer | for `cpm` and `hybrid` | 1 to 100,000,000,000. For `fixed` it is not read at all and null is stored | 316 |
| `fixed_reward` | integer | for `fixed` and `hybrid` | 1 to 100,000,000,000. For `cpm` it is not read and null is stored | 317 |
| `rewards_budget` | integer | yes | 1 to 100,000,000,000 | 318 |
| `fee_model` | object | yes | §4.2 | 319-320 |
| `min_views` | integer | no → 0 | 0 or more; the function sets no upper limit | 321, 335 |
| `clip_cap` | integer | no → null (no cap) | 1 to 100,000,000,000 | 322 |
| `clipper_cap` | integer | no → null (no cap) | 1 to 100,000,000,000 | 323 |
| `starts_at` | string | yes | must match `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$` — a date, `T`, a time, and a zone. May be in the past | 325-329 |
| `ends_at` | string | yes | same pattern; after `starts_at` and after now | 325-330, 335 |
| `review_reserve_pct` | number | no → 0 | 0 to 100 | 331, 336 |
| `close_submissions_pct` | number | no → the setting `close_submissions_pct` | above 0, at most 100 | 332, 336 |
| `earning_window_days` | integer | no → the setting `earning_window_days` | 1 to 365 | 333, 337 |
| `hold_days` | integer | no → the setting `hold_days` | 0 to 90 | 334, 337 |
| `client_can_review` | boolean | no → false | must be a JSON boolean when present | 338, 360 |

Notes:

- The three settings are seeded as 90, 30 and 3 (M09:16-20); that file's header describes every seeded value as a starting proposal (M09:3-4). The numbers 90, 30 and 3 also appear inside the function, as the fallback used only when a setting is missing (M15:332-334).
- Every failure is `VALIDATION_FAILED` with no detail (313, 327, 339, 343). The screen must validate each field itself to say which one is wrong.
- Values are read as text and then cast (`t ->> key`). So the string `"500"` is accepted where an integer is expected, and `12.5` fails for an integer key (*inferred* from the casts at 316-334 and the handler at 341-343).
- A JSON `null` for an optional key counts as absent — except `client_can_review`, where a JSON `null` fails (*inferred* from 338).
- Keys the function does not know are ignored (*inferred*: there is no list of allowed keys).
- The ISO strings the tests send come from JavaScript's `toISOString()` (T:60, T:76-86).
- `audience_rule` is not a key. No command writes that column.
- Example used by the tests (T:76-86): `{"pricing_model":"cpm","rate_per_1000":500,"min_views":1000,"clip_cap":50000,"rewards_budget":2000000,"fee_model":{"type":"percent","percent":15},"starts_at":"…Z","ends_at":"…Z"}`.

### 4.2 The fee model — M15:246-278

| Shape | Fee |
|---|---|
| `{"type": "percent", "percent": <number, 0 to 100>}` | `round(rewards_budget × percent / 100)` |
| `{"type": "fixed", "amount": <integer, 0 or more>}` | the amount; the function sets no upper limit |
| `{"type": "percent_min", "percent": <number, 0 to 100>, "minimum": <integer, 0 or more>}` | the larger of the percentage and the minimum |

Anything else — not an object, another `type`, a missing or bad number — is `VALIDATION_FAILED` (253-255, 258-260, 264-266, 269-271, 275-277). As tested: fees of 300,000; 250,000; 420,000; 350,000; 600,000 at T:236-240 and refused models at T:241-244.

The object is stored as sent in `campaigns.fee_model`, the computed fee in `campaigns.fee_amount` (M15:354-355), and the command returns `{"fee_amount": …}` (370). A fee of zero is accepted; no fee line is then posted at funding (M16:370-372). The fee is computed on every call during review, and frozen by the trigger from approval (§3.3). BR:181 words it as «الناتج يُثبَّت في `fee_amount` عند الاعتماد».

### 4.3 The inputs of `cmd_campaign_publish_terms` — M15:385-465

| Parameter | Rule | Line |
|---|---|---|
| `p_body_ar text` | required; 10 to 8000 characters after trimming | 402, 412 |
| `p_body_en text` | optional; at most 8000 | 452 |
| `p_requirements jsonb` | null is read as `{}`; must be an object; only the keys `hashtags` and `disclosure` | 403, 413-418 |
| `p_requirements.hashtags` | optional; an array of at most 10 strings, each 1 to 60 characters | 416-418 |
| `p_requirements.disclosure` | optional; a boolean | 415 |
| `p_change_note text` | at most 1000; required (3 or more characters) once the campaign is approved; optional during review | 405, 426-428 |
| `p_changes jsonb` | null is read as `{}`; must be an object; must be empty during review; after approval see §4.4 | 404, 413, 421-435 |

The function does not say whether a hashtag carries the `#` sign; it stores the strings as given. As called by the tests: `{"hashtags":["سديم"],"disclosure":true}` (T:105) and `{"disclosure": true}` (T:319).

### 4.4 How a new version changes prices

During review, prices are set with `cmd_campaign_set_terms`, and a non-empty `p_changes` is refused (M15:421-424). After approval a new version is the **only** way to change a price or a limit (§3.3):

| Key of `p_changes` | Accepted value | Effect |
|---|---|---|
| `rate_per_1000` | integer, 1 to 100,000,000,000. Refused when the pricing model is `fixed`. JSON `null` is refused | new rate (442) |
| `fixed_reward` | integer, same range. Refused when the pricing model is `cpm`. JSON `null` is refused | new fixed reward (443) |
| `min_views` | integer. JSON `null` means 0; a negative number becomes 0 | new minimum (444) |
| `clip_cap` | integer, same range, or JSON `null` to **remove** the cap | new cap per clip (445) |
| `clipper_cap` | integer, same range, or JSON `null` to remove the cap | new cap per clipper (446) |

- Any other key is `VALIDATION_FAILED` (430-434). As tested: `rewards_budget` refused, "the budget is not a price" (T:322); `fixed_reward` refused under `cpm` (T:323); a rate of 0 refused (T:324); removing `clip_cap` with null accepted (T:327-338).
- A key that is absent keeps its current value (442-446).
- The pricing model, the rewards budget, the fee, the dates and the percentages cannot be changed by a version, nor by anything else after approval.
- An empty `p_changes` publishes new text only; the note is still required.
- Every publish adds 1 to `current_terms_version` and inserts an immutable row, also during review (438, 451-453; "as many versions as needed before approval", M15:386).
- When the campaign is `active` or `paused`, every `joined` participant is notified (457-463). Their `accepted_terms_version` stays at the old number until they accept the new version with `cmd_campaign_join` (M15:899-900, 941-945). Nothing in Module 4 blocks a participant who has not accepted yet.
- The migration's own comment states the rule for clips: new prices "apply to clips submitted from then on; a clip keeps the version it was submitted under" (M15:388-389); BR:51 says «ولا يسري على مقطع سُلّم قبله». Applying that to rewards is not Module 4's work; Module 4 only keeps the snapshot per version.

### 4.5 The commercial snapshot kept with each version — M15:373-383

`campaign_terms_versions.terms` is `{pricing_model, rate_per_1000, fixed_reward, min_views, clip_cap, clipper_cap, earning_window_days, hold_days, rewards_budget, fee_amount, starts_at, ends_at}`, read from the campaign row at the moment of publishing, after the changes of that publish were applied (440-453).

*Inferred, not tested:* during review the snapshot can go stale. If the instructions are published first and the terms are set or changed afterwards, the version row keeps the earlier values, because `cmd_campaign_set_terms` does not touch versions (M15:346-369) and `cmd_campaign_approve` does not publish or refresh one (M15:468-497). The version in force at approval then carries a snapshot that differs from the approved terms. See §9.5.

---

## 5. Files: the upload sequence

### 5.1 Fixed facts

- **Bucket:** `campaign-assets`, private (M14:17-20). A file "is reached only through a signed link that expires" (M14:5).
- **Accepted types:** `video/mp4`, `video/quicktime`, `image/jpeg`, `image/png`, `image/webp`, `application/pdf` — the same six on the bucket (M14:19) and in `internal.upload_class` (M14:55-62), which sorts them into `video`, `image`, `document`.
- **Size limit:** the setting `upload_limits_mb`, seeded as `{"video": 1024, "image": 20, "document": 20}` (M14:14-15). `internal.upload_limit_bytes(mime)` is that number × 1024 × 1024, with 20 as the fallback when the class has no entry (M14:64-67). As tested: the limits follow the setting (T:902-903).
- **Path:** `<campaign id>/<random uuid>`, both in lower-case uuid form, with no extension and nothing a person typed (M14:6, M14:225; the pattern at M14:167; as tested T:907). The original file name is stored nowhere; the item's `title` is its only label.
- **At most 50 content items per campaign**, files and links together. The number 50 is written in the functions, not in a setting (M14:220, 281, 314).
- **No virus scan:** `files.scan_status` stays `pending` (M14:11-12; as tested T:936-937; PR:108).
- "Files are downloaded, never displayed from the application's own address" (M14:12).

### 5.2 The sequence

1. **Limit the attempt** (application). The bucket `file_upload` exists in the settings; nothing in the database applies it (§7).
2. **`cmd_campaign_prepare_upload(campaign, mime, size)`**, with the person's session. Checks, in order: ACTOR → the campaign takes content → the type is one of the six → the size is between 1 and the limit → fewer than 50 items (M14:204-222). Answer: `{bucket, path, max_bytes}`. Nothing is stored.
3. **Upload to storage, with the person's own session.** The insert policy `campaign_assets_upload` checks again, independently of step 2: `bucket_id = 'campaign-assets' and authz.can_upload_asset(name)` (M14:195-196). `can_upload_asset` is true only when the name has the two-uuid form, the campaign exists and takes content, and the caller is a campaign manager, the owner, or a client person with `request_campaign` (M14:161-176). It answers false and never raises. As tested with direct inserts into `storage.objects`: `ownerA` and `manager` stored; `memberA`, `ownerB`, `clipperX`, `reviewer` refused; a name not of the generated form refused; refused after completion (T:948-996).
   The person's own session is required because step 5 looks for an object whose `owner_id` is the caller (M14:274). PR:71 plans it the same way.
4. **The server looks inside the file** (secret key): reads the first bytes, decides the real type and size, then calls `cmd_file_attest(bucket, path, mime, size)` (M14:7-9, 229-246). The secret key is needed to read, because the download policy only lets through objects that already have a `files` row (M14:197-199), and that row is created in step 5.
   If the file is not acceptable: `cmd_file_release(bucket, path)` → `true` → the server deletes the object.
5. **`cmd_campaign_add_asset(campaign, path, kind, title)`**, with the person's session. Checks, in order: ACTOR → the campaign takes content → the path belongs to this campaign and an object with that name exists in the bucket, uploaded by the caller → the server attested it → fewer than 50 items → the title fits (M14:258-291). The `files` row takes the type and size the server attested, not what the browser said (M14:286; as tested T:934-935). The attestation is used once (M14:277).
   As tested: `UPLOAD_NOT_FOUND` for a path of another campaign, a missing object, somebody else's object, and a file nobody attested (T:911-913, T:927-932).
6. **Removing:** `cmd_campaign_remove_asset(asset)` → `{bucket, path}` → the server calls `cmd_file_release` → `true` → the server deletes the object (M14:326-328, 383-393).
7. **Downloading:** read the `files` row through row-level security to get `bucket` and `path`, then make a signed link with the person's session. The select policy `campaign_assets_download` lets an object through when a `files` row with that path exists (M14:197-199); "a signed link can be made only by someone who may see the file" (M14:193-194). As tested: `manager` reads fA, fA2, fB; `ownerA` fA, fA2; `ownerB` fB; `clipperX` fA; `clipperY` fB; `applicantZ` nothing (T:948-996).

### 5.3 The storage policies, complete

There are exactly two policies on `storage.objects` (a search of every migration finds no other): the insert policy and the select policy quoted above (M14:195-199). There is **no update policy and no delete policy**. A signed-in person can therefore neither replace nor delete an object; deleting is the server's work with the secret key, after `cmd_file_release` answers `true`.

### 5.4 What stands between this and a working upload

- **The size limits disagree.** The setting allows a 1024 MB video (M14:15). The bucket has no `file_size_limit` (M14:17-20). The storage service is configured with `"file_size_limit": "50MiB"` (CFG:28). A video above 50 MiB passes step 2 and is then refused by storage. PR:76 lists the alignment as pending.
- **The page may not reach storage.** `proxy.ts:32` sets `connect-src 'self'`, with the comment "The browser talks to this server only" (`proxy.ts:31`). DG:144-147 allows one exception, a file upload with a one-time signed address; PR:73 lists the change as pending.
- **The server functions do not exist yet.** `lib/supabase/system.ts` has no attest, release or object-delete function (`lib/supabase/system.ts:14`, `:28-62`); PR:72 plans `attestUpload` and `discardUpload`.
- **Nothing was tried against real storage.** The tests insert rows into a stand-in `storage.objects` table (SHIM:55-74; T:912, T:956). PR:104: "No real upload has been made". Whether a signed upload made with a person's session stores that person as `owner_id`, and whether storage checks the declared type against the bucket's list, is unverified in this repository.
- `cmd_file_attest` trusts what the server tells it and accepts any bucket name (M14:231-246).
- Step 2 reserves nothing. Two uploads prepared when the campaign has 49 items both pass; the second fails at step 5 with `TOO_MANY_FILES` and leaves an object to clean up.
- Nothing removes an object that was uploaded and never attached, or an attestation that was never used (no such function or job in M14).

---

## 6. Funding

### 6.1 The path of the money

All of it is ledger entries; no real money moves (D7). The functions are in §1.9.

| Step | Command | Who | Ledger movement |
|---|---|---|---|
| Money received | `cmd_funding_record` | finance, owner | external → the client's funding account; kind `funding_recorded` (M16:331-333) |
| Money allocated | `cmd_funding_confirm` | finance, owner | the client's funding account → the campaign's budget + agency fees + VAT payable, one balanced entry; kind `campaign_funded` (M16:367-377) |
| Campaign starts | `cmd_campaign_activate` | campaign manager, owner | none; it checks the allocation stands and the budget account holds at least `rewards_budget` (M15:532-535) |
| Cancelled before running | `cmd_campaign_cancel` | §3.1 | the allocation is undone and pending receipts are taken out of the funding account; all of it goes to the client's refundable account; kind `campaign_settled`, key `campaign_refund:<id>` (M15:728-765) |
| Settled | `cmd_campaign_settle` | finance, owner | what is left of the budget → the client's refundable account; kind `campaign_settled`, key `campaign_settled:<id>` (M15:855-861) |

Recording and confirming both require the campaign to be `approved` (M16:314-316, 359-361). Finance cannot activate (as tested T:363) and a campaign manager cannot record or confirm (M16:299, 351): unless the owner does both, two people take a campaign from `approved` to `active`.

"Funded" means: a ledger transaction of kind `campaign_funded` exists for the campaign and has not been reversed (M15:501-506).

### 6.2 What is due — `internal.campaign_funding_due`, M16:239-263

Returned inside `campaign_funding().due` and inside the answer of `cmd_funding_confirm`:

`{"rewards": <rewards_budget>, "fee": <fee_amount>, "vat": <computed>, "total": rewards + fee + vat, "vat_base": "fee_only" | "full" | "undecided", "vat_rate": <number>}` (261-262). It is `null` while `rewards_budget` or `fee_amount` is null, that is, before the terms are set (249-251).

`vat_rate` is the setting `vat_rate`, seeded as 15, read as 0 when missing (M16:245; M09:22). `vat_base` is the setting `vat_base`, seeded as JSON `null` — "undecided: fee_only | full (accountant)" (M09:23; BR:183 calls it «قرار لمحاسبك»).

### 6.3 The VAT cases

| Setting `vat_base` | Ledger simulated | Ledger live |
|---|---|---|
| `"fee_only"` | `vat = round(fee × rate / 100)` (252-253) | the same |
| `"full"` | `vat = round((fee + rewards) × rate / 100)` (254-255) | the same |
| anything else, including the seeded `null` | `vat = 0` and `vat_base = "undecided"` (258-260) | error `VAT_BASE_UNSET` (256-257) |

As tested, with rewards 2,000,000, fee 300,000, rate 15: undecided → VAT 0 (T:1036); `fee_only` → 45,000 (T:1037); `full` → 345,000 (T:1038), and the total 2,645,000 (T:500); on a live ledger `VAT_BASE_UNSET` (T:1078).

For the screen: when `due.vat_base` is `"undecided"`, the VAT shown is zero because nobody has decided, not because none is owed. The migration says so: "reported as 'undecided' so every screen can say so" (M16:238).

### 6.4 What "simulated" changes

`internal.ledger_is_simulated()` is true unless the setting `ledger_mode` is exactly `live` (M15:518-521); it is seeded as `"simulated"` (M09:12). No command changes it. `campaign_funding().simulated` reports it (M16:284).

While simulated:

- `cmd_funding_record` accepts the method `simulated` only; `bank_transfer` and `provider` answer `SIMULATION_ONLY` (M16:323-325).
- Every funding record gets `is_simulated = true` and every ledger entry is posted as simulated (M16:328-333, 376).
- The ledger itself refuses a non-simulated transaction with `LIVE_LEDGER_DISABLED` (M05:144-147; M09:11).
- An undecided VAT base is tolerated (§6.3).

When live (not reachable today, and not to be switched on without the owner's approval — D7):

- The VAT base must be decided, or `campaign_funding` and `cmd_funding_confirm` raise `VAT_BASE_UNSET`.
- *Inferred, not tested:* recording with the method `simulated` would try to insert a row with `method = 'simulated'` and `is_simulated = false`, which the table check refuses (M06:31). The caller would get a raw check-violation error, not a code.

### 6.5 Repeats

- `cmd_funding_record` takes the key from the caller, 8 to 120 characters (M16:300-302). The same key with the same campaign and amount returns the first record's id and posts nothing (303-309). The application must create the key once per form, not once per submit.
- `cmd_funding_confirm` needs no key: the ledger key is the campaign itself (M16:339-341, 376). A repeat answers `{"funded": true, "repeat": true}` — without the amounts (356-358).
- `cmd_campaign_settle` likewise uses the campaign as the ledger key (M15:809, 857); a repeat on a settled campaign answers `INVALID_STATE`.

### 6.6 Things a funding screen must not assume

- `received` is per campaign, but **the check at confirmation is per client**: `cmd_funding_confirm` compares the client's whole funding account with `due.total` (M16:363). Money recorded against one campaign can therefore fund another campaign of the same client (*inferred*; no test covers two campaigns of one client).
- `received` counts records in `pending` and `confirmed` (M16:279-280). After a cancellation that refunded an allocation, the confirmed records stay `confirmed`, so `received` still shows them although the money now sits in `refundable` (*inferred* from M15:740-756).
- `cmd_funding_record` does not compare the amount with what is due (M16:326-333). If more is recorded than is due, the surplus stays in the client's funding account after confirmation; the refund on cancellation returns the allocation and the pending receipts only (M15:740-756).
- `client_balance` and `refundable` are balances of the client, across all its campaigns (M16:281, 283).

---

## 7. Rate limits

### 7.1 The function — `cmd_rate_limit(p_bucket text, p_subject text)` returns `jsonb`, M12:526-556

- **Callable by:** `service_role` only (M16:450-456). The comment on it: "Called by the application server before the action it protects; never from a browser" (M12:516).
- **Where the numbers live:** in one row of `settings`, key `rate_limits`. The rule for a bucket is `settings.rate_limits -> '<bucket>'`, an object `{"max": <int>, "window_minutes": <int>}` (M12:536, 540-541).
- **Returns:** `{"allowed": true, "remaining": <int>}`, or `{"allowed": false, "retry_after_seconds": <int, 1 or more>}` (M12:550-555).
- **Errors:** `VALIDATION_FAILED` when the bucket has no rule, or the subject is null or empty (M12:537-539).
- **Does:** deletes this subject's attempts older than the window, counts the rest, and records the attempt only when it is allowed (M12:545-554). A refused attempt is not counted. The subject is stored as a SHA-256 hash (M12:532). Concurrent calls for the same bucket and subject are taken one at a time (M12:543-544).

### 7.2 The buckets the database knows today

| Bucket | Max | Window (minutes) | Defined | Called by the application |
|---|---|---|---|---|
| `sign_in` | 5 | 15 | M09:31 | `lib/auth/actions.ts:99` |
| `clip_submit` | 30 | 60 | M09:31 | nowhere |
| `withdrawal_request` | 3 | 1440 | M09:31 | nowhere |
| `file_upload` | 20 | 60 | M09:31 | nowhere |
| `read` | 120 | 1 | M09:31 | nowhere |
| `password_reset` | 5 | 15 | M12:16-18 | `lib/auth/actions.ts:218` |
| `sign_up` | 10 | 60 | M12:16-18 | `lib/auth/actions.ts:127` |
| `mfa_verify` | 5 | 15 | M12:16-18 | `lib/auth/actions.ts:251` |
| `inquiry` | 5 | 60 | M13:47-49 | `lib/site/actions.ts:53` |

The three Module 4 migrations add no bucket. Every number is a starting proposal (M09:3-4).

### 7.3 The application side

`countAttempt(bucket, subject)` in `lib/supabase/system.ts:28-37` is the only caller of `cmd_rate_limit`. On any error, or when no data comes back, it answers `{ allowed: false, retryAfterSeconds: 60 }`. It fails closed: **a bucket name the settings do not hold blocks the action for everybody**. `lib/auth/actions.ts:46-50` has a small helper, `limited(bucket, subject, form)`, around it. The order of a server action is input check → `countAttempt` → `supabase.rpc` → `errorCodeOf` (DG:151-157). `RATE_LIMITED` and `retryAfterSeconds` already exist (`lib/errors.ts:5-27`, `:36-44`).

### 7.4 Exactly what a new bucket needs

1. **A rule in the settings.** A key in `settings.rate_limits` with `max` and `window_minutes`. The two existing additions merge into the JSON in a migration: `update public.settings set value = value || '{"<bucket>":{"max":N,"window_minutes":M}}'::jsonb where key = 'rate_limits'` (M12:16-18, M13:47-49). No command edits settings, so a migration is the only way today. The number must not be written in application code (DG:80-81).
2. **A call in the server action:** `countAttempt('<bucket>', <subject>)` before the `rpc`, with a stable subject — the user's id for an action of a signed-in person.
3. Nothing else: no grant, no type change.

For **file uploads** step 1 is already done: `file_upload` allows 20 per 60 minutes (M09:31). Only the call is missing; PR:75 plans it. Nothing in the database applies that limit by itself: `cmd_campaign_prepare_upload` does not call the limiter (M14:204-227).

For any other Module 4 action — creating or submitting a campaign, joining, recording funding, creating a client — no bucket exists. Each needs step 1.

---

## 8. What `database.types.ts` says, and where it differs from the SQL

The `Functions` block is TY:1249-1425; each function's name is on the line given below, and its `Args` and `Returns` follow it. Two rules of the generator explain almost every mismatch: an argument without a SQL default is typed required **and non-null**, and every column of a `returns table` is typed non-null. A `jsonb` answer is typed `Json`, which says nothing about its keys. `bigint` and `int` are typed `number`; `void` is typed `undefined`.

### 8.1 Mismatches a TypeScript caller will hit

| Function (TY line) | Typed as | SQL accepts or returns | Evidence |
|---|---|---|---|
| `cmd_campaign_create_draft` (1297) | `p_title_en`, `p_objective`, `p_audience_note`, `p_category`: `string`; `p_requested_budget`: `number` | null for all five | M15:157-160 |
| `cmd_campaign_update_draft` (1345) | the same five non-null | null for all five | M15:190-195 |
| `cmd_campaign_add_asset` (1282) | `p_title: string` | null | M14:289; as tested T:929 |
| `cmd_campaign_add_link` (1285) | `p_title: string` | null | M14:318; as tested T:855 |
| `cmd_campaign_publish_terms` (1315) | `p_body_en: string`; `p_change_note?: string`; `p_changes?: Json`; `p_requirements: Json` | `p_body_en` null; the note null during review | M15:402-405, 452; as tested T:105, T:319 |
| `cmd_client_create` (1348) | `p_name_en`, `p_commercial_reg`, `p_vat_number`, `p_billing_email`: `string` | null for all four | M16:40-41; as tested T:1096 |
| `cmd_client_update` (1354) | the same four non-null | null for all four | M16:69-72 |
| `cmd_client_set_status` (1351) | `p_reason: string` | null when activating | M16:103; as tested T:1130 |
| `cmd_funding_record` (1378) | `p_provider_ref: string` | null | M16:329; as tested T:359, T:1067 |
| `cmd_clipper_decide_application` (1357) | `p_decision: string`; `p_note?: string` | only `approved` or `rejected`; the type gives no union | M16:147 |
| `cmd_update_inquiry` (1402) | `p_status: string`; `p_note?: string` | only `new`, `in_progress`, `closed` | M13:157-159 |
| `campaign_content` (1250) | every column non-null: `added_by_name`, `added_by_side`, `file_id`, `mime`, `size_bytes`, `title`, `url` are `string` or `number` | `url` is null for a file; `file_id`, `mime`, `size_bytes` are null for a link; `title`, `added_by_name`, `added_by_side` can be null. `added_by_side` is typed `string`, not `'agency' \| 'brand'` | M14:403-411; as tested `url: null`, T:935 |
| `campaign_timeline` (1263) | `actor_name`, `from_status`, `reason` non-null; `actor_side: string` | `from_status` null on the first row; `actor_name` null for the system; `reason` often null | M15:1006-1012 |
| `clipper_applications_list` (1271) | `bio`, `city`, `country`, `decided_at`, `decision_note` non-null | all five nullable | M16:220-221; M02:83-111 |
| `campaign_funding` (1255) | `Json` | an object with seven keys, or null | M16:273-284 |
| `cmd_campaign_prepare_upload` (1312) | `Json` | `{bucket, path, max_bytes}` | M14:223-226 |
| `cmd_campaign_remove_asset` (1318) | `Json` | `{bucket, path}` or null | M14:355-356 |
| `cmd_campaign_set_terms` (1336) | `p_terms: Json`, returns `Json` | the object of §4.1; returns `{fee_amount}` | M15:283-285, 370 |
| `cmd_campaign_settle` (1339) | `Json` | `{returned_to_client, txn_id}` | M15:871 |
| `cmd_funding_confirm` (1375) | `Json` | one of two shapes | M16:357, 384 |
| `cmd_invite_member` (1381) | `Json` | `{invitation_id, token, expires_at}` | M12:340 |
| `cmd_rate_limit` (1384) | `Json` | one of two shapes | M12:550-555 |
| `session_context` (1414) | `Json` | the object of §1.1, or null; cast to `SessionContext` at `lib/auth/context.ts:45` | M12:110-132 |

What this means in practice:

- For a non-optional argument that accepts null, the caller must send the key with `null` and cast it. The existing precedent is `lib/supabase/system.ts:55-56`, which writes `input.phone as string`. *Inferred, not checked here:* leaving such a key out instead would make the API fail to find the function, since the parameter has no default.
- For every `Json` answer the application needs its own type. The one precedent declares an interface and casts the answer to it, without checking it: `SessionContext` (`lib/auth/context.ts:18`, cast at `:45`).
- For the three `returns table` functions above, a caller that trusts the generated row type will treat nulls as strings.

### 8.2 Functions whose generated types agree with the SQL

| Function (TY line) | Args as typed | Returns as typed |
|---|---|---|
| `campaign_participants_list` (1258) | `{ p_campaign: string }` | rows of `{ accepted_terms_version: number, clipper_id: string, clipper_status, display_name: string, joined_at: string, status }` — all six are not null in SQL (M15:1023-1025) |
| `team_members` (1420) | `{ p_org_id: string }` | rows of `{ email, full_name, joined_at, membership_id, permissions: Json, roles, user_id }` |
| `cmd_campaign_submit` (1342), `approve` (1288), `activate` (1279), `resume` (1327), `complete` (1294), `dismiss_pause_request` (1300), `leave` (1306) | `{ p_campaign: string }` | `undefined` |
| `cmd_campaign_return` (1330) | `{ p_campaign: string, p_note: string }` | `undefined` |
| `cmd_campaign_pause` (1309), `request_pause` (1324), `cancel` (1291) | `{ p_campaign: string, p_reason: string }` | `undefined` |
| `cmd_campaign_join` (1303) | `{ p_campaign: string, p_terms_version: number }` | `undefined` |
| `cmd_campaign_remove_participant` (1321) | `{ p_campaign: string, p_clipper: string, p_reason: string }` | `undefined` |
| `cmd_campaign_set_asset_visibility` (1333) | `{ p_asset: string, p_visible: boolean }` | `undefined` |
| `cmd_clipper_suspend` (1363) | `{ p_clipper: string, p_reason: string }` | `undefined` |
| `cmd_clipper_reinstate` (1360) | `{ p_clipper: string }` | `undefined` |
| `cmd_file_attest` (1369) | `{ p_bucket: string, p_mime: string, p_path: string, p_size: number }` | `undefined` |
| `cmd_file_release` (1372) | `{ p_bucket: string, p_path: string }` | `boolean` |
| `cmd_run_due_campaigns` (1393) | none | `number` |

Enum arguments are typed with the generated enums: `p_kind` as `asset_kind`, `p_platforms` as `platform_t[]`, `p_status` as `org_status` or `application_status`, `p_method` as `funding_method`, `p_roles` as `member_role[]`.

### 8.3 Views and tables

- `clipper_campaigns` Row (TY:1241) carries the right nullability: `joined: boolean`, `min_views: number`, `brand_name_ar: string`, `budget_remaining_pct: number | null`, `participation: … | null`, `accepted_terms_version: number | null`, and the commercial columns as `… | null`.
- `clipper_campaign_terms` Row (TY:1215): `body_ar: string`, `body_en: string | null`, `campaign_id: string`, `change_note: string | null`, `published_at: string`, `requirements: NonNullable<Json>`, `version: number`.
- Table rows (the `Row` type), by line: `campaign_assets` TY:62, `campaign_participants` TY:100, `campaign_state_events` TY:132, `campaign_stats` TY:164, `campaign_terms_versions` TY:190, `campaigns` TY:222, `clipper_applications` TY:292, `clipper_profiles` TY:318, `files` TY:414, `funding_records` TY:490, `inquiries` TY:528, `memberships` TY:794, `notifications` TY:834, `organizations` TY:854, `profiles` TY:888, `settings` TY:1002.
- Amounts: `bigint` arrives as a JavaScript `number`. Every amount a command accepts is capped at 100,000,000,000 halalas (M15:116-123), far inside the safe integer range.
- JSON columns (`fee_model`, `requirements`, `terms`, `permissions`, `answers`, `details`, `value`) are typed `Json | null` or, when the column is not null, `NonNullable<Json>` (for example `permissions` at TY:794 and `value` at TY:1002). Neither says anything about the keys; the shapes are in §4 and in the functions that write them.

---

## 9. Gaps for the application layer

Each item is something a Module 4 screen will plausibly need and that no function, view or policy provides, or a place where two sources disagree. Evidence is given with each. No screen is designed here, and none of the "needs a decision" items is decided here.

### 9.1 Error codes and their details

1. **The application knows none of the Module 4 codes.** `lib/errors.ts:5-27` lists 21 codes, all from Modules 1 to 3. `errorCodeOf` turns anything else into `INTERNAL` (`lib/errors.ts:31-34`). Missing: `INVALID_STATE`, `REASON_REQUIRED`, `CAMPAIGN_INCOMPLETE`, `TERMS_INCOMPLETE`, `CAMPAIGN_ENDED`, `CAMPAIGN_NOT_FUNDED`, `CAMPAIGN_NOT_STARTED`, `CAMPAIGN_CLOSED`, `TERMS_OUTDATED`, `CLIPPER_NOT_APPROVED`, `SETTLE_BLOCKED`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `TOO_MANY_FILES`, `UPLOAD_NOT_FOUND`, `ALREADY_DECIDED`, `ALREADY_FUNDED`, `FUNDING_INSUFFICIENT`, `SIMULATION_ONLY`, `VAT_BASE_UNSET`, `IDEMPOTENCY_KEY_REUSED`, and the trigger's `CAMPAIGN_LOCKED`, `INVALID_TRANSITION`, `TERMS_FROZEN`. `lib/i18n/messages/ar/errors.json` and `en/errors.json` hold the same 21 keys and no other (key sets compared). PR:68 lists this as pending.
2. **A failure cannot carry its detail.** `ActionFailure` is `ok, code, fields?, retryAfterSeconds?, values?` (`lib/errors.ts:36-44`). Three codes put a list in the detail: `CAMPAIGN_INCOMPLETE` (`objective`, `requested_budget`, `raw_content`), `TERMS_INCOMPLETE` (`commercial_terms`, `instructions`), `SETTLE_BLOCKED` (`clips_in_review`, `open_appeals`, `reserved_balance`, `earning_window`). Those nine words need texts too. **Disagreement:** DG:154-155 describes `ActionFailure` as already having `detail`; the code does not.
3. **`VALIDATION_FAILED` never names the field** (M15:111, 120, 313, 327, 339, 343, 419, 423, 433, 449; §0.2). Every limit in §1.2, §1.7 and §4 has to be repeated in the form's own validation, or the person sees the same message whatever the fault.
4. **Codes that say "no" without saying how much.** `FILE_TOO_LARGE` does not return the limit; the limit is returned only by a successful `cmd_campaign_prepare_upload` (`max_bytes`, M14:223-226), and a client cannot read the setting (M11:219-220). So a client's form cannot show the size limit before the first attempt. The six accepted types are not exposed by any reader either (M14:55-62). `TERMS_OUTDATED` does not return the current version; `FUNDING_INSUFFICIENT` and `CAMPAIGN_NOT_FUNDED` do not return the shortfall (it can be worked out from `campaign_funding()`).
5. **No texts for three campaign states.** `lib/i18n/messages/ar/status.json` has the keys `approved`, `review`, `accepted`, `needsEdit`, `rejected`, `active`, `draft`, `paused`, `settled`, `new`, `in_progress`, `closed`, `pending`. The states `in_review`, `completed` and `cancelled` have no key of their own name. There is no `campaigns.json` section yet in `lib/i18n/messages/ar/` or `en/`.

### 9.2 Lists and readers

6. **The client cannot learn who is in its campaign.** `campaign_participants_list` answers agency staff only (M15:1026; as tested T:817). The client reads `campaign_participants`, which holds bare `clipper_id`s (M11:85-90), and cannot read `clipper_profiles` (M11:41-44). A count is in `campaign_stats.clippers_count`. Whether a client should see names is a decision, not a bug.
7. **Every member of a client reads the budget and the fee.** `campaigns_read` and `campaign_terms_versions_read` give the whole row to any member (M11:68-76): `rewards_budget`, `fee_amount`, `fee_model`, `review_reserve_pct`, and the `terms` snapshot. `view_billing` guards only `funding_records` and `campaign_funding()` (M11:164-168; M16:273). If members without `view_billing` should not see the fee, hiding it on the page is not enough: the Data API serves the column to that member's own token. Needs a decision.
8. **Before activation there are no statistics, and after it only one number moves.** `campaign_stats` has no row until activation or the first join (M15:542-543, 947-951), and Module 4 maintains only `clippers_count` and `remaining` (set once, then zeroed at settlement). The live budget balance exists only in `campaign_funding()`, which reviewers, community staff and client members without `view_billing` cannot call (M16:273).
9. **A clipper has no content reader.** `campaign_content()` answers a clipper with nothing (M14:413; as tested T:847). A clipper screen selects `campaign_assets` and `files` directly, and gets rows only while joined, approved and the campaign is `active` or `paused` (M14:186-191; as tested T:881-882).
10. **`campaign_content()` gives no bucket and no path** (M14:397-415). A download needs a second read, of `files`, and then a signed link.
11. **Cancelled campaigns vanish for their participants**, with no notification (M15:893-897, 796-802). A clipper who was in a campaign cancelled while running sees it disappear from `clipper_campaigns`.
12. **No client-level money reader.** `campaign_funding()` takes a campaign id (M16:267); the client's funding and refundable balances reach a screen only through some campaign of that client. The ledger tables are for finance only (M11:183-192).
13. **A suspended client looks like no client.** `session_context().brands` lists active organisations only (M12:124-129), so a member of a suspended client gets an empty list and the application cannot tell them their account is suspended.
14. **One person, two clients.** `requireBrand` uses `context.brands[0]` only (`lib/auth/guards.ts:48`), while every command takes an explicit organisation or campaign id.
15. **Lists stop at 200.** The API's `max_rows` is 200 (CFG:12) and `clipper_applications_list` has `limit 200` and no paging argument (M16:227-228).
16. **A manager cannot correct a campaign in review.** `cmd_campaign_update_draft` works in `draft` only (M15:184-187). To fix a title, an objective or the platforms during review, the campaign must be returned to draft with a note, edited, and submitted again. After approval nothing changes these fields at all.
17. **No link between an inquiry and the client or campaign made from it.** `inquiries` has no organisation or campaign column (M13:16-32) and `cmd_client_create` takes no inquiry id (M16:23-25).

### 9.3 Notifications

18. **The link targets do not exist yet.** The database writes `/admin/campaigns/<id>`, `/brand/campaigns/<id>`, `/clipper/campaigns/<id>` and `/clipper/campaigns` (§1.10). Today the application has `admin/[section]`, `brand/[section]`, `clipper/[section]` and no `…/campaigns/[id]` route; PR:78-80 plans them. The paths are fixed text in the migrations (M15:98-101), so the routes must match them exactly. They carry no language prefix, while Arabic lives at `/` and English at `/en` (`lib/i18n/routing.ts:6-10`): a stored link has to be rendered through the locale-aware helpers of `lib/i18n/navigation.ts`, not as a raw address.
19. **`campaign.removed` has no link** (M15:995-996), and the removed clipper cannot read the reason anywhere: it is written to the audit log only (M15:993-994), which only the owner reads (M11:255-256).
20. **Nothing marks a notification as read.** No function writes `notifications.read_at`, and none is in the grant list (M16:396-448). API:158 lists `notification.markRead`. The notification screens belong to Module 10 (`lib/panel/nav.ts:50`, `:64`), and the admin panel has no notifications section at all (`lib/panel/nav.ts:22-40`), although most Module 4 notifications go to staff.
21. **Finance is sent to a page its role cannot open.** `campaign.awaiting_funding` goes to finance with the link `/admin/campaigns/<id>` (M15:494-496), and recording, confirming and settling are finance-only (M16:299, 351; M15:824-826). The admin `campaigns` section is offered to `campaign_manager` only (`lib/panel/nav.ts:26`).
22. **Who is not told.** The client is not notified when funding is confirmed (M16:382-383), when the agency opens a draft on its behalf (M15:164-165), when submissions close early (M15:660-679), or when new instructions are published (M15:457-463). Participants are not notified of a pause, a resumption, a completion or a cancellation (§1.10). BR:208 promises the client a notification at 70% and 90% of the budget, and the agency one on a clipper application («طلب كليبر»); no migration writes either — notifications are written only in M14, M15 and M16. A campaign sent for review does notify the campaign managers (M15:221); a request that arrives through the public form, and a clipper's application, notify nobody (M12 and M13 contain no notification write).
23. **A notification is a title and a link.** The three helpers fill `kind`, `title_ar`, `title_en` and `link` only; `body_ar` and `body_en` stay null, so the reason never travels with it (M14:105-137; M15:458-462). The page behind the link has to show it: the return note and the pause and cancellation reasons from `campaign_timeline()`, a rejection note from the applicant's own application row, a suspension reason from the clipper's own profile row. A dismissed pause request has no reason at all (M15:609-625).

### 9.4 Files

24. **Size limits contradict each other:** 1024 MB for a video in the setting (M14:15), no limit on the bucket (M14:17-20), `50MiB` on the storage service (CFG:28). PR:76.
25. **The content security policy forbids the upload:** `connect-src 'self'` (`proxy.ts:32`). PR:73.
26. **Three server-side pieces are missing:** attesting, releasing, and deleting an object — plus reading the first bytes of a stored object. `lib/supabase/system.ts` has none of them (`lib/supabase/system.ts:14`, `:28-62`). They need the secret key: there is no delete policy, and reading before registration is not allowed to a person (M14:195-199).
27. **Never tried against real storage.** The storage policies and the `owner_id` check were tested on a stand-in table (SHIM:55-74; PR:104). Two facts the flow depends on are unverified here: that a signed upload made with a person's session records that person as `owner_id` (M14:274), and that storage enforces the bucket's type list.
28. **No clean-up.** Nothing removes an object that was uploaded and never attached, or an unused attestation; `cmd_campaign_prepare_upload` reserves nothing, so the limit of 50 is enforced only at attachment (M14:220-222, 281-283).
29. **No scan, no checksum.** `scan_status` stays `pending` (M14:11-12; PR:108) and `files.sha256` is never filled (M14:285-287).
30. **The limit of 50 items is a number in the code** (M14:220, 281, 314), not a setting, although D6 asks for limits to be configurable.
31. **`cmd_campaign_set_asset_visibility` ignores the campaign's state** (M14:360-381): content of a finished or cancelled campaign can still be switched.
32. **No download route yet.** Files are meant to be "downloaded, never displayed from the application's own address" (M14:12); PR:74 plans the route.

### 9.5 Terms, dates and the life of a campaign

33. **Nothing changes dates, budget or percentages after review.** No command updates `starts_at`, `ends_at`, the percentages, `earning_window_days`, `hold_days` or `client_can_review` once the campaign is approved; the budget and the fee are frozen by the trigger (M15:36-42). A running campaign cannot be extended or topped up. An approved campaign whose end date passed can only be cancelled (M15:487-489, 539-541).
34. **Activation is manual and silent.** Nothing activates a funded campaign when `starts_at` arrives and nothing reminds the manager (M15:524-547, 690).
35. **`set_terms` replaces everything.** A key left out returns to its default (M15:346-364; as tested T:272-278). The form must send every key every time.
36. **The snapshot of a version can be stale at approval** (*inferred*, §4.5): terms set after the instructions were published during review are not in that version's `terms`, and approval does not publish a version. The application can avoid it by publishing the instructions after the last `set_terms`; the database does not require it.
37. **`status_reason` is overwritten by every transition** (M15:66). The lasting source for a note or reason is the timeline.
38. **`audience_rule` is never written** (M15:346-364), though `clipper_campaigns` exposes it (M15:880).
39. **`managed_by` is set once and cannot be reassigned** (M15:160, 236, 363, 490).
40. **A pause request can be overwritten and is answered without a reason** (M15:599-601, 609-625).
41. **A removed clipper is removed for good** from that campaign: there is no command to undo a removal (M15:923-925, 984-985).
42. **No command sets a clipper to `banned`** (M01:21; M16:174-212).

### 9.6 Funding and money

43. **A wrong funding record cannot be corrected.** There is no void or edit; only cancelling the whole campaign marks pending records `failed` (M15:755).
44. **The refundable balance has no way out.** Cancellation and settlement credit the client's refundable account (M15:760-763, 857-860); no command pays it out or applies it to another campaign.
45. **Confirmation looks at the client's whole funding balance** (M16:363), and a surplus recorded for one campaign stays there (§6.6). A funding screen that shows only this campaign's records can disagree with what the database will accept.
46. **A repeat of `cmd_funding_confirm` returns no amounts** (M16:356-358); the screen has to read `campaign_funding()` again.
47. **Two roles are needed between `approved` and `active`:** finance to fund, a campaign manager to activate (M16:299, 351; M15:524-547; as tested T:363), unless the owner does both.
48. **No invoice is produced at funding.** BR:183 says «الفاتورة تُصدر عند التمويل»; `cmd_funding_confirm` writes ledger entries, an audit row and one notification, and nothing else (M16:342-385).
49. **Live mode has an uncoded failure** (*inferred*, §6.4): the method `simulated` on a live ledger would fail on a table check (M06:31).

### 9.7 Limits and settings

50. **`file_upload` has a limit that nothing applies** (M09:31; §7.4). No bucket exists for any other Module 4 action; asking `countAttempt` for a bucket that does not exist blocks the action (`lib/supabase/system.ts:30-34`; M12:537-539).
51. **No command edits a setting.** Rate limits, upload limits, the VAT base and rate, the three campaign defaults and the ledger mode change only through a migration or direct SQL. M09:3-4 says they are "editable from the admin settings screen"; that screen is a later module (`lib/panel/nav.ts:39`) and no settings command exists in the grant list (M16:396-456).

### 9.8 Roles against the navigation

52. **Clippers section.** Suspending and reinstating a clipper need `campaign_manager` (M16:180, 200); the admin `clippers` section is offered to `community` only, as a Module 8 section (`lib/panel/nav.ts:27`). Deciding applications needs community or campaign manager (M16:142). PR:81 plans to let campaign managers open it.
53. **Campaigns section and finance** — item 21.
54. **Staff read more than their sections show.** Every agency role reads every campaign, every file and every clipper profile through the policies (M11:41-44, 68-71; M14:178-184), whatever the navigation offers. That is how the database is written; it is noted so nobody assumes the navigation is the boundary.

### 9.9 Types

55. The mismatches of §8.1: nine commands whose nullable arguments are typed non-null, two whose fixed words are typed as plain `string`, three readers whose nullable columns are typed non-null, and nine `Json` answers with no shape.

### 9.10 Documents that disagree with the database or with each other

56. **Status of the specifications.** BR:3 and API:3 both say «الحالة: مقترح بانتظار الاعتماد», while `CLAUDE.md` D11 records the ten specifications as approved.
57. **Error names.** API:41, 43, 46 list `INVALID_TRANSITION`, `SUBMISSIONS_CLOSED`, `OPEN_BLOCKERS`. The commands raise `INVALID_STATE` (`INVALID_TRANSITION` comes from the trigger only), `CAMPAIGN_CLOSED` and `SETTLE_BLOCKED`.
58. **Arguments.** API:88 gives `campaign.settle` an `idempotency_key` and API:140 gives `funding.confirm` a `funding_id`; the database commands take the campaign id alone (M15:810; M16:342). API:22 says every command that changes money or state accepts an idempotency key; of the Module 4 commands only `cmd_funding_record` does.
59. **Endpoints that do not exist.** API:158 `notification.markRead`; API:181-187 `/files/upload-url`, `/files/{id}/download-url`, `/cron/{job}`. The only route handler today is `app/api/session/expired/route.ts`.
60. **Who may cancel before approval.** BR:47 says «صاحب الطلب أو `campaign_manager`». The database lets any person of that client with `request_campaign` cancel, not only the one who created the draft (M14:88-90; M15:773-780).
61. **Funding before activation.** BR:42 asks for confirmed funding equal to the budget, the fee and the VAT. `cmd_campaign_activate` checks that the allocation stands and that the budget account holds the rewards budget (M15:532-535). The two agree as long as the allocation always posts all three parts (M16:367-375) — *inferred*.
62. **Message files.** PR:138 names `platform/lib/i18n/messages/ar.json` and `en.json`; the files are one per section under `messages/ar/` and `messages/en/` (DG:207-210).
63. **The developer guide's migration rule is an uncommitted edit** (DG:24-29, working tree only). Whether a Module 4 migration may be corrected in place, or needs a new migration, rests on that text.
64. **The task's own names:** `campaign_terms` and "the view `campaign_stats`" — see the top of this file.





