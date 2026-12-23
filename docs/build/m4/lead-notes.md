# Module 4 — facts verified by the lead against the running local stack

These were established by running probes against the real local Supabase services (storage,
Data API, database) on 23 December 2026. They override anything the brief assumes differently.
The probe scripts are in `<scratch>/work/spike-upload*.mjs`.

## 1. The upload path works end to end, exactly as planned

1. `cmd_campaign_prepare_upload(p_campaign, p_mime, p_size)` with the person's session →
   `{ bucket: 'campaign-assets', path: '<campaign id>/<random uuid>', max_bytes }`.
   The path has **no extension** and nothing the person typed.
2. `supabase.storage.from(bucket).createSignedUploadUrl(path)` **with the person's own session**
   → `{ signedUrl, path, token }`. Row-level security is applied when the address is created:
   another signed-in person gets `new row violates row-level security policy`.
3. The browser sends the file: `PUT <signedUrl>` with the header `content-type: <mime>` and the
   raw bytes as the body (also accepted: multipart form, which is what `uploadToSignedUrl` of
   supabase-js sends). Result `200 {"Key": …}`. The stored object's `owner_id` is the person.
   - CORS preflight from the application's origin succeeds
     (`access-control-allow-origin: *`, headers `content-type,x-upsert`).
   - The signed address is valid for 2 hours (`UPLOAD_SIGNED_URL_EXPIRATION_TIME=7200`) but is
     **single use**: a second `PUT` answers `400 … "Duplicate" … KeyAlreadyExists`. An object
     cannot be replaced after it was written (no update policy, and no upsert).
   - A `content-type` the bucket does not list is refused by storage itself
     (`415 invalid_mime_type`). The header is only a claim: **HTML bytes sent as `image/png` are
     stored** and the metadata says `image/png`. Only the server-side look at the bytes tells the truth.
4. The server reads the first bytes with the secret key:
   `GET <SUPABASE_URL>/storage/v1/object/campaign-assets/<path>` with headers
   `authorization: Bearer <secret>`, `apikey: <secret>`, `range: bytes=0-31` →
   `206`, `content-range: bytes 0-31/<total size>`. The total size after the slash is the real size.
5. `cmd_file_attest(p_bucket, p_path, p_mime, p_size)` (service role) → `void`. It records what the
   server says; it does **not** compare with what was declared at step 1. So the server must pass the
   type it recognised from the bytes and the real size from step 4, never the browser's claim.
6. `cmd_campaign_add_asset(p_campaign, p_path, p_kind, p_title)` with the person's session → asset id.
   It requires the stored object to be owned by the caller and an attestation row (used once).
   `asset_kind` values are exactly: `raw`, `brief`, `brand`, `other`.
7. `campaign_content(p_campaign)` returns per item: `id, kind, title, url, file_id, mime, size_bytes,
   visible_to_clippers, created_at, added_by_name, added_by_side ('brand' | 'agency')`.
8. Download: `supabase.storage.from(bucket).createSignedUrl(path, seconds, { download: '<file name>' })`
   with the person's session. With the `download` option storage answers
   `content-disposition: attachment; filename*=UTF-8''…` (Arabic names survive). **Without it there
   is no content-disposition at all**, so the route must always pass `download`. A person who cannot
   see the `files` row gets `Object not found`.
9. The person cannot delete an object (`remove` returns `[]`, the object stays): only the server can.
   Order (as d0-contract.md and the brief say): first `cmd_file_release(p_bucket, p_path)` with the
   service key; only when it answers `true` delete the object through the storage API with the secret
   key (`storage.from(bucket).remove([path])`). `false` means a `files` row points at it: never delete.

## 2. Three weaknesses the probes found — to be closed in this module's database slice

**W1. The service-wide size limit is not what `supabase/config.jsonc` says.** The file says 50 MiB, the
storage container runs with `FILE_SIZE_LIMIT=52428800` but also `UPLOAD_FILE_SIZE_LIMIT=52428800000`
and a 60 MB upload was accepted. What *is* enforced is the bucket's own limit: a bucket created with
`file_size_limit = 1024` refused a 5000-byte upload on both the direct and the signed path
(`413 EntityTooLarge`). Today `storage.buckets.file_size_limit` is `null` for `campaign-assets`.
→ Set the bucket's `file_size_limit` to the largest value of the `upload_limits_mb` setting, in bytes,
and keep it in step when the setting changes (a trigger on `public.settings` for that key). The per-kind
limit (an image may not be as large as a video) stays the server's job at attestation.

**W2. A path that was never prepared can be uploaded to.** `createSignedUploadUrl('<campaign>/<any uuid>')`
is allowed for anyone who may add content to that campaign, and so is a direct `POST` to the object
endpoint with the person's own access token. Such an object can never become content (no attestation),
but it stays in storage, and neither the 50-items limit nor the application's rate limit applies to it.
→ (a) Make `cmd_campaign_prepare_upload` record an **upload ticket** (path, user, expires) and make the
storage insert policy require an unused, unexpired ticket of the caller for exactly that path; cap the
number of open tickets per campaign so stray uploads are bounded. (b) Give the server a way to sweep
objects in the bucket that have no `files` row and no fresh ticket (a service-only reader that lists
them, plus a named function in `lib/supabase/system.ts` that removes them through the storage API).

**W3. A file's declared type is only a claim** (see 1.3). The server-side recognition must be strict:
accept only when the bytes match one of the six allowed types, and attest the recognised type, so the
`files.mime` column is the truth. PDF, PNG, JPEG, WebP, MP4 and QuickTime signatures only; for the ISO
media family check the `ftyp` box and its brand rather than "anything with ftyp".

## 3. Consequences for the screens

- Files are offered as downloads only (a link to the download route, which answers with a redirect to a
  60-second signed address). Nothing uploaded is rendered inside the application: no `img`, no `video`,
  no `iframe` of uploaded content. So `img-src` and `media-src` stay as they are; `connect-src` gains
  exactly the Supabase origin (needed for the `PUT`).
- One request per file. No resumable upload (that needs a new package); a long raw video is better
  given as a link (`cmd_campaign_add_link`), and the screen should say so plainly next to the uploader.
- Show progress with `XMLHttpRequest` upload events (fetch has no upload progress); it is the same
  origin rule (`connect-src`).

## 4. Looking at screens during development

- A development server of the working tree runs on port 3100 (hot reload). **Open it as
  `http://localhost:3100`, never as `http://127.0.0.1:3100`**: under the second name the dev server refuses
  its own dev socket and the pages never run their JavaScript (forms post as plain HTML, but dialogs, the
  uploader and every client component do nothing, and a 404/500 page is blank). Playwright can be pointed
  at it: `APP_ORIGIN=http://localhost:3100 npx playwright test tests/e2e/zz-look-<name>.spec.ts --trace off
  --output <a scratch folder>`; such spec files are git-ignored. The production server of the browser suite
  (port 3000) is not affected.
- In development the Content-Security-Policy is looser than in production (`unsafe-eval`, inline styles):
  a `style` attribute that works there is still forbidden — production refuses it.

## 5. Lead overrides of the brief (these win over brief.md where they differ)

- **Cancelling by the client (brief P15).** BUSINESS-RULES BR-2.9 is the reference: «مسودة/قيد المراجعة/معتمدة ←
  ملغاة — صاحب الطلب أو campaign_manager — سبب — إن كان هناك تمويل يُعاد كاملاً بقيد». The client's page therefore
  offers cancelling in `draft`, `in_review` **and `approved`** (to the owner or a member with `request_campaign`),
  with a written reason; when the campaign was already funded the dialog says the funding is returned in full.
- **CLAUDE.md, PROGRESS.md** are updated by the lead, not by a slice.
- The three weaknesses W1–W3 of section 2 are now closed in the database (commit a158eb1); d0-contract.md is
  the contract for them.
