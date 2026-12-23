# PROGRESS — Clip Mode

> Checkpoint written on **23 December 2026, 17:15 UTC**, near the end of Module 4. Work continues without intermediate approvals (`CLAUDE.md` D12).
> Read this together with `CLAUDE.md` before resuming. Nothing here is a new decision: decisions live in `CLAUDE.md` §2. Everything in §6 is **provisional** and waits for the owner's review.

## الخلاصة بالعربية

- **أين نحن:** المرحلة ٤ (التنفيذ)، في آخر خطوات **الوحدة ٤ — الحملات**. الوحدات ١ و٢ و٣ معتمدة. الوحدات ٤ فما بعدها تُنفَّذ تباعاً دون اعتمادات وسيطة (D12) ولم تعتمدها أنت بعد.
- **ما اكتمل من الوحدة ٤:** قاعدة البيانات، وأساس الخادم (الأفعال ومسار رفع الملفات وتنزيلها)، والمكوّنات المشتركة، وكل الشاشات: صفحات الحملات للمعلن وللإدارة وللكليبر، وصفحتا العملاء والكليبرز في لوحة الإدارة، ثم خطوة التكامل التي وحّدت الصياغة والسلوك بين اللوحات الثلاث. البوابتان `npm run verify` و`npm run verify:stack` ناجحتان على آخر ما دُفع.
- **ما بقي لإغلاق الوحدة ٤:** اختبارات أوامر الحملات عبر الخدمات الحقيقية (تُكتب الآن)، ثم رحلتا المتصفح ر١ (الجزء الأول) ور٥ كاختبارات دائمة، ثم تقرير الوحدة، ثم المراجعة المستقلة وإصلاح ما تجده. **الوحدة لم تُغلق بعد**، ولا يُقال عنها مكتملة قبل ذلك.
- **الوحدة ٥ (مراجعة المقاطع):** خريطة المتطلبات جاهزة، وموجز البناء يُكتب الآن. لا شيفرة بعد.
- **قرارات مؤقتة تنتظر مراجعتك:** القسم ٦ (أُضيفت إليه قرارات بناء الشاشات، من ٤١ إلى ٥٢). **أسئلة مفتوحة قديمة:** القسم ٨.
- **توقّف العمل مرتين** عند حدّ الاستخدام؛ لم يُفقد شيء، وأوراق العمل محفوظة في `docs/build/` ليُستأنف العمل من GitHub وحده.

## 1. Where the project stands

| Item | State |
|---|---|
| Phase | 4 — implementation, module by module (`docs/specs/IMPLEMENTATION-ROADMAP.md`) |
| Modules 1–3 | Approved (22 and 23 Dec 2026) |
| **Module 4 — campaigns** | **In progress, not closed.** Database, server layer, shared components, every screen and the integration step are done and pushed; both gates pass. Remaining: stack tests, browser journeys, report, review (§3) |
| Module 5 — clip review | Ground map and provisional decisions ready; the build brief is being drafted (`docs/build/m5/`). No code |
| Modules 6–12 | Not started |
| Branch | `claude/sharp-newton-sby8nt` (the only branch to push to; no pull request unless asked) |
| Commits of Module 4 | `a158eb1` database · `43f2173` and `5459d3a` server layer · `728d341` shared components · `9eed33a` agency campaign pages · `e831264` client, clipper and people pages · `03317dd` integration |

Module 4 scope (roadmap §3): create a draft and upload raw content, by the client or by the agency on the client's behalf · the whole lifecycle (BR-2) and instruction versions · client management in the admin panel · a clipper joining a campaign and accepting its terms. Gate: BR-2 and BR-8 tests, and the first part of journey ر١.

## 2. Module 4 — what exists

### Database (`platform/supabase/migrations/20261222001400` … `001700`)
Every write goes through a `cmd_*` function that checks the caller itself; signed-in users have SELECT only. The exact contract of the newest additions is `docs/build/m4/d0-contract.md`.

- **Content and uploads (0014).** A content item is an uploaded file or an external link. Private bucket `campaign-assets`; accepted types MP4, QuickTime, JPEG, PNG, WebP, PDF. A file can be stored **only at a path prepared for that person a short time before** (upload ticket), the bucket's size limit and type list follow the settings, and the number of items per campaign is a setting (`campaign_content_max_items`, default 50). The server must attest the real type and size before a file is registered. `cmd_file_open` records every opening of a stored file before a download link is signed. `upload_rules()` lets a form state the limits first. A server-only reader lists stray objects for clean-up.
- **Lifecycle (0015).** The table itself refuses any status change that is not an arrow of BR-2. Commands for draft, submit, return, terms, instruction versions, approve, activate, pause, resume, pause request, complete, cancel, settle; join, leave, remove participant. Terms accept an optional audience condition; approval refreshes the snapshot of the current instructions version. `campaign_timeline` tells who did what (draft, content, terms, instructions, pause requests, funding, removals) with the actor's name and side — the basis of journey ر٥.
- **Clients, clippers, simulated funding (0016).** Create, edit, suspend a client; decide clipper applications, suspend, reinstate; record and confirm **simulated** funding (D7), exactly once per campaign; VAT not computed while its base is undecided.
- **Changes to earlier modules' objects and the grant block (0017).** `session_context()` reports suspended client accounts; a removed clipper can read why; the audit log records the actor's side.

### Application (`platform/`)
- **Server layer.** `lib/errors.ts` (the commands' error codes with a sentence in both languages), `lib/validation/campaigns.ts` (amounts typed in riyals and stored in halalas; a chosen day is a Riyadh day), `lib/campaigns/` (server actions, loaders, `offers.ts`: what each role is offered in each campaign state — pages ask it, the database decides in the end), `lib/auth/` guards, `lib/panel/nav.ts`, and `lib/panel/metadata.ts` (each dashboard page's browser-tab title, which names nothing to a person who may not open the section).
- **Files.** The browser sends a file straight to private storage at an address the server signed for that person; the server then reads the file's first bytes and real size, refuses anything whose bytes do not match its stored type, and only then registers it. Downloads go through `GET /api/files/[id]`: the database decides and records the opening, and the answer is a redirect to a 60-second address, never cached and with no referrer. The secret key is used only by named functions in `lib/supabase/system.ts`, each bound to the campaign bucket and a checked path.
- **Shared components** in `components/campaigns/` (status chips, terms list, instructions view, uploader and link form, content list, activity list, amount with its "simulated" mark, pager, filters, reason dialog, command button, day and number fields, period, section menu …), each shown in `/dev/components`.
- **Client pages:** `/brand/campaigns` (current, past, all), `/brand/campaigns/new`, `/brand/campaigns/[id]` — the request and its content, sending for review with the list of what is missing, the agreed terms and instructions, the funding block for members who may see billing, asking for a pause, cancelling with a reason before the campaign starts.
- **Agency pages:** `/admin/campaigns`, `/new`, `/[id]` — create on a client's behalf, return, terms, instruction versions, approve, record and confirm **simulated** funding, activate, pause, resume, answer a pause request, complete, cancel, settle, manage content, remove a clipper, read who did what. `/admin/clients`, `/admin/clients/[id]` — add and edit a client, its team and campaigns, put on hold, reactivate. `/admin/clippers` (minimal) — decide applications, suspend, reinstate.
- **Clipper pages:** `/clipper/campaigns` and `/clipper/campaigns/[id]` — what a clip earns and its limits, the instructions, joining by accepting the current version, accepting a newer one, the content made available after joining, leaving. No budget amount, fee or other clipper is shown.
- Every amount carries the «محاكاة» / "Simulated" mark, and VAT is a sentence, not a figure, while its base is undecided.
- Texts: 1,948 keys in each language, all drafts.

## 3. Module 4 — what remains, in order

The build brief is `docs/build/m4/brief.md` (Part E describes the remaining slices), `docs/build/m4/lead-notes.md` §5 overrides it where they differ, and `docs/build/m4/built-so-far.md` lists what each finished slice built and left for the next. Each finished stage is verified, committed and pushed.

| # | Slice | State |
|---|---|---|
| D0 | Database | **Done** (`a158eb1`) |
| F1a, F1b | Server layer | **Done** (`43f2173`, `5459d3a`) |
| F2 | Shared campaign components | **Done** (`728d341`) |
| U3a, U3b | Agency: campaign list, new, campaign page with terms, instructions and funding | **Done** (`9eed33a`) |
| U1, U2, U4 | Client pages · agency clients and clippers · clipper pages | **Done** (`e831264`) |
| I1 | Integration: every page as twelve roles in both languages at three widths on the production build; one way of doing each thing across the dashboards | **Done** (`03317dd`) |
| T1 | Stack tests through the real services: every lifecycle arrow, the refusals per role, the whole upload path and its lies | **Being written** |
| T2 | Browser journeys ر١ (first part) and ر٥ as permanent tests, quality checks and reference screenshots for the new pages | After T1 |
| R1 | `docs/reports/MODULE-04-REPORT.md`, stale statements in `docs/specs/`, README, developer guide | After T2 |
| — | Independent review (security and permissions, business rules, interface and accessibility, tests and documents), fixes, the two gates, push, CI | Closes the module |

Then Module 5 starts with its database slice, and the following modules in the roadmap's order.

## 4. Module 5 — preparation

- `docs/build/m5/ground.md`: every rule that binds the module (BR-3 and the others), what the database already has, what is missing, the link forms of each platform with test links, the screens, and 21 open points.
- `docs/build/m5/lead-notes.md`: the provisional decisions on those points (summarised in §6).
- The build brief is being drafted (`docs/build/m5/brief-draft.md` once it exists). It is checked against the code before anything is built from it.

## 5. Test results at this checkpoint

Run locally on 23 December 2026 on commit `03317dd`.

| Check | Command (in `platform/`) | Result |
|---|---|---|
| Types, lint | `npm run typecheck`, `npm run lint` | Pass |
| Conventions | `npm run check:conventions` | Pass — 1,948 message keys in both languages |
| Unit tests | `npm run test` | 497 of 497 |
| Database tests | `npm run test:db` | 901 of 901 |
| Production build | `npm run build` | Pass |
| Real local auth, Data API and storage | `npm run test:stack` | 1,583 of 1,583 |
| Browser suite on the production build | `npm run test:e2e` | 51 passed, 4 skipped (the reference screenshots, which run only on request) |
| GitHub CI | on every push under `platform/` | `e831264`: `verify` green, `stack` red as expected (before the integration step). `03317dd`: `verify` green; `stack` still running when this was written |

What these results do **not** cover:
- Journeys ر١ (first part) and ر٥ are **not yet permanent browser tests**. Each action of the new pages was carried out once in a browser by the engineer who built the page, and the integration step walked every page as twelve roles on the production build; that is a look, not a regression test.
- The campaign commands are covered by the database tests; their tests through the real services (T1) are still being written.
- No list was paged in a browser with more than one page of rows, and the fully empty state was seen only on some lists; both are covered by unit tests.
- Uploads tried in a browser: one MP4, one PNG and one PDF, and one disguised file refused. Not every accepted type, nothing above 50 MiB (the local stack's cap; the video limit setting is 1,024 MB), no browser other than Chromium, nothing against a hosted project.
- The independent review of the module has not run yet.
- The scheduled job has not been observed running; only the function it calls is tested.
- Uploaded files are not scanned for malware (`scan_status` stays `pending`).
- Notifications exist as rows only (the inbox is Module 10).

## 6. Provisional decisions — need the owner's confirmation

Taken to keep the work moving (D12). Each is easy to change and none is recorded as a decision in `CLAUDE.md`.

**Module 4 — carried over from the previous checkpoint**
1. Content may be an external link, not only an uploaded file.
2. The browser uploads directly to private storage with a one-time signed address; the server inspects the file before it is registered. The page's security policy gains exactly the storage origin in `connect-src`.
3. Simulated funding (record and confirm) is built now, because activation (BR-2.4) depends on it. Invoices, refunds and withdrawals stay in Module 9.
4. VAT is not computed in simulation while its base is undecided, and the screen says so; a live ledger refuses.
5. Deciding clipper applications, suspending and reinstating a clipper are built now (minimal), because BR-8.1 and BR-8.4 are in this module's gate.
6. A campaign is funded and settled exactly once, keyed by the campaign itself; recording a payment carries a caller-supplied key.
7. Cancelling a running campaign (agency owner only): fees stay, what clippers earned stays, the remainder returns at a later settlement; the status stays `cancelled`.
8. A chosen day is a day in Riyadh time.

**Module 4 — new**
9. Any member of a client reads its campaigns' budget and agreed fee; the `view_billing` permission guards the funding block only.
10. Instructions are plain text shown with their line breaks; no formatting.
11. A client sees how many clippers joined, never who. (Row-level access still lets a client's members read participation rows without names; the screens show only a count.)
12. A person who belongs to two clients acts for the first one; a switcher comes with Module 7.
13. A client edits its own organisation details in Module 7; inquiries are turned into clients by hand.
14. Cancelling by the client follows BR-2.9: in draft, in review and approved, by the owner or a member with `request_campaign`, with a reason.
15. Tones for the three states the design system does not name: approved = info, paused = wait, completed = mute.
16. Until a scheduler exists, the periodic work (complete due campaigns, sweep stale uploads, at most 10 objects a run) is triggered when an agency campaign page is opened, at most once every 5 minutes per server process.
17. A stale upload is a stored object with no file record older than 6 hours.
18. A member whose only client is suspended is sent to `/account/suspended`, which names the organisation. A person with one active and one suspended client is told nothing about the suspended one.
19. The screens offer less than the database allows: remove a participant and leave only while active or paused; show or hide content only while the campaign takes content; payment method "simulated" only; a suspended clipper is offered nothing.
20. A file whose bytes are of another type than the one it was stored as is refused, even if both are accepted types; a valid MP4 of an unusual brand is refused too, and the person is told to add a link instead.
21. Category stays free text; the only filter on the clipper's list is the platform.
22. Upload tickets live 15 minutes; an abandoned upload holds its place for up to 2 h 15 min; the content cap of 50 is a setting.
23. Every opening of a stored file writes one audit row, with no de-duplication.
24. The campaign's client can read why a clipper was removed (without the clipper's name in the history).
25. In the terms form every figure is typed per campaign; the agency's defaults are shown as hints only. Forms refuse a single amount above 1,000,000,000 SAR as a technical ceiling.
26. In the admin menu, finance sees Campaigns and a campaign manager sees Clippers.
27. When a dashboard page fails, the person sees a plain screen with "try again" and a link to the start page, and nothing about the cause.
28. All new interface texts are drafts in both languages.

**Module 4 — taken while the screens were built**
41. Only the agency owner is offered cancelling a campaign that is active or paused; a campaign manager can cancel only before activation.
42. While a client's pause request is waiting, pausing is offered only inside the request's own card, so that the request is answered. When an approved campaign's end day has passed, a sentence replaces the activate button.
43. A cancelled campaign shows terms, instructions and funding only if it had reached them; on it the client's funding balance is not shown and the amount is titled "Amount that was due".
44. Finance sees the unspent budget beside the settle button, so that they know what returns to the client.
45. Clippers read the campaign's objective, target audience and category as the client wrote them, before joining.
46. A removed clipper reads the agency's written reason word for word, and a clipper on hold reads the written reason for the hold.
47. The clipper's list mixes open campaigns with the ones the clipper joined, left or was removed from, newest start day first.
48. A client put on hold is not notified and no screen shows it the reason (the audit record keeps it). Its running campaigns go on until the agency pauses each one.
49. In the clippers list "Applicant" covers everyone not accepted yet, including people who sent no application or were rejected; the page says so.
50. The uploader advises adding long footage as a link. One person may prepare 20 files an hour (an existing setting) while a campaign holds up to 50 items.
51. A clipper who accepted an older version of the instructions is told that a newer one exists and accepts it on the campaign's page.
52. Wording: the client's returned money is «الرصيد القابل للاسترداد» / "refundable balance" everywhere; a confirming button repeats the act without «نعم»; the neutral way out of a dialog is «تراجع» / "Go back"; a browser tab reads "<page, campaign or client name> — Clip Mode".

**Module 5 — taken before its build (details in `docs/build/m5/lead-notes.md`)**
29. "Start review" is a soft claim (submitted → in review); it blocks nobody.
30. A clipper whose accepted instructions version is behind accepts the current one before submitting.
31. A short link whose clip id cannot be read from its text is refused with a sentence asking for the full address; the server never opens a submitted link. Resolving short links waits for an official platform adapter (Module 11).
32. An unverified claim on a social handle lapses after a set time (setting, proposed 72 hours) and may then be taken over.
33. Reviewer and campaign manager (and the owner) review clips. The agency never waits for the client's optional opinion, and the opinion never changes a clip's state; clippers do not read it.
34. A rejected clip keeps its link reserved (an appeal may revive it). No undo of approve or reject outside suspension, reversal and appeal.
35. A suspended clipper cannot resubmit, and the fix window keeps running.
36. New reason code R7 "not published from the verified account"; the window-expired code R6 can never be chosen by hand.
37. A new agency menu entry for verifying social accounts by hand (reviewer and community).
38. "Same social account" for staff (BR-1.3) cannot be enforced, because staff handles are not stored: reported, not built.

**Working method**
39. The working papers of the module in progress are kept in `docs/build/` so that work can resume from GitHub. A module's folder is removed when the module closes.
40. A module's own migrations may be corrected in place until its report is committed; migrations of closed modules are never edited (developer guide).

## 7. Known limits found so far (to be confirmed in the module report)

- Hosting: the project-wide upload limit of a hosted storage service must be at least the largest configured limit (1,024 MB for video). This may need a paid plan; **not confirmed, nothing chosen or spent**.
- Money recorded against one campaign of a client can fund another campaign of the same client, because confirmation checks the client's funding balance. Correcting a funding record is Module 9.
- After `cmd_file_release`, a signed upload address that is still alive (up to 2 hours) can still store an object at the released path; it is counted against the cap again and listed for clean-up, not prevented.
- No rate limit on actions other than uploads (creating drafts, links, clients, decisions).
- The list of pending clipper applications stops at 200 rows.
- The sign-in, sign-up, password and two-step pages keep the plain browser title "Clip Mode".
- Later modules: notifications to participants and the client for several events (10), invoices at funding and refund of the remainder (9), settings screen (8), ban and reassigning a manager (8), top-up or extension of a running campaign, virus scanning.

## 8. Questions still open from earlier reports

- A staging Supabase project and a mail provider, or continue locally for now.
- Making the repository private.
- May one person be both a member of a client and a clipper (currently allowed).
- Minimum clipper age (setting defaults to 18) and the legal review of the terms and privacy texts.
- Approval of the site copy, contact details and commercial registration number.
- Logo colour and which digits to display.
- Whether the «Cloudflare Pages» check that deploys a public preview of the repository is intended.
- Prices, commissions, payment provider, launch platforms, referral programme, VAT base (`docs/phase-1/05-OPEN-QUESTIONS-AND-DECISIONS.md`).

## 9. Exact next step

1. Slice **T1** — `tests/stack/campaign-commands.test.ts`, `campaign-refusals.test.ts`, `upload-path.test.ts` (brief Part E.2). If these files are in the tree uncommitted, continue from them. `npm run test:stack` must pass twice in a row; commit; push.
2. Slice **T2** — the journeys, quality checks and screenshots of brief Part E.3 (with `lead-notes.md` §5: the client *is* offered cancelling an approved campaign). `npm run verify:stack` must pass; commit; push. Then **R1**, the documents of Part E.4.
3. Review, fixes, `npm run verify` and `npm run verify:stack`, the module report, this file and `CLAUDE.md` §7, removal of `docs/build/m4`, push, CI.
4. Module 5: database slice first, from `docs/build/m5/`; then the brief is checked against the finished database, then the build in the same order of slices.

## 10. Resuming the environment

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
- In the cloud session used so far, Docker and PostgreSQL do not start by themselves after the machine restarts: start the Docker daemon, run `pg_ctlcluster 16 main start`; the stack's containers then come back by themselves (otherwise `npx supabase start`).
- To look at screens while building: `npx next dev -p 3100`, opened as `http://localhost:3100` — under `http://127.0.0.1:3100` the development server does not run the pages' JavaScript.
- Do not run `npm run verify` while a development server is still starting: the type check reads files the server is regenerating.
- `npm run test:stack` and `npm run verify:stack` empty the local Supabase database; tests make their own people and campaigns (`platform/tests/support/campaign-world.ts`).
- If the type check reports message keys that do exist as missing, the incremental cache `platform/tsconfig.tsbuildinfo` is stale: delete it and run again.
- Secrets are never committed: `platform/.env.local` is generated locally and ignored by git.
- The working papers and the orchestration scripts are in `docs/build/` (see its README).
