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
4. **Tests through the real services.** A browser journey for each journey of the gate. A
   stack test only for what exists outside the database (an upload, a route, a header): the
   access matrix already runs every table and function through the real Data API.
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
- Lock a campaign with `for no key update`, never `for update`: every row being inserted that
  points at the campaign holds a key-share lock on it, and under `for update` two such
  transactions wait for each other for ever (`rewards-concurrency.test.ts`, K7 and K8).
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
  one-time signed address the server issues (§3.1).
- **The secret key** is used only in `lib/supabase/system.ts`, through named functions
  (`countAttempt`, `submitInquiry`, …). Adding one is a visible change: say why in its
  comment, and list it in the table of `docs/specs/SECURITY-PLAN.md` §3.6.
- **A server action** (`'use server'`, in `lib/<area>/actions.ts`) always does the same
  four things: validate with Zod → count the attempt where a limit applies (`countAttempt`)
  → `supabase.rpc('cmd_…')` → translate the outcome into a stable code with
  `errorCodeOf(error.message)`. It returns `FormState` (`{ ok: true, data? }` or an
  `ActionFailure` with `code`, `fields`, `values`, `detail`), then
  `revalidatePath('/', 'layout')`. It never returns database text. See
  `lib/site/actions.ts` for the shortest complete example.
- **`lib/action-helpers.ts`** holds the parts every action repeats; it is not a
  `'use server'` file. `fieldsOf(form, names)` reads the named fields as a schema takes them,
  `parse(schema, form, input)` answers `{ data }` or `{ failure }` with the wrong fields and
  what was typed, `typed(form)` gives back what was typed, and `fail(code)` builds a refusal.
  For a refused command use `fail(failureOf(error))`: it keeps the `detail` list of the three
  codes that have one. `lib/campaigns/command.ts` (`runCommand`, `plain`) joins these steps
  for an action that is one form and one command.
- **Input rules** live in `lib/validation/<area>.ts` and are the same on the server for
  every caller. Money typed by a person is parsed with `parseAmountToHalalas` (never
  `parseFloat`); every amount is a whole number of halalas everywhere. A fraction is written
  with a dot. A comma or a space is read only as well-formed thousands grouping (`1,240.50`);
  anything else (`1,5`, `5000,50`) is refused, never guessed, and the field's sentence says
  how to write it.
- **Reading** goes in `lib/<area>/data.ts`: typed loader functions that select the columns
  a screen needs. A person without access gets nothing back; the page then answers "not
  found".
- **Pages** start with `pageStart(props)` and a guard from `lib/auth/guards.ts`
  (`requireAgency(path, roles?)`, `requireBrand(path)`, `requireClipper(path)`,
  `requireUser`). The guard decides what is *shown*; the database decides what is *allowed*.
  A page someone may not open answers "not found".
- **Route handlers** (`app/api/...`) are for what a form cannot do: file links, exports,
  scheduled jobs. They check the session themselves and answer with the same codes.
- Times are stored in UTC and shown in Riyadh time (`lib/format.ts`). A day a person chooses
  is a Riyadh day: `lib/dates.ts` turns it into the moments it starts and ends.

### 3.1 Files: the way in and the way out

The way in, in order. The steps are in `lib/campaigns/uploads.ts`; the actions that count the
attempts and check the input are in `lib/campaigns/content-actions.ts`.

1. `prepareUpload` calls `cmd_campaign_prepare_upload` with the person's session. The
   database checks the right, the type, the declared size and the room left, writes a
   **ticket** for that person and a random path (`<campaign>/<uuid>`, 15 minutes), and the
   server signs an upload address for exactly that path. Storage asks for the ticket.
2. The browser sends the bytes: `PUT` to the signed address, by `XMLHttpRequest`, which can
   report progress (`components/campaigns/upload-steps.ts`). One address takes one file.
3. `attachUpload` checks that the path belongs to the campaign and that the person can see a
   campaign which still takes content, before the secret key is used.
4. `readUploadHead` reads the first 32 bytes and the real size with the secret key.
   `recogniseFileType` must find one of the accepted types, **and the one the object was
   stored as**. The browser's word is never used.
5. `attestUpload` (`cmd_file_attest`) records the recognised type and the real size. Without
   it the database registers nothing.
6. `cmd_campaign_add_asset`, with the person's session, checks that the object is theirs,
   uses up their ticket and the server's check, and creates the `files` row and the content
   item. **A path is registered once, ever:** the ticket is written once (step 1) and goes
   here or in `cmd_file_release`, so a path whose item was removed, or that was given back,
   answers `UPLOAD_NOT_FOUND` whatever is stored at it later. The ticket only has to be there,
   not unexpired: its 15 minutes limit when an upload may start, not how long it may take.

`discardUpload` deletes an object only after `cmd_file_release` answered `true`, which it
never does for a registered file. Before the database has confirmed the owner, `attachUpload`
deletes only for a fault of the object itself (its type or size); any other refusal deletes
nothing, so that nobody can destroy somebody else's upload. What is left behind is swept:
the periodic work (§3.2) removes objects without a record older than 6 hours, at most 10 a run.

The way out is `GET /api/files/[id]` → `openFile`, in two steps. `cmd_file_open`, under the
person's own session, decides who may have the file **and records the opening**. Only then
`signDownload` (`system.ts`, the secret key) signs a download address good for 60 seconds,
for the path the command answered — never for anything taken from the request — and the
route redirects to it, with `Cache-Control: no-store` and `Referrer-Policy: no-referrer` (the
second is also set in `next.config.ts`, whose general rule would otherwise win). **Nobody
signed in reads the bucket**: there is no select policy on its objects, so a person cannot
sign a link or fetch the bytes with their own session, and there is no address without a
record. Never add such a policy, and never sign a download anywhere else. Somebody else's
file and a missing one are the same 404. Link to it with a plain anchor (`FileLink`), never
`Link`: a prefetch would count as an opening. `signDownload` always passes the `download`
option: a stored file is downloaded, never shown in a page.

A campaign file belongs to the client, not to whoever uploaded it. `files_read` and
`cmd_file_open` (the same rule, written twice) let agency staff, the client's members while
the client is active, and a clipper the file is shown to read it; having uploaded it gives
nothing, so a person removed from the team loses the files they sent.

The one picture shown to everybody is a campaign's **cover** (BR-8.6): `GET /api/covers/[file]` →
`readCover` (`system.ts`), which asks `campaign_cover` where the picture is kept and sends its bytes
under the type the server found in it. The database answers for a file that is a cover now and for
nothing else, so a guessed id of another file is a 404. Show it with `CampaignCover` or `CoverPicture`
(`components/clipper-campaigns/campaign-cover.tsx`), through the image optimiser, never with the
original address in an `img`.

A module with uploads of its own (proof of a view count, a ticket attachment) follows the
same steps with its own bucket, path rule and commands. The functions of `system.ts` accept
the campaign bucket and the bucket of view proofs (`isUploadBucket` in
`lib/campaigns/file-type.ts`, `lib/rewards/proof.ts`); widen that check deliberately, never
with a free-form path.

### 3.2 Periodic work

`runPeriodicWork()` (`lib/campaigns/upkeep.ts`) does all of it: completes due campaigns, closes clips
whose time to fix has run out, releases rewards, sweeps uploads and old proofs, checks the ledger, sends
the waiting emails, reads the connected platforms. On the host the schedule in `vercel.json` calls
`/api/v1/cron/upkeep` every five minutes with `CRON_SECRET`. Without that variable the address does not
exist, and the agency's pages set the work off themselves (`upkeep()`, at most once in five minutes per
process). A new periodic task is one line there. It must be safe to run twice at the same moment: the
scheduler may call twice, late, or not at all.

### 3.3 Mail

`Mailer` in `lib/notices/mail.ts` has three forms: none, the local mailbox, and any SMTP server, chosen by
`MAIL_PROVIDER`. `ready()` is asked before anything is claimed from the queue, so an unreachable server
leaves the letters waiting instead of using up their attempts. What a letter says comes from the owner's
own text (`notification_templates`); `letterOf` only dresses it. The letters about an account (confirming
an address, a new password) are Supabase's, from `supabase/templates/`.

### 3.4 The door of the closed trial

`lib/trial.ts`: with `TRIAL_CODE` set, `proxy.ts` sends whoever has not given the code to `/enter`, on
every page. `/api` and files are not behind it, so nothing private may ever depend on it: it keeps
strangers from seeing a site that is not open yet, and no more than that.

## 4. Screens

- The design system is `docs/specs/DESIGN-SYSTEM.md`; every component with all its states
  is on `/dev/components`. **Look there before writing a component**, and add a new shared
  component to that gallery.
- Dashboards open with the page heading (`PageHeader`, the only `h1`) and their figures in one
  strip. The blue `Stage` belongs to the public site and to a number that deserves it; a
  campaign's page has a dark head with its stages (design system §10).
- A list is one surface with thin lines between its rows: tile, name, state, figure, act. Not a
  card for each row. `Facts` holds a few labelled facts, `ActionBar` keeps a phone's main act
  at the bottom of the screen, `ClipThumb` stands for a clip whose picture we do not have.
- The homepage's sections are in `components/home/`. GSAP and Lenis serve that page alone.
  Sections below the first screens are laid out late (`content-visibility`); whatever
  measures positions lays them all out first (`components/home/motion.ts`).
- Building blocks: `PanelShell`, `PageHeader`, `Stage`, `Card`, `StatCard`, `DataTable`
  (a table from the `tableFrom` breakpoint up, cards below it), `EmptyState`, `Field` /
  `AmountField` / `SelectField` / `TextAreaField` / `FileField` / `Check` / `ChoiceGroup`,
  `SubmitButton`, `ActionButton`, `ConfirmDialog`, `Alert`, `StatusChip`, `BudgetBar`,
  `Tabs`, `Disclosure`, `SourcedNumber`, `DemoChip`, `SimulatedChip`, `Icon`.
- `components/campaigns/` holds what the three dashboards share about campaigns, and most of
  it serves any module: `Amount` (every amount of money, with its simulated mark), `Period`
  (a range of days; the line breaks between the two days, never inside one), `SectionNav`
  (the menu of a long page; each `id` is a card's), `Pager`, `FilterLinks`,
  `DefinitionList`, `ReasonDialog` (an act that needs a written reason), `CommandButton` (one
  act, with a confirmation and the list of what is missing), `DoneAlert`, `BackLink`,
  `DayField`. `Fold` opens and closes at every width; `Disclosure` is the menu button of
  small screens. `/dev/components?campaign=<id>` shows the uploader with a real campaign.
- Forms are client components using `useActionState` and
  `components/auth/use-form-messages.ts`, which turns a failure into one message for the
  form and one per field, and gives back what the person typed. When a form sends fields it
  does not show, use `useAnswer` instead; `useFirstError` takes the focus to the first refused
  field (both in `components/campaigns/use-answer.ts`).
- **Every dashboard page has its own tab title**, through `lib/panel/metadata.ts`:
  `export const generateMetadata = panelMetadata({ panel, section }, ({ t }) => …)`, with
  `namedIn(locale, name)` when the page is about one campaign or client, and
  `plannedMetadata(panel)` for sections not built yet. The helper first checks that the
  person may open the section, because a title also reaches the "not found" page: without the
  check, that page would name something the person may not see.
- **No `style` attribute** — the Content-Security-Policy forbids it. Computed values are
  SVG attributes (`ClipColumns`, `BudgetBar`). A `<style nonce>` is no way out: it is refused
  when the page is reached by a link inside the app, since the nonce is then another one.
- **Logical CSS only** (`ms-`, `pe-`, `start-`, `text-start`); no colour outside the design
  tokens; breakpoints `md` (48rem) and `desk` (75rem). Targets are at least 44px.
- Numbers, amounts, dates, handles, links and emails are left-to-right inside right-to-left
  text: class `num` for figures, `dir="ltr"` or `<bdi>` for the rest. Digits are Latin in
  both languages. Amounts through `formatAmount`, counts through `formatCount`, dates
  through `formatDate`.
- A value that is always left to right (email, handle, link) on a line or in a column of its
  own is written `<span><bdi dir="ltr">…</bdi></span>`. `dir="ltr"` on the outer element
  pushes the value to the far edge of an Arabic page, and a `bdi` placed directly in a flex
  column becomes a block and does the same. A name or title that may be in the other
  language's script goes through `LocalText`; text a person typed once, through `FreeText`
  (`components/campaigns/long-text.tsx`).
- Tailwind reads only `app/`, `components/` and `lib/` for classes (`@source` in `globals.css`). Without
  that it read every folder here, and one side project added a fifth to the stylesheet all pages wait for.
- Opening a modal restyles everything laid out behind it, and drawing its content inside the press adds
  to that. On a long page open it in a `startTransition`, so the press is answered first.
- In a Tailwind arbitrary selector an underscore means a space: `[name=fee_type]` silently
  matches nothing. Match the beginning of the name instead (`[name^=fee]`).
- **Honesty labels are part of the screen:** every view count shows its source and when it
  was read (`SourcedNumber`); every simulated amount carries `SimulatedChip`; anything that
  is sample data carries `DemoChip`. A feature that is not built says so — it is never
  drawn as if it worked.
- Every screen has its empty state, its error state and survives long names and large
  numbers at 360, 768 and 1440 pixels without scrolling sideways.
- A new dashboard section: add its page, its line in `lib/panel/nav.ts` and its texts under `panel.<panel>.sections.<key>`.
- A new public page: its line in `sitePages` and `siteMetadata()` (`lib/site-metadata.ts`), and its
  `metaTitle` and `metaDescription` in both languages. The title, the description, the picture shown when a
  link is shared, the other language's address and the site map all come from there. The two pictures are
  drawn from `/dev/share` by `npm run share-images`.
- A page that fails shows `PageError` inside the nearest frame that still stands: `(site)/error.tsx`
  keeps the header and footer, `[locale]/error.tsx` and the dashboards' own replace the page, and
  `global-error.tsx`, in both languages, stands when the frame itself failed. None of them says why.

### 4.1 Clips and social accounts

- A submitted address is text. The database reads it (`internal.parse_clip_url`), `lib/clips/link.ts`
  gives the same reading as a hint, and both are tested on one list (`supabase/tests/clip-links.ts`):
  change the three together. Nothing on the server ever opens such an address.
- Show it with `components/clips/clip-link.tsx` only: a plain link in a new tab, no preview.
- A clip changes state through `internal.clip_transition` and nothing else.
- A clip is read through the reader of the side that asks (`clip_review_queue`, `clip_detail`,
  `clipper_clips`, `brand_clips`), never from the table.
- A decision that needs a reason uses `DecisionDialog` with `reasonsFor(decision, side, codes)`.
- Tests get a clip in any state from `clipAt()` in `tests/support/clip-world.ts`.

### 4.2 Views, rewards and flags

- **One function reckons, one moves the money.** `internal.reward_target` holds the whole of
  BR-5 and rounds once; `internal.reward_recompute(clip, reading)` works out the clip's full
  reward afresh and posts only the difference. Never add a second formula, in SQL or in
  TypeScript: a page shows figures a reader returned.
- It runs from a trigger on `clips` (a clip is born, accepted, rejected) and from the approval
  of a higher reading. A module that changes a clip's state gets the money right by going
  through `internal.clip_transition`.
- **Lock order:** the clip → its campaign → the reading → flags (by id) → `reward_accruals` →
  `reward_holds` (by id) → ledger balances → `campaign_stats` → `clipper_stats`. A command that
  starts from a reading or a flag finds its clip without a lock, locks it, and reads again.
- `internal.rewards_run_due(p_now)` releases what is due; the argument is for tests, which
  cannot wait three days. The application calls `cmd_run_due_rewards()`.
- A view count is shown with `ReadingFigure`, never as a bare number: its source, its moment
  and its proof belong to it.
- Tests: `supabase/tests/reward-scene.ts` for the database, `tests/support/reward-world.ts`
  (`earningClip`, `enterReading`, `approvedReading`, `runRewardsTask`) for everything else.
- What each side reads of its results is in `lib/results/` (readers of `0023`, narrowed) and shown
  with `components/results/`. Never tell a clipper or a client about a flag, or who decided.
- `shownBrand(context)` names the organisation a person is looking at; `requireBrand` uses it.

### 4.3 The agency's administration

- A new setting needs: its row in `settings`; a line in `internal.setting_rules()` if the owner may change it (without one it answers `SETTING_LOCKED`); its kind and group in `lib/administration/vocabulary.ts`; its texts in `adminSettings`; and a database test that changes it and sees the effect. Its limits are written in the database only and reach the screen through `settings_list()`.
- A new `internal.audit_write('x.y', …)` needs its words in `adminAudit.actions` and its name in `auditActions`; a unit test reads the migrations and fails without them.
- A new queue of the operations room: add it to `operations_overview()`, to `queues` in the vocabulary, and to `adminHome.queues`.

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
- A part of a sentence that is code (an amount, a number, a link) is a tag, `<amount></amount>`,
  and the page passes a function: `t.rich(key, { amount: () => … })`. Written as `{amount}` the
  page crashes, and only once the line is shown. `tests/unit/rich-texts.test.ts` catches it.
- The browser gets only the texts its own code reads: `lib/i18n/client-sections.ts` lists them for
  each area. When a client component reads a new section,
  `node scripts/client-messages.mjs` prints what each area needs, and
  `tests/unit/client-messages.test.ts` fails until the list has it.
- Shared sections: `common`, `errors` (one sentence per error code), `fieldErrors` (one per
  field name), `status`, `platforms`, `roles`, `panel`. Keep a feature's own texts in the
  feature's file.
- Arabic is written first, plainly, for someone who is not a developer; English says the
  same thing. No competitor's wording. Legal and marketing copy are drafts until the owner
  approves them.
- Wording that is the same everywhere: a confirming button repeats the act, without "Yes,";
  the neutral way out of a dialog is `campaignParts.goBack` («تراجع» / "Go back"), because
  "Cancel" beside a campaign reads as cancelling the campaign; money that returns to a client
  is «الرصيد القابل للاسترداد» / "the client's refundable balance".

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
- `tests/support/campaign-world.ts` makes people and campaigns through the real commands, for
  stack tests and journeys alike: `campaignAt(state, options)` walks a campaign to any state
  (or to `joined`); `agencyPerson(roles)`, `clientWithOwner()`, `clientMember(orgId,
  permissions)` and `clipperPerson(status)` return a person with a live session;
  `as(who, command, args)` runs a command as that person, and `refusal(who, command, args)`
  returns the code it was refused with, or null. `tests/support/sample-files.ts` has one
  small valid file of each accepted type, and files that lie about theirs.
- **A stack test file that leaves campaigns behind ends with `afterAll(emptyStack)`**
  (`tests/support/stack.ts`): a campaign that changed state cannot be deleted, and
  `direct-api.test.ts` compares every row there is, whichever file runs first. Never call
  `emptyStack` from a browser test: the journeys share one database.
- Unit tests render a component with `renderWithTexts` (`tests/unit/with-texts.ts`), or
  `renderServer` (`tests/unit/server-texts.ts`) when it is an async server component.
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

### 6.1 Traps while working

- Run the journeys on `http://127.0.0.1:3000`, the value `npm run env:local` writes. The links in
  the local e-mails lead there, so on `localhost` a person who follows one is signed out again.
- Name the project when you run unit tests by hand: `npx vitest run --project unit`. Without it the
  stack tests run too, and empty the shared local database.
- Open the development server as `http://localhost:<port>`, never by IP address: under
  `127.0.0.1` it refuses its own connection, and no page runs its JavaScript. Forms still
  post, so it looks half broken. The production build has no such limit.
- The development server's content policy is looser than production's. A `style` attribute
  that works there is still refused in production.
- When the type checker reports a text key that does exist, its cache is stale: delete
  `platform/tsconfig.tsbuildinfo` and run it again.
- `npm run test:stack` and `npm run verify:stack` empty the shared local database. Nothing
  made by hand in it survives.
- There is no formatter here. Never run one: match the lines around yours.

### 6.2 Lists that grow

Measured on 10,000 clips and 100,000 readings (`npm run db:bulk`, then `npm run perf`):

- A reader of a long list takes `p_limit` and `p_offset` and cuts **inside** the database (`takeOf` in
  `lib/campaigns/paging.ts`). Cutting its answer through the Data API computes every row first.
- Work out who is asking once per call, not once per row: a role check inside a `where` runs for each row.
- A reader with optional filters is `plpgsql` with `set plan_cache_mode = force_custom_plan`; a plan made
  for every filter at once reads the whole table.
- The end of a clip's earning window for many clips comes from the view `internal.clip_windows`, not from
  calling `internal.clip_window_end()` for each.

### 6.3 What the public site reads from the database

One thing: the open campaigns, by `open_campaigns()` with the publishable key and no session
(`lib/site/open-campaigns.ts`). The list is kept for 30 seconds in each server process and is given up
on after 4 seconds, so the lists stand without the database; one campaign's page always asks afresh.
A browser test that counts the campaigns on the site calls `onlyDemoCampaigns()` first, and one that
waits for a change on it uses `reachesTheSite()` (`tests/e2e/fixtures.ts`). The nine demo campaigns are
a file (`content/demo-campaigns.ts`) behind the switch `DEMO_CAMPAIGNS`.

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
