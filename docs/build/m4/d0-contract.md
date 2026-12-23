# D0 contract — database additions of Module 4 (code against this file)

Migrations: 0014–0016 corrected in place; NEW `20261222001700_campaign_screens.sql` (changes to earlier modules' objects + the complete grant block, which left 0016). Types regenerated in `lib/supabase/database.types.ts` (the generator types every column of a function's table as non-null; treat the columns below as nullable).
A refused command reaches supabase-js as `error.message === '<CODE>'` (P0001), a missing grant as `error.code === '42501'`. "Signed-in" = role `authenticated`; "valid session" = `authz.uid()` not null (active profile, second step done where required, not idle).

## Settings (`public.settings`)
- `campaign_content_max_items` — integer, default 50. The most content items (files + links) one campaign holds.
- `upload_limits_mb` — `{ "video": 1024, "image": 20, "document": 20 }` (megabytes; a missing class counts as 20). A trigger on `settings` (insert/update/delete of this key) keeps the bucket in step. A class whose value is not a whole number makes the write fail.

## Bucket `campaign-assets` and its policies
- `storage.buckets`: private; `allowed_mime_types` = the six types below; `file_size_limit` = largest of the three limits × 1024 × 1024 (1073741824 by default).
- Insert policy `campaign_assets_upload` (through `authz.can_upload_asset(name)`): the name is `<campaign uuid>/<uuid>` AND the caller holds an unexpired ticket for exactly that name AND the campaign still takes content AND the caller is a campaign manager or a client member with `request_campaign`. Asked when the person's session signs an upload link (`createSignedUploadUrl`) and on a direct POST with their token. A link signed in time keeps working after the ticket expires (the storage service honours it for 2 hours, single object, no overwrite; `upsert: true` links are refused).
- Select policy `campaign_assets_download` unchanged: a download link is signed only for someone who can read the `files` row. No update/delete policy: only the service key removes objects.
- The storage service answers refusals with HTTP 400 and the real code in the JSON body `{ statusCode, code, message }`: `403` (row-level security: no ticket / someone else's / expired / no right), `409 KeyAlreadyExists` (second upload to a path), `413 EntityTooLarge` (over the bucket limit), `415 InvalidMimeType` (type not on the bucket's list). A hidden file's download link fails with "Object not found".
- Local stack only: `supabase/config.jsonc` caps every upload at 50MiB, below the 1024 MB video limit.

## Upload flow (what each step calls)
1. person: `cmd_campaign_prepare_upload` → `{ bucket, path }`; 2. person's session: `storage.from(bucket).createSignedUploadUrl(path)` within 15 minutes; 3. browser: PUT the file to the signed URL (`content-type`, `x-upsert: false`); 4. server (service key): read the object, sniff it, `cmd_file_attest(bucket, path, real_mime, real_size)`; 5. person: `cmd_campaign_add_asset`. On any failure after step 3: service `cmd_file_release(bucket, path)` → `true` → delete the object with the service key.

## Functions — content (migration 0014)
- `upload_rules() returns jsonb` — signed-in. `{ types: ["video/mp4","video/quicktime","image/jpeg","image/png","image/webp","application/pdf"], limits_mb: { video, image, document }, max_items }`. Returns `null` (no error) when the session is not valid.
- `cmd_campaign_prepare_upload(p_campaign uuid, p_mime text, p_size bigint) returns jsonb` — signed-in; campaign manager, or the client's owner / member with `request_campaign`. Returns `{ bucket: "campaign-assets", path: "<campaign>/<uuid>", max_bytes, expires_at }` (`expires_at` = now + 15 min, ISO timestamp; `max_bytes` = the limit of that type's class). Errors, in order: `UNAUTHENTICATED`; `NOT_FOUND` (campaign not visible); `FORBIDDEN` (visible, no right to add content); `INVALID_STATE` (campaign completed/settled/cancelled); `FILE_TYPE_NOT_ALLOWED`; `FILE_TOO_LARGE` (size null, < 1 or over the class limit); `TOO_MANY_FILES` when items + stored-but-unattached objects of the campaign + tickets still open ≥ `campaign_content_max_items`. An unused ticket keeps its place until 2 h after it expires (the life of a signed link), unless released.
- `cmd_file_attest(p_bucket text, p_path text, p_mime text, p_size bigint) returns void` — service key only, unchanged (`FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE` against the real type's class limit, `UPLOAD_NOT_FOUND`).
- `cmd_campaign_add_asset(p_campaign uuid, p_path text, p_kind asset_kind, p_title text) returns uuid` (asset id) — as before, and consumes the ticket with the attestation (an expired ticket is fine). Errors: actor errors as above; `INVALID_STATE`; `UPLOAD_NOT_FOUND` (path not of this campaign, object missing, object not uploaded by the caller, or not attested); `TOO_MANY_FILES` (items ≥ the setting); `VALIDATION_FAILED` (title over 160).
- `cmd_campaign_add_link(p_campaign uuid, p_url text, p_kind asset_kind, p_title text) returns uuid` — unchanged except the limit comes from the setting (`TOO_MANY_FILES`).
- `cmd_campaign_set_asset_visibility(p_asset uuid, p_visible boolean) returns void` — errors, in order: `NOT_FOUND` (`UNAUTHENTICATED` without a valid session); `FORBIDDEN` (not the agency side); `INVALID_STATE` (NEW: campaign completed/settled/cancelled); `VALIDATION_FAILED` (null). Asking for what is already so succeeds and writes nothing.
- `cmd_file_release(p_bucket text, p_path text) returns boolean` — service key only. `false` when a `files` row still points at the path (do not delete); otherwise `true`, and the attestation and the ticket of that path are gone (its place is free at once).
- `upload_orphans(p_older_than interval default '1 day') returns table (bucket text, path text)` — service key only. Objects of `campaign-assets` with no `files` row, older than the interval (never younger than 1 hour, whatever is passed), oldest first, at most 200 per call. For each: `cmd_file_release`, then delete.
- `cmd_file_open(p_file uuid) returns jsonb` — signed-in. `{ bucket, path, mime, size_bytes, title, campaign_id }` (`title` = the content item's title or null). Errors: `UNAUTHENTICATED`; `NOT_FOUND` unless the caller can read the `files` row (the uploader, agency staff, the client's members, or an approved clipper joined to the campaign while it is active or paused, for a file shown to clippers). Writes one audit row `file.opened` (entity `files`, entity_id = the file) per call: call it when the person opens or downloads the file, not to render a list. Then sign the download with the person's session: `createSignedUrl(path, seconds, { download: name })`.

## Functions — lifecycle (migration 0015)
- `cmd_campaign_set_terms(p_campaign uuid, p_terms jsonb) returns jsonb` (`{ fee_amount }`) — new optional key `audience_rule`: a string of at most 500 characters after trimming; absent, `null`, or blank clears it. `VALIDATION_FAILED` when it is not a string/null or is longer. Stored in `campaigns.audience_rule` as a JSON string (SQL null when cleared); clippers read it as `clipper_campaigns.audience_rule` (a string or null). It can only change while the campaign is in review.
- `cmd_campaign_approve(p_campaign uuid) returns void` — now also rewrites the `terms` snapshot of the campaign's current instructions version to the campaign's commercial terms at approval. Versions remain immutable otherwise: any other update, any update once the campaign has left review, and any delete raise `IMMUTABLE_RECORD`.
- `cmd_campaign_remove_participant(p_campaign uuid, p_clipper uuid, p_reason text) returns void` — also stores the reason in `campaign_participants.removal_reason`.
- `campaign_timeline(p_campaign uuid)` — signed-in; rows for agency staff and the campaign's client members, no rows for anyone else (as before). Oldest first. PostgREST returns at most 200 rows a call: page it, or ask `order=at.desc` with a limit.
  Columns: `at timestamptz, kind text, from_status campaign_status, to_status campaign_status, reason text, actor_name text, actor_side text, on_behalf boolean, subject text, content_kind asset_kind, terms_version int, amount bigint, simulated boolean`.
  Always filled: `at`, `kind`, `actor_side` (`'agency' | 'brand' | 'system'`, as it stood when the step was taken), `actor_name` (the actor's full name; null for `system`). Every other column is null unless listed for the kind:

| kind | filled columns |
|---|---|
| `created` | `to_status` = `draft`, `on_behalf` (true: the agency started it for the client) |
| `state` | `from_status`, `to_status`, `reason` (null when the change needs none) |
| `draft_updated` | — |
| `content_added`, `content_removed`, `content_shown`, `content_hidden` | `subject` (the item's title, may be null), `content_kind` |
| `terms_set` | — |
| `instructions_published` | `terms_version`, `reason` (the change note, null before approval) |
| `pause_requested` | `reason` |
| `pause_request_dismissed` | `reason` (what the request said) |
| `submissions_closed` | — (`actor_side` = `system`: the set share of the budget was reached) |
| `funding_recorded` | `amount`, `simulated` |
| `funding_confirmed` | `amount` (rewards + fee + VAT), `simulated` |
| `funding_refunded` | `amount`, `simulated` (a funded campaign cancelled before running) |
| `participant_removed` | `reason`; `subject` = the clipper's display name for agency callers only |
| `settled` | — (a campaign cancelled while running was settled; its state stays `cancelled`) |

  `amount` (minor units, as everywhere) is null unless the caller may see `campaign_funding()`: finance, campaign manager / owner, or a client member with `view_billing`. Joining, leaving and accepting terms are not in the timeline.
- `campaign_funding(p_campaign uuid)` — unchanged for callers (same people as `amount` above).

## Changes to earlier modules' objects (migration 0017)
- `session_context()` — additional key `suspended_brands: [{ org_id, name_ar, name_en }]`: the caller's client accounts whose status is `suspended` (`[]` otherwise). They are not in `brands`. `lib/auth/context.ts` (`SessionContext`) does not declare the key yet.
- `campaign_participants.removal_reason text` — null unless removed. Readable through the existing row policy: the clipper on their own row, agency staff, and the campaign's client members.
- `audit_log.actor_role` is now filled on every write with the actor's side at that moment (`agency | brand | clipper`, null for the system) unless the caller passes one; `audit_log.at` is the moment of writing (`clock_timestamp()`), so rows of one transaction differ. Index `audit_log_campaign` serves the timeline.
- Audit rows added or enriched: `file.opened`; `campaign.asset_added` / `campaign.asset_visibility` / `campaign.asset_removed` carry `campaign_id, kind, title`; `campaign.terms_set` carries `audience_rule`; `funding.confirmed` and `campaign.funding_refunded` carry `simulated`.

## Internal (not callable from the application; for later migrations)
`internal.upload_tickets (path pk, campaign_id, user_id, mime, size_bytes, created_at, expires_at)`; `internal.upload_types()`, `internal.upload_limit_mb(class)`, `internal.content_max_items()`, `internal.upload_link_lifetime()`, `internal.upload_bucket_sync()`, `internal.can_see_funding(campaign)`, `internal.audit_campaign(entity, entity_id, before, after)`, `internal.side_of(user)`.

## Access matrix (`supabase/tests/access-matrix.ts`)
`callable.authenticated` += `cmd_file_open`, `upload_rules`; `callable.service_role_only` += `upload_orphans`. No new public table or view.
