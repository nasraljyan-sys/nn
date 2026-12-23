# Developer guide — Clip Mode platform

How this codebase is built, so that the next change looks like the code around it.
Read `CLAUDE.md` (decisions and binding rules) and `docs/specs/MASTER-BUILD-PROMPT.md` §4
(the invariants) first; the numbered business rules in `docs/specs/BUSINESS-RULES.md` win
any disagreement. `platform/README.md` explains how to run things. This file explains how
to add things.

## 1. Order of work for any feature

1. **Database first.** A migration, then the command function, then its database test.
2. **Server code.** Input rules (`lib/validation`), the server action, the data loader.
3. **Screens.** Pages and components, texts in both languages.
4. **Tests through the real services.** Stack tests (direct API), then a browser journey.
5. **Documents.** The spec files that changed, the module report, `PROGRESS.md`.

A rule from `BUSINESS-RULES.md` gets a test that names it (`BR-3.2 …`) before or with the
code that satisfies it. A test is never skipped, weakened or deleted to get a green run.

## 2. Database

### 2.1 Migrations

- Files in `supabase/migrations/`, named `2026122200NNNN_what_it_adds.sql`, with the next
  free number. **Forward only:** a migration is frozen when its module is closed (its report
  is committed). Until then a module's own migrations may still be corrected in place,
  because no shared database has received them; a migration of an earlier module is never
  edited — a correction is a new migration. Nothing is ever edited once a hosted database
  exists.
- The whole schema already exists (migrations 0100–0800): tables for clips, view snapshots,
  the ledger, withdrawals, invoices, fraud flags, appeals, notifications, tickets, articles,
  settings, the audit log. A module usually adds *commands, policies, readers and
  constraints*, and only the columns the specs did not foresee. Read
  `docs/specs/DATABASE-SCHEMA.md` and the table's own migration before adding a column.
- Every table has Row Level Security enabled and starts closed. `anon` reads nothing.
  `authenticated` has `SELECT` only, filtered by policies. **Every write goes through a
  `public.cmd_*` function.**
- **Every migration that adds or replaces a function ends with the full revoke/re-grant
  block**: copy the block at the end of the newest migration and extend it. A function left
  out is not callable; a function granted by accident is a hole. The lists in
  `supabase/tests/access-matrix.ts` (`callable.anon`, `callable.authenticated`,
  `callable.service_role_only`) must match, and the test fails when they do not.
- Functions used inside policies live in the `authz` schema and need
  `grant execute … to authenticated, service_role`.

### 2.2 Command functions

```sql
create or replace function public.cmd_thing_do(p_thing uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := authz.uid();
begin
  -- 1. who is calling (never trust the caller's word)
  perform internal.require_agency_role('campaign_manager');   -- or authz.* checks
  -- 2. lock what you are about to change:  select … for update
  -- 3. check the state; refuse with a stable code
  --    perform internal.fail('INVALID_STATE', 'detail for the screen');
  -- 4. change it; write the audit row (internal.audit_write) and any notification
  -- 5. return what the screen needs
end;
$$;
```

- `security definer` with `set search_path = ''`, and every name schema-qualified.
- Refuse with `internal.fail(code, detail)`. The code is upper-case, stable, and listed in
  `lib/errors.ts` with a sentence in both languages; the detail reaches the application as
  the error's `details` and is for naming *what* is missing, never free text for the user.
- "Not found" and "not yours" are the same answer: `NOT_FOUND`.
- Anything that moves money takes an idempotency key (or is keyed by the thing itself) and
  goes through `internal.ledger_transfer(...)`. Balances are never updated directly; ledger
  rows and audit rows are never updated or deleted — corrections are reversing entries.
  Outside production every entry carries `is_simulated = true`.
- Server-only commands (scheduled jobs, attestation) are granted to `service_role` only and
  are called from a **named** function in `lib/supabase/system.ts`.
- No price, fee, limit or duration in code: read the campaign's terms or `public.settings`
  (`internal.setting_int`, `internal.setting_json`).

Helpers that already exist — use them, do not write a second one: `internal.fail`,
`internal.audit_write`, `internal.clean_text`, `clean_name`, `clean_email`, `clean_amount`,
`is_http_url`, `required_reason`, `require_agency_role`, `notify`, `notify_agency`,
`notify_brand`, `setting_int`, `setting_json`, `ledger_account`, `ledger_transfer`,
`ledger_balance_of`, `ledger_is_simulated`, `campaign_actor`, `campaign_for_manager`,
`campaign_transition`; and in `authz`: `uid`, `is_agency`, `is_owner`, `has_agency_role`,
`brand_orgs`, `brand_orgs_with`, `brand_campaign`, `brand_campaign_with`, `clipper_id`,
`clipper_approved`, `clipper_in_campaign`, `clipper_active_in_campaign`, `clip_visible`,
`recent_auth`.

### 2.3 Things that have bitten us

- Append to a `text[]` with `array_append(v, 'x')`. `v || 'x'` is read as an array literal
  and fails with *malformed array literal*.
- Rows created in one transaction share `now()`. Where order matters (events, timelines)
  insert `clock_timestamp()` explicitly.
- PostgreSQL accepts words such as `'tomorrow'` as timestamps. Validate that a date arrives
  as ISO 8601 with a zone.
- A new enum value cannot be used in the transaction that adds it: add it in its own
  migration.
- `create or replace view` must restate `with (security_barrier = true)`, or the view
  silently loses it.
- A view or reader shown to clippers never selects a budget amount or a fee column
  (BR-8.3). Add the object to the access matrix and state who sees which rows.
- `appeals` rows other than `open`/`withdrawn` need `decided_by`, `decided_at` and
  `decision_note`; `view_snapshots` and the ledger tables refuse updates by trigger. Read a
  table's constraints before writing a fixture for it.

### 2.4 Database tests

- `supabase/tests/*.test.ts`, run by `npm run test:db` on a plain PostgreSQL database that
  the run rebuilds from the migrations (`supabase/tests/shim/supabase_shim.sql` stands in
  for Supabase's `auth` and `storage` schemas).
- `helpers.ts`: `rolledBack` (a test that leaves nothing behind), `committed`,
  `createUser/Brand/Clipper/Campaign`, `expectRejected`, ledger helpers. `world.ts`: one
  shared cast (`owner`, `manager`, `reviewer`, `finance`, `community`, `ownerA`, `memberA`,
  `billingA`, `teamA`, `suspendedA`, `ownerB`, `clipperX`, `clipperY`, `applicantZ`,
  `outsider`) and `actAs(db, userId, { aal })` — agency staff need `aal: 'aal2'`.
- `campaigns.test.ts` shows the pattern for a module: small helpers (`call`, `run`,
  `readAs`, `fails`), fixtures that walk a campaign to a state, one `describe` per rule
  group, test names that start with the rule number.
- **A new table or view needs a line in `access-matrix.ts`**, and a new function a place in
  the `callable` lists. `access-baseline.test.ts` fails for a table without RLS.
- Money and concurrency rules are tested with several connections
  (`ledger-concurrency.test.ts`), not reasoned about.

### 2.5 After changing the schema

```bash
npx supabase db reset
```

```bash
npm run db:types
```

The first applies every migration to the local Supabase stack (it empties that database);
the second regenerates `lib/supabase/database.types.ts`, which is committed.

## 3. Server code

- **The browser does not talk to Supabase.** Pages and actions run on the server with the
  person's own session (`lib/supabase/server.ts`), so Row Level Security filters everything
  they read. The one exception is a file upload, which goes straight to storage with a
  one-time signed address the server issues.
- **The secret key** is used only in `lib/supabase/system.ts`, through named functions
  (`countAttempt`, `submitInquiry`, …). Adding one is a visible change: say why in its
  comment, and list it in `docs/specs/SECURITY-PLAN.md`.
- **A server action** (`'use server'`, in `lib/<area>/actions.ts`) always does the same
  four things: validate with Zod → count the attempt where a limit applies (`countAttempt`)
  → `supabase.rpc('cmd_…')` → translate the outcome into a stable code with
  `errorCodeOf(error.message)`. It returns `FormState` (`{ ok: true, data? }` or an
  `ActionFailure` with `code`, `fields`, `values`, `detail`), then
  `revalidatePath('/', 'layout')`. It never returns database text. See
  `lib/site/actions.ts` for the shortest complete example.
- **Input rules** live in `lib/validation/<area>.ts` and are the same on the server for
  every caller. Money typed by a person is parsed with `parseAmountToHalalas` (never
  `parseFloat`); every amount is a whole number of halalas everywhere.
- **Reading** goes in `lib/<area>/data.ts`: typed loader functions that select the columns
  a screen needs. A person without access gets nothing back; the page then answers "not
  found".
- **Pages** start with `pageStart(props)` and a guard from `lib/auth/guards.ts`
  (`requireAgency(path, roles?)`, `requireBrand(path)`, `requireClipper(path)`,
  `requireUser`). The guard decides what is *shown*; the database decides what is *allowed*.
  A page someone may not open answers "not found".
- **Route handlers** (`app/api/...`) are for what a form cannot do: file links, exports,
  scheduled jobs. They check the session themselves and answer with the same codes.
- Times are stored in UTC and shown in Riyadh time (`lib/format.ts`).

## 4. Screens

- The design system is `docs/specs/DESIGN-SYSTEM.md`; every component with all its states
  is on `/dev/components`. **Look there before writing a component**, and add a new shared
  component to that gallery.
- **One blue `Stage` per screen**, carrying the screen's key number or state. Dashboards
  put the page heading (`PageHeader`, the only `h1`) above a compact stage with
  `titleAs="h2"`.
- Building blocks: `PanelShell`, `PageHeader`, `Stage`, `Card`, `StatCard`, `DataTable`
  (a table from the `tableFrom` breakpoint up, cards below it), `EmptyState`, `Field` /
  `AmountField` / `SelectField` / `TextAreaField` / `FileField` / `Check` / `ChoiceGroup`,
  `SubmitButton`, `ActionButton`, `ConfirmDialog`, `Alert`, `StatusChip`, `BudgetBar`,
  `Tabs`, `Disclosure`, `SourcedNumber`, `DemoChip`, `SimulatedChip`, `Icon`.
- Forms are client components using `useActionState` and
  `components/auth/use-form-messages.ts`, which turns a failure into one message for the
  form and one per field, and gives back what the person typed.
- **No `style` attribute** — the Content-Security-Policy forbids it. Computed values go
  through `ScopedRules` or SVG attributes.
- **Logical CSS only** (`ms-`, `pe-`, `start-`, `text-start`); no colour outside the design
  tokens; breakpoints `md` (48rem) and `desk` (75rem). Targets are at least 44px.
- Numbers, amounts, dates, handles, links and emails are left-to-right inside right-to-left
  text: class `num` for figures, `dir="ltr"` or `<bdi>` for the rest. Digits are Latin in
  both languages. Amounts through `formatAmount`, counts through `formatCount`, dates
  through `formatDate`.
- **Honesty labels are part of the screen:** every view count shows its source and when it
  was read (`SourcedNumber`); every simulated amount carries `SimulatedChip`; anything that
  is sample data carries `DemoChip`. A feature that is not built says so — it is never
  drawn as if it worked.
- Every screen has its empty state, its error state and survives long names and large
  numbers at 360, 768 and 1440 pixels without scrolling sideways.
- A new dashboard section: add or update its line in `lib/panel/nav.ts` (`built: true` when
  its page exists) and its texts under `panel.<panel>.sections.<key>`.

## 5. Texts

- No text in a component. Each section of the interface has its own pair of files:
  `lib/i18n/messages/ar/<section>.json` and `lib/i18n/messages/en/<section>.json`, with
  exactly the same keys. The file name is the namespace: `getTranslations('campaigns')`
  reads `ar/campaigns.json`.
- After adding or removing a section file:

```bash
npm run i18n:index
```

  It rewrites `lib/i18n/messages/index.ts`, the typed list of sections (a missing key is
  then a compile error). `npm run check:conventions` fails when a key exists in one
  language only or the index is out of date.
- Shared sections: `common`, `errors` (one sentence per error code), `fieldErrors` (one per
  field name), `status`, `platforms`, `roles`, `panel`. Keep a feature's own texts in the
  feature's file.
- Arabic is written first, plainly, for someone who is not a developer; English says the
  same thing. No competitor's wording. Legal and marketing copy are drafts until the owner
  approves them.

## 6. Tests through the running system

| Kind | Where | Runs against |
|---|---|---|
| Unit | `tests/unit/*.test.ts` | nothing — pure functions |
| Database | `supabase/tests/*.test.ts` | plain PostgreSQL, rebuilt each run |
| Stack | `tests/stack/*.test.ts` | the local Supabase services, called directly as a browser could |
| Journeys | `tests/e2e/*.spec.ts` | the production build in a real browser, plus the local stack |

- Stack tests prove that calling the Data API or storage directly meets the same refusals
  as the application. `tests/support/stack.ts` has the helpers (`createAccount`, `signIn`,
  `addAuthenticator`, `rest`, `stackPool`).
- Journeys use `tests/e2e/fixtures.ts`: every test is a different visitor (its own address,
  so request limits do not collide), people are created directly in the database unless the
  journey is about creating them (`makeBrandOwner`, `makeClipper`, `agencyOwner`,
  `agencyMember`), and texts are read from the message files (`ar`, `en`) — a test never
  repeats a sentence that may be reworded.
- Scope `getByRole('status')` and `getByRole('alert')` to `main` (Next.js keeps an
  announcer with the same roles). One worker; journeys share one database.
- **Every new page is added to `tests/e2e/quality.spec.ts`** (accessibility rules, text
  direction, one `h1`, no sideways scrolling at 360/768/1440, no console or CSP errors) in
  both languages, and to `tests/e2e/screenshots.spec.ts`.
- Journeys run against `npm run build` followed by `npm run start`. Never start the server
  with `-H 127.0.0.1` (Arabic pages then redirect in a loop). `NEXT_PUBLIC_APP_ENV` is
  fixed at build time.

## 7. The gates

```bash
npm run verify
```

```bash
npm run verify:stack
```

The first needs a plain PostgreSQL (`TEST_DATABASE_URL`); the second needs the local
Supabase stack and empties its database. CI runs both on every push to the development
branch. A module is finished when both pass in a clean run, the earlier modules' tests
still pass, the screens were tried in a browser at phone and desktop widths, and its report
in `docs/reports/` says what was built, what was tested and how, what was **not** tested,
and what is known to be missing.

## 8. What needs the owner, always

Real payments or a real payment provider · deployment or a production environment · any
paid service or credit · a real connection to a social platform's API (developer accounts
and platform review are the owner's) · fixing a price, a fee or a limit as a decision ·
legal texts. Until then: payments are simulated and labelled, platform data is entered by
hand with proof, and every such path is built so the real one can replace it later.
