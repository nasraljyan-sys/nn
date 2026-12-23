# PROGRESS — Clip Mode

> Snapshot written when work was paused at the owner's request on **23 December 2026 (UTC)**.
> Read this together with `CLAUDE.md` before resuming. Nothing here is a new decision: decisions live in `CLAUDE.md` §2.

## الخلاصة بالعربية

- **أين توقفنا:** المرحلة ٤ (التنفيذ)، داخل **الوحدة ٤ — الحملات**. الوحدات ١ و٢ و٣ معتمدة.
- **ما اكتمل من الوحدة ٤:** طبقة قاعدة البيانات كاملة (المحتوى والتخزين، دورة حياة الحملة، العملاء، قرارات طلبات الكليبرز، التمويل المحاكى) مع اختباراتها. كل الاختبارات تنجح.
- **ما لم يبدأ:** شيفرة التطبيق والشاشات (لوحة المعلن، لوحة الإدارة، لوحة الكليبر)، رفع الملفات الفعلي، رحلة المتصفح ر١ و ر٥، تقرير الوحدة.
- **لا شيء من الوحدة ٤ ظاهر للمستخدم بعد:** القوائم ما زالت تعرض «الحملات» و«العملاء» كأقسام قادمة، وهذا صحيح.
- **الخطوة التالية بالضبط:** القسم «Exact next step» في آخر هذا الملف.
- **قرارات اتخذتُها مؤقتاً وتحتاج موافقتك:** القسم «Provisional decisions».

## 1. Where the project stands

| Item | State |
|---|---|
| Phase | 4 — implementation, module by module (`docs/specs/IMPLEMENTATION-ROADMAP.md`) |
| Module 1 — foundation and database | Approved 22 Dec 2026 |
| Module 2 — sign-in and permissions | Approved 22 Dec 2026 |
| Module 3 — public site and core UI | Approved 23 Dec 2026 |
| **Module 4 — campaigns** | **In progress, paused.** Database layer done and tested; application layer not started |
| Modules 5–12 | Not started. A module does not start before the previous one is approved |
| Branch | `claude/sharp-newton-sby8nt` (the only branch to push to; no pull request unless asked) |

Module 4 scope (roadmap §3): create a draft and upload raw content, by the client or by the agency on the client's behalf · the whole lifecycle (BR-2) and instruction versions · client management in the admin panel · a clipper joining a campaign and accepting its terms. Gate: BR-2 and BR-8 tests, and the first part of journey ر١.

## 2. Completed in Module 4 (database layer)

All of it is in `platform/supabase/`. Every write goes through a `cmd_*` function that checks the caller's role itself; signed-in users still have SELECT only.

### Migration `20261222001400_campaign_content.sql`
- A content item is an uploaded file **or an external link** (`campaign_assets.url`, exactly one of the two).
- Private storage bucket `campaign-assets`; allowed types: MP4, QuickTime, JPEG, PNG, WebP, PDF. Size limits are a setting (`upload_limits_mb`), not constants.
- `internal.upload_checks`: proof that the application server looked inside an upload. A file is registered only when the object exists, belongs to the caller, and has this proof.
- Storage policies: upload only into a campaign the person may add content to, under a generated name; download only files the person may already see in `public.files`.
- Clippers see content only when it is marked visible **and** they are an approved, joined participant of a running campaign.
- Commands: `cmd_campaign_prepare_upload`, `cmd_campaign_add_asset`, `cmd_campaign_add_link`, `cmd_campaign_remove_asset`, `cmd_campaign_set_asset_visibility`; reader `campaign_content`. Server-only: `cmd_file_attest`, `cmd_file_release`.
- `campaigns.pause_requested_*` columns for the client's pause request (BR-2.11).

### Migration `20261222001500_campaign_lifecycle.sql`
- Trigger `campaigns_guard`: the table itself refuses any status change that is not an arrow of BR-2 (`INVALID_TRANSITION`), any change to a settled campaign (`CAMPAIGN_LOCKED`), and any change to commercial terms after approval except prices and limits changed together with a new instructions version (`TERMS_FROZEN`).
- Commands: `cmd_campaign_create_draft`, `cmd_campaign_update_draft`, `cmd_campaign_submit`, `cmd_campaign_return`, `cmd_campaign_set_terms`, `cmd_campaign_publish_terms`, `cmd_campaign_approve`, `cmd_campaign_activate`, `cmd_campaign_pause`, `cmd_campaign_resume`, `cmd_campaign_request_pause`, `cmd_campaign_dismiss_pause_request`, `cmd_campaign_complete`, `cmd_campaign_cancel`, `cmd_campaign_settle`.
- Fee models (BR-6.22): percentage, fixed amount, percentage with a minimum. Chosen per campaign; no value is hard-coded.
- Automatic steps: `internal.campaigns_run_due()` completes campaigns that ended or ran out of budget and closes submissions at the set share of the budget (BR-2.7, BR-2.13). Server-only entry `cmd_run_due_campaigns`; scheduled every 5 minutes where `pg_cron` exists.
- Clippers: `cmd_campaign_join` (needs an approved clipper and the current instructions version; re-accepts a newer version), `cmd_campaign_leave`, `cmd_campaign_remove_participant`. View `clipper_campaigns` gained `budget_remaining_pct`, `accepted_terms_version`, `participation` — still no budget or fee column.
- Readers: `campaign_timeline` (who did each step, and on which side: agency, client, system), `campaign_participants_list`.
- In-app notification rows are written for each step (showing and emailing them is Module 10).

### Migration `20261222001600_clients_clippers_funding.sql`
- Clients: `cmd_client_create`, `cmd_client_update`, `cmd_client_set_status`.
- Clippers: `cmd_clipper_decide_application`, `cmd_clipper_suspend`, `cmd_clipper_reinstate`; reader `clipper_applications_list`. Campaign managers can now read applications as well as the community role.
- Funding, **simulated only** (D7): `cmd_funding_record` (money received), `cmd_funding_confirm` (allocates rewards budget, agency fee and VAT in one balanced ledger entry, exactly once per campaign); reader `campaign_funding`. Any real payment method is refused with `SIMULATION_ONLY` while `ledger_mode` is `simulated`.
- VAT base (BR-6.24) has no default: while undecided and simulated, VAT is not computed and is reported as `undecided`; a live ledger refuses with `VAT_BASE_UNSET`.
- The migration ends with the full revoke/re-grant list of callable functions.

### Tests and supporting changes
- `supabase/tests/campaigns.test.ts` — 35 new tests: BR-2 (every allowed transition from the right role, refused for others; all 56 state pairs tried directly on the table; activation without full funding; settlement blocked by a clip in review, an open appeal, reserved money, an open earning window; instruction versions and price changes; closing submissions), BR-8 (approval before joining, accepting the current version, what a clipper is shown, suspension), content and storage policies, funding with the three VAT cases, clients.
- `supabase/tests/access-matrix.ts` — clippers' file rows, applications readable by the campaign manager, the new callable-function lists.
- `supabase/tests/records.test.ts` — one test adjusted to the new state guard.
- `supabase/tests/shim/supabase_shim.sql` — a stand-in `storage` schema so the plain-PostgreSQL test database can apply the storage policies.
- `supabase/config.jsonc` — storage enabled in the local stack (image transformation off).
- `lib/supabase/database.types.ts` — regenerated.

## 3. Pending in Module 4 (application layer — nothing below is started)

1. **Error codes and texts.** Add to `platform/lib/errors.ts` and to the `errors` section of both message files: `INVALID_STATE`, `INVALID_TRANSITION`, `CAMPAIGN_LOCKED`, `TERMS_FROZEN`, `REASON_REQUIRED`, `CAMPAIGN_INCOMPLETE`, `TERMS_INCOMPLETE`, `CAMPAIGN_NOT_FUNDED`, `CAMPAIGN_NOT_STARTED`, `CAMPAIGN_ENDED`, `CAMPAIGN_CLOSED`, `TERMS_OUTDATED`, `CLIPPER_NOT_APPROVED`, `ALREADY_DECIDED`, `FILE_TYPE_NOT_ALLOWED`, `FILE_TOO_LARGE`, `TOO_MANY_FILES`, `UPLOAD_NOT_FOUND`, `SIMULATION_ONLY`, `FUNDING_INSUFFICIENT`, `ALREADY_FUNDED`, `SETTLE_BLOCKED`, `VAT_BASE_UNSET`, `IDEMPOTENCY_KEY_REUSED`. Three of them carry a list in the error detail (`CAMPAIGN_INCOMPLETE`, `TERMS_INCOMPLETE`, `SETTLE_BLOCKED`); `ActionFailure` needs a `detail` field so the screen can name what is missing.
2. **Validation and actions.** `lib/validation/campaigns.ts` (Zod), `lib/campaigns/actions.ts` (server actions: validate → count the attempt → `supabase.rpc('cmd_…')` → stable code), `lib/campaigns/data.ts` (loaders).
3. **File upload and download.**
   - Flow: `cmd_campaign_prepare_upload` → the server creates a signed upload URL with the user's own session → the browser sends the file straight to storage → the server reads the first bytes, recognises the real type, and calls `cmd_file_attest` → `cmd_campaign_add_asset`.
   - New named functions in `lib/supabase/system.ts` (the only place the secret key is used): `attestUpload`, `discardUpload`; later `runDueCampaigns`.
   - `proxy.ts`: add the Supabase origin to `connect-src` (today the browser talks to this server only).
   - Download route (for example `app/api/files/[id]/route.ts`) that issues a short-lived signed link after Row Level Security has let the person see the file.
   - Rate-limit bucket `file_upload`. A small type-recognition helper with unit tests.
   - Align the local storage limit (`file_size_limit` is `50MiB` in `supabase/config.jsonc`) with the `upload_limits_mb` setting (video 1024 MB).
4. **Screens**, Arabic and English, on the approved design system:
   - Client: `/brand/campaigns`, `/brand/campaigns/new`, `/brand/campaigns/[id]`.
   - Admin: `/admin/clients`, `/admin/clients/[id]`, `/admin/campaigns`, `/admin/campaigns/new`, `/admin/campaigns/[id]`, a minimal `/admin/clippers` (decide applications, suspend, reinstate).
   - Clipper: `/clipper/campaigns`, `/clipper/campaigns/[id]`.
   - `lib/panel/nav.ts`: mark these sections as built, let campaign managers open Clippers; update its unit test. Message keys in both languages (the conventions check enforces parity).
5. **Tests still to write:** stack tests through the real API including a real upload; browser journeys ر١ (first part) and ر٥; accessibility and no-horizontal-scroll checks and screenshots for the new pages at 360, 768 and 1440.
6. **Documents:** `docs/reports/MODULE-04-REPORT.md`; update `docs/specs/DATABASE-SCHEMA.md`, `API-SPECIFICATION.md`, `SECURITY-PLAN.md` (upload flow, the CSP change, the new uses of the secret key, no virus scan) and `platform/README.md`.
7. **Gate and stop:** run every gate, try the screens by hand on phone and desktop widths, commit, push, check CI, then **stop for the owner's approval of Module 4**. Module 5 does not start before that.

## 4. Test results

Run locally on 23 December 2026 against the exact tree in the commit that adds this file.

| Check | Command (in `platform/`) | Result |
|---|---|---|
| Types | `npm run typecheck` | Pass |
| Lint | `npm run lint` | Pass |
| Conventions | `npm run check:conventions` | Pass — 920 message keys in both languages |
| Unit tests | `npm run test` | 66 of 66 |
| Database tests | `npm run test:db` | **892 of 892** (857 before Module 4 + 35 new) |
| Real local auth service and Data API | `npm run test:stack` | 1,565 of 1,565 |
| Production build | `npm run build` | Pass |
| Browser journeys | `npm run test:e2e` | 51 passed, 4 skipped — the four are the reference-screenshot runs, which only run on request. No journey covers Module 4 yet |
| GitHub CI («Platform checks») | runs on every push to the branch | See the checks on the commit; the result is not recorded in this file |

What these results do **not** cover:
- **No screen uses the new commands yet**, so nothing in Module 4 has been tried by hand in a browser, and journeys ر١ and ر٥ are not automated.
- **No real upload has been made.** The storage policies are tested on plain PostgreSQL against a stand-in `storage` schema. The same migrations apply cleanly to the real local stack, but the path browser → storage service → attestation has not run.
- **The scheduled job has not been observed running.** Only the function it calls is tested.
- BR-2.12 and BR-2.13 are covered only as far as this module can: the tests insert clips and ledger movements directly, because submitting clips and accruing rewards are Modules 5 and 6.
- Notifications exist as rows only.
- Uploaded files are **not scanned for malware** (`scan_status` stays `pending`).

## 5. Provisional decisions — need the owner's confirmation

Taken to keep the work moving; each is easy to change now and none is recorded as a decision in `CLAUDE.md`.

1. **Content may be an external link, not only an uploaded file.** This extends the approved schema (`campaign_assets.url`). Reason: long raw videos exceed practical upload limits, and the storage plan is not chosen yet.
2. **Upload flow** as described in §3.3: the browser uploads directly to private storage with a one-time signed link, and the server inspects the file before it is registered. Needs one CSP change (`connect-src`).
3. **Simulated funding (record and confirm) is built now** instead of in Module 9, because activation (BR-2.4) depends on it. Invoices, refunds and withdrawals stay in Module 9.
4. **VAT while the base is undecided:** not computed in simulation and labelled as such; refused in live mode. Both `fee_only` and `full` are implemented. The base itself remains the accountant's decision.
5. **Deciding clipper applications and suspending or reinstating a clipper are built now** (minimal) instead of in Module 8, because BR-8.1 and BR-8.4 are in this module's gate. Campaign managers may read applications.
6. **A campaign is funded and settled exactly once**, keyed by the campaign itself rather than by a caller-supplied key. Recording a payment keeps a caller-supplied key.
7. **Cancelling a running campaign** (agency owner only): fees stay with the agency, what clippers earned stays theirs, and the remainder is returned to the client by a later settlement; the status stays `cancelled`.
8. **Campaign dates** are stored with a time zone; the screens are planned to treat a chosen day as a day in Riyadh time. Not built yet.

## 6. Questions still open from earlier reports

- A staging Supabase project and a mail provider, or continue locally for now.
- Making the repository private.
- May one person be both a member of a client and a clipper (currently allowed).
- Minimum clipper age (setting defaults to 18) and the legal review of the terms and privacy texts.
- Approval of the site copy, contact details and commercial registration number.
- Logo colour and which digits to display.
- Whether the «Cloudflare Pages» check that deploys a public preview of the repository is intended.
- Prices, commissions, payment provider, launch platforms, referral programme (`docs/phase-1/05-OPEN-QUESTIONS-AND-DECISIONS.md`).

## 7. Exact next step

Resume Module 4 at the application layer, in this order:

1. In `platform/lib/errors.ts`, add the codes listed in §3.1 and a `detail?: string` field on `ActionFailure`; add their texts under `errors` in `platform/lib/i18n/messages/ar.json` and `en.json`; run `npm run check:conventions`.
2. Write `platform/lib/validation/campaigns.ts`, then `platform/lib/campaigns/actions.ts` and `platform/lib/campaigns/data.ts`.
3. Build the client's three campaign pages first (draft → content → send for review), because the rest of journey ر١ starts there.

Then continue down §3. Do not start Module 5.

## 8. Resuming the environment

```bash
cd platform
```

```bash
npm ci
```

```bash
npx supabase start
```

```bash
npm run env:local
```

```bash
npm run verify
```

```bash
npm run verify:stack
```

- `npm run verify` needs a plain PostgreSQL 16 reachable at `TEST_DATABASE_URL` (see `platform/.env.example`); `npm run verify:stack` needs the local Supabase stack.
- After pulling new migrations into a stack that is already running: `npx supabase db reset`, then `npm run db:types` if the schema changed.
- In the cloud session used so far, Docker and PostgreSQL do not start by themselves after the machine restarts: start the Docker daemon, run `pg_ctlcluster 16 main start`, then `npx supabase start`.
- Secrets are never committed: `platform/.env.local` is generated locally and ignored by git.
