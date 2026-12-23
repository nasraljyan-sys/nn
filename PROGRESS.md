# PROGRESS — Clip Mode

> Checkpoint written on **23 December 2026, 20:30 UTC**, at a pause the owner asked for. Module 4 is closed. Module 5 is built up to its screens (database, server layer, shared components: verified, committed, pushed), with **three security findings on its database still open**. Module 6 has a draft plan on paper and no code. **Nothing is running; the working tree is clean.** Work resumes at §9 when the owner says so, without intermediate approvals (`CLAUDE.md` D12) and in the lean way (D13).
> Read this together with `CLAUDE.md` before resuming. Nothing here is a new decision: decisions live in `CLAUDE.md` §2. Everything in §6 is **provisional** and waits for the owner's review.

## الخلاصة بالعربية

- **توقّف العمل بطلبك** في ٢٣ ديسمبر ٢٠٢٦: لا شيء يعمل في الخلفية، وكل ما اكتمل مُختبَر ومدفوع إلى GitHub، وشجرة العمل نظيفة. يُستأنف من القسم ٩ حين تطلب.
- **أين نحن:** المرحلة ٤ (التنفيذ). **الوحدة ٤ — الحملات أُغلقت ببوابتها** ولم تعتمدها أنت بعد. **الوحدة ٥ — مراجعة المقاطع في منتصفها:** قاعدة البيانات كاملة، وطبقة الخادم والمكوّنات المشتركة مبنية؛ **الشاشات والرحلة في المتصفح والتقرير لم تُبنَ بعد.** الوحدات ١ و٢ و٣ معتمدة.
- **ثلاث ملاحظات أمنية مفتوحة في قاعدة بيانات الوحدة ٥، لم تُصلح بعد** (أول ما يُصلح عند الاستئناف، كلٌّ باختبار يفشل قبل الإصلاح): (١) رأي العميل في مقطع يستطيع أن يكتبه صاحب المقطع نفسه، أو موظف في الوكالة، إذا كان عضواً في فريق العميل؛ (٢) قارئ تفاصيل المقطع سيُظهر للكليبر ملاحظة التعليق الداخلية حين تبدأ الوحدة ٦ بكتابتها (لا يحدث اليوم)؛ (٣) معرّف مقطع يوتيوب يُقبل بأي حرف أخير، فقد يُسلَّم المقطع نفسه بأكثر من رابط — لم يُتحقق من سلوك المنصة. النظام غير منشور وكل المبالغ محاكاة. التفاصيل: `docs/build/m5/security-db-findings.md`.
- **الوحدة ٦ (المشاهدات والمكافآت):** كُتبت خطتها على الورق فقط (`docs/build/m6/`)؛ لم أراجعها بعد ولم تُكتب لها أي شيفرة، ولا تبدأ قبل اجتياز الوحدة ٥ بوابتها.
- **ما في الوحدة ٤:** صفحات الحملات للعميل وللوكالة وللكليبر، صفحتا العملاء والكليبرز، مسار رفع الملفات وتنزيلها، التمويل المحاكى، ورحلتا المتصفح ر١ (الجزء الأول) ور٥ كاختبارات دائمة. التفاصيل وما لم يُختبر في `docs/reports/MODULE-04-REPORT.md`. **لم ينظر إنسان إلى هذه الصفحات بعد.**
- **طريقة العمل اختُصرت بطلبك (D13):** خطة واحدة قصيرة لكل وحدة، مراجعة واحدة للأمان والمال بدل مراجعات متعددة، ولا اختبارات تعيد إثبات ما ثبت. لم يُمسّ: الأمان، دقة المال، الاختبارات الأساسية لكل بوابة، التصميم المعتمد.
- **مراجعة الأمان للوحدة ٤:** وجدت أربعة عيوب حقيقية أُصلحت كلها باختبارات تثبتها: ملف يبقى متاحاً لمن رفعه بعد خروجه من فريق العميل (حرج)، فاصلة عشرية تُحذف فيتضاعف المبلغ، مسار ملف يمكن تسجيله مرتين، وتنزيل من التخزين مباشرة دون تسجيل الفتح. كل المبالغ محاكاة، فلم يتأثر مال حقيقي.
- **قرارات مؤقتة تنتظر مراجعتك:** القسم ٦ (٧٤ بنداً)، وأهمها في المال: (٤) و(٧) و(٩)؛ ومن الجديد: (٦٠) و(٦٦) و(٧٣) و(٧٤). **أسئلة مفتوحة قديمة:** القسم ٨، ومنها سؤال صار له أثر عملي: هل يجوز أن يكون الشخص نفسه عضواً في فريق عميل وكليبراً؟
- **نتائج الاختبارات عند التوقف:** القسم ٥. اختبارات GitHub ناجحة على كل ما دُفع من الوحدة ٥.
- **أوراق العمل** محفوظة في `docs/build/` ليُستأنف العمل من GitHub وحده: الملاحظات الأمنية، الخطوات التالية، وملفات التشغيل الجاهزة.

## 1. Where the project stands

| Item | State |
|---|---|
| Phase | 4 — implementation, module by module (`docs/specs/IMPLEMENTATION-ROADMAP.md`) |
| Modules 1–3 | Approved (22 and 23 Dec 2026) |
| **Module 4 — campaigns** | **Closed by its gate on 23 Dec 2026; not yet approved by the owner.** Report: `docs/reports/MODULE-04-REPORT.md` |
| **Module 5 — clip review** | **In progress, paused at the owner's request.** Built, verified and pushed: the database (both halves), the server layer, the shared components. Not built yet: the screens, the integration with the browser journey, the report. **Three security findings on the database are open** (§5; `docs/build/m5/security-db-findings.md`). Exact next steps: §9 and `docs/build/m5/next-steps.md` |
| Modules 6–12 | Not started. Module 6 has a draft plan on paper (`docs/build/m6/`), not yet checked by the lead; no code |
| Branch | `claude/sharp-newton-sby8nt` (the only branch to push to; no pull request unless asked) |
| Commits of Module 4 | `a158eb1` database · `43f2173` and `5459d3a` server layer · `728d341` shared components · `9eed33a` agency campaign pages · `e831264` client, clipper and people pages · `03317dd` integration · `4d9147d` stack tests · `f7df13a` and `ba7469d` browser journeys, report and documents · `d30af2b` security fixes and close · `3799512` a browser-test fix (waiting for sign-out) |
| Commits of Module 5 so far | `a2fe17d` database, first half · `76879f0` database, second half · `029fc52` server layer, pure part · `fa3c73d` actions, loaders and shared components · the commit that carries this checkpoint (papers only) |

Module 4 scope (roadmap §3): create a draft and upload raw content, by the client or by the agency on the client's behalf · the whole lifecycle (BR-2) and instruction versions · client management in the admin panel · a clipper joining a campaign and accepting its terms. Gate: BR-2 and BR-8 tests, and the first part of journey ر١.

## 2. Module 4 — what exists

### Database (`platform/supabase/migrations/20261222001400` … `001700`)
Every write goes through a `cmd_*` function that checks the caller itself; signed-in users have SELECT only. The contract is the migrations themselves and the generated `lib/supabase/database.types.ts`.

- **Content and uploads (0014).** A content item is an uploaded file or an external link. Private bucket `campaign-assets`; accepted types MP4, QuickTime, JPEG, PNG, WebP, PDF. A file can be stored **only at a path prepared for that person a short time before** (upload ticket), the bucket's size limit and type list follow the settings, and the number of items per campaign is a setting (`campaign_content_max_items`, default 50). The server must attest the real type and size before a file is registered, and a path is registered **once, ever** (registering consumes the ticket; so does giving the path back). **Nobody signed in reads the bucket**: `cmd_file_open` decides and records every opening, and only then does the server sign a download link. A campaign file belongs to the client: its uploader reads it only while still on the client's active team. `upload_rules()` lets a form state the limits first. A server-only reader lists stray objects for clean-up.
- **Lifecycle (0015).** The table itself refuses any status change that is not an arrow of BR-2. Commands for draft, submit, return, terms, instruction versions, approve, activate, pause, resume, pause request, complete, cancel, settle; join, leave, remove participant. Terms accept an optional audience condition; approval refreshes the snapshot of the current instructions version. `campaign_timeline` tells who did what (draft, content, terms, instructions, pause requests, funding, removals) with the actor's name and side — the basis of journey ر٥.
- **Clients, clippers, simulated funding (0016).** Create, edit, suspend a client; decide clipper applications, suspend, reinstate; record and confirm **simulated** funding (D7), exactly once per campaign; VAT not computed while its base is undecided.
- **Changes to earlier modules' objects and the grant block (0017).** `session_context()` reports suspended client accounts; a removed clipper can read why; the audit log records the actor's side.

### Application (`platform/`)
- **Server layer.** `lib/errors.ts` (the commands' error codes with a sentence in both languages), `lib/validation/campaigns.ts` (amounts typed in riyals and stored in halalas — a typed amount is never guessed: a comma or a space is accepted only as thousands grouping, a fraction only after a dot; a chosen day is a Riyadh day), `lib/campaigns/` (server actions, loaders, `offers.ts`: what each role is offered in each campaign state — pages ask it, the database decides in the end), `lib/auth/` guards, `lib/panel/nav.ts`, and `lib/panel/metadata.ts` (each dashboard page's browser-tab title, which names nothing to a person who may not open the section).
- **Files.** The browser sends a file straight to private storage at an address the server signed for that person; the server then reads the file's first bytes and real size, refuses anything whose bytes do not match its stored type, and only then registers it. Downloads go through `GET /api/files/[id]`: the database decides and records the opening under the person's own session, the server then signs a 60-second address for the path the database answered, and the answer is a redirect to it, never cached and with no referrer. The secret key is used only by named functions in `lib/supabase/system.ts`, each bound to the campaign bucket and a checked path.
- **Shared components** in `components/campaigns/` (status chips, terms list, instructions view, uploader and link form, content list, activity list, amount with its "simulated" mark, pager, filters, reason dialog, command button, day and number fields, period, section menu …), each shown in `/dev/components`.
- **Client pages:** `/brand/campaigns` (current, past, all), `/brand/campaigns/new`, `/brand/campaigns/[id]` — the request and its content, sending for review with the list of what is missing, the agreed terms and instructions, the funding block for members who may see billing, asking for a pause, cancelling with a reason before the campaign starts.
- **Agency pages:** `/admin/campaigns`, `/new`, `/[id]` — create on a client's behalf, return, terms, instruction versions, approve, record and confirm **simulated** funding, activate, pause, resume, answer a pause request, complete, cancel, settle, manage content, remove a clipper, read who did what. `/admin/clients`, `/admin/clients/[id]` — add and edit a client, its team and campaigns, put on hold, reactivate. `/admin/clippers` (minimal) — decide applications, suspend, reinstate.
- **Clipper pages:** `/clipper/campaigns` and `/clipper/campaigns/[id]` — what a clip earns and its limits, the instructions, joining by accepting the current version, accepting a newer one, the content made available after joining, leaving. No budget amount, fee or other clipper is shown.
- Every amount carries the «محاكاة» / "Simulated" mark, and VAT is a sentence, not a figure, while its base is undecided.
- Texts: 1,948 keys in each language, all drafts.

## 3. Module 4 — closed

Every slice of the module is done and pushed: database, server layer, shared components, the screens of the three dashboards, the integration step, the stack tests (`tests/stack/campaign-commands`, `campaign-refusals`, `upload-path`), the browser journeys (`tests/e2e/campaigns.spec.ts`: journey ر١ first part in 18 steps and a client cancelling an approved, funded campaign; `campaigns-behalf.spec.ts`: journey ر٥ in 10 steps), the quality checks for the new pages, and the report with the documents.

Under D13 the four-angle independent review that was planned became **one security-and-money pass** over the server layer (the upload path, the secret key, who may do and read what, the amounts). It found four real defects, one critical; all four were fixed with tests before the close (§5 and the report). Business rules, interface and test quality were not reviewed by anyone but the engineers who built them and the lead.

The module's working papers were removed from `docs/build/` at the close; the report replaces them.

## 4. Module 5 — in progress

- Plan: `docs/build/m5/brief.md` (written by reading, before the database existed: where it differs from the tree or from the database contract, those win) and `docs/build/m5/lead-notes.md` (the provisional decisions, and in its last section the lean build that outranks the brief's Parts E and F). Requirements map: `docs/build/m5/ground.md`.
- **Done so far: the database, both halves.** **D0a** — migration `20261222001800_clip_submission.sql`: the reader of clip addresses for the five platforms, the duplicate rule, submission, social accounts and their manual check. **D0b** — migration `20261222001900_clip_review.sql`: start of review (a soft claim), the three decisions with reason codes, the fix window and resubmission, the client's optional opinion, the expiry task, and the readers for the three sides. 65 new database tests (969 in all); the two-session tests prove that equivalent links leave one clip, two reviewers leave one decision, and an expiry against a resubmission has one winner. `npm run verify` passes; stack 1,739. The exact contract: `docs/build/m5/d0-contract.md`.
- **F1a** — the pure part of the server layer: 15 new refusal codes with their sentences in both languages, the input rules for clips and social accounts, the hints on a pasted link (they give the database's answer on every row of the shared list of 150 forms), the vocabulary of clip and account states and what each side is offered. 192 new unit tests (723 in all); `npm run verify` passes. The agency menu gains "Accounts" (not built yet) and shows the review queue to the campaign manager too.
- **F1b ‖ F2** — the nine clip and account actions and the loaders (each action: input checked, attempts counted for submission, one command under the person's own session), the expiry run joined to the periodic work, a test world that makes clips in every state through the real commands, and the shared clip components (state chips, the external link, the decision dialog, the history of rounds, time left) shown in `/dev/components`. `npm run verify` passes: 753 unit tests, 969 database tests, build.
- **State at the pause.** Done, each verified, committed and pushed: **D0a** → **D0b** → **F1a** → **F1b ‖ F2**. Then one reader made the **security read of the database** (review only, on its own copy): three findings, none fixed yet (§5). **Not done:** the fix of those findings (slice S-db), the screens **U1–U4** (the clipper's clips; the agency's review queue and clip page; social accounts on both sides; the client's clips), **IT** (integration, the gate journey `tests/e2e/clips.spec.ts`, the quality checks, both gates), **R1** (the report and the documents), the security read of the application layer, and the close. Until the screens exist, the new menu entries open the "not built yet" page and nothing in the application can submit or review a clip.
- The order from here, the launch files prepared for it and what to carry into the report: `docs/build/m5/next-steps.md` and `docs/build/m5/launch/`.
- The lean rules every slice follows: `docs/build/pipeline/lean-rules.md`.

## 5. Test results at this checkpoint

### At the pause — Module 5 in progress (tree of `fa3c73d`)

Run by the lead on 23 December 2026 after each slice, in `platform/`.

| Check | Command | Result |
|---|---|---|
| Types, lint, conventions, unit tests, database tests, production build | `npm run verify` | Exit 0 — 2,088 message keys in both languages; unit 753 of 753 (38 files); database 969 of 969 (10 files); build passes |
| Real local auth, Data API and storage | `npm run test:stack` | 1,739 of 1,739 — last run on the tree of `76879f0` by the engineer of the database's second half. **Not run again** after the three application slices, which add no stack test; CI's `stack` job runs it on every push |
| Browser suite | `npm run test:e2e` | Not run locally as a whole since the sign-out fix (the four sign-in files then passed, 25 tests). CI's `stack` job runs the whole suite on every push (next line). No browser test of Module 5 exists yet: its screens are not built |
| GitHub CI | on every push under `platform/` | `a2fe17d`, `76879f0`, `029fc52`: `verify`, `stack` and Cloudflare Pages green. `fa3c73d` (the newest commit that touches `platform/`): `verify`, `stack` and Cloudflare Pages green |

**Security read of Module 5's database (one reader, review only, probes on a private database).** It read both migrations and what they call, and probed as each kind of person. It found the grants, the hidden columns, the address reader (ports, user names before the host, look-alike characters, schemes, tracking parameters), the submission and account commands, the review commands and the readers sound, and it reported **three findings, all open at this pause** — none is fixed, and they are the first thing to fix (§9):

1. **Major — the client's opinion can be written by a person with a stake on the other side.** `cmd_clip_client_review` asks only whether the caller is a member of the client with the permission. A member who is also a clipper in that campaign can give "the client's opinion" on their own clip and on a competitor's; an agency reviewer who is also a member of the client can write both the client's opinion and the agency's decision. Proven with the real commands.
2. **Major, latent — `clip_detail` gives the clipper the note of every agency-side review row.** No command writes a suspension row today; Module 6 will, with a required internal note, and the clipper under investigation would then read it. Proven with a row written by hand.
3. **Major, not verified against the platform — a YouTube id is accepted with any last character.** The id's encoding allows only 16 last characters; the others may be served as aliases of a real id, so one video could be submitted under up to four keys and break the duplicate rule (BR-3.2). What the database does is proven; what the platform does is not (no outside call was made). The same question is open for Instagram codes and Snapchat ids.

A fourth point is a hand-off, not a defect of Module 5: when Module 6 starts writing view readings, clippers and clients must not be able to read who recorded a reading. The lead's rulings on all four are at the end of `docs/build/m5/security-db-findings.md`; the reader's probe scripts are in `docs/build/m5/review/`.

What this read did **not** reach: it made no concurrency probe of its own (it relied on the module's two-session tests); it called the database as the API role but not through the Data API itself; it did not read `internal.campaign_for_manager`; it only skimmed the commands that suspend a clipper or a client; it could not check how the platforms treat id aliases. **The application layer of Module 5 has not had its security read yet** (planned beside the integration slice).

What else is not covered at this pause: the actions and loaders of Module 5 have not run inside the application (no page uses them yet; one script ran them against the local services as the right and the wrong person); the limit on submission attempts was not filled against the real services; the scheduled expiry job was confirmed to exist exactly once but not observed firing; the shared components were looked at in the gallery only (Arabic at 390, English at 1440) by an automated engineer agent, not by a human.

### Module 4's final tree (unchanged since its close)

Run locally on 23 December 2026 on the final tree of Module 4 (the closing commit), after the security fixes, by the engineer who made the fixes. Before the fixes both gates had passed twice on `ba7469d` (the journeys' engineer and the lead: 497 unit, 901 database, 1,725 stack, 61 browser).

| Check | Command (in `platform/`) | Result |
|---|---|---|
| Types, lint | `npm run typecheck`, `npm run lint` | Pass |
| Conventions | `npm run check:conventions` | Pass — 1,948 message keys in both languages |
| Unit tests | `npm run test` | 531 of 531 |
| Database tests | `npm run test:db` | 904 of 904 |
| Production build | `npm run build` | Pass |
| Real local auth, Data API and storage | `npm run test:stack` | 1,727 of 1,727 (144 are Module 4's: commands 59, refusals per role 60, upload path 25) |
| Browser suite on the production build | `npm run test:e2e` | 61 passed, 6 skipped (the reference screenshots, which run only on request) |
| GitHub CI | on every push under `platform/` | `03317dd`, `4d9147d` and `ba7469d`: `verify`, `stack` and Cloudflare Pages green. `d30af2b` (Module 4's closing commit): `verify` and Cloudflare Pages green; **`stack` failed on one browser test of Module 2** (`mfa.spec.ts`, two-step verification): the test navigated right after clicking sign-out, and on the CI machine the navigation overtook the sign-out. The fault was in the test, not in the product (the same test file passed on every earlier commit and locally). The tests now wait for the sign-in page after signing out (`signOut` in `tests/e2e/fixtures.ts`), and the step that used to depend on that race now asks for a private page on purpose; the result of the commit that carries this fix is in the line below |
| GitHub CI after the fix | `a2fe17d` (the sign-out fix `3799512` and Module 5's first database slice) | `verify`, `stack` and Cloudflare Pages green |

**Security-and-money pass (one reader, the server layer of Module 4).** One reader read the upload and download path, the secret-key functions, the server actions and the money fields, with probes on a private database. It found **four real defects, all fixed before the module closed, each with a test that failed before the fix and passes after it**: (1) critical — whoever uploaded a campaign file could still open it after leaving the client's team or while the client was on hold (`files_read`, `cmd_file_open`): a campaign file now belongs to the client, not to the uploader; (2) major — `lib/money.ts` dropped every comma, so `1,5` was read as 15.00 SAR and a fee of `2,5` as 25 percent: a comma or a space is now accepted only as well-formed thousands grouping and anything else is refused with a sentence that says how to write a fraction; (3) major — between removing an item and deleting its object the same path could be registered again: `cmd_campaign_add_asset` now requires and consumes the caller's upload ticket, so a path is registered once, ever; (4) major — the storage read policy let anyone who could see a file's row fetch the object directly with no `file.opened` record: the policy is gone, nobody signed in reads the bucket, and the server signs the 60-second link (`signDownload` in `lib/supabase/system.ts`) only after `cmd_file_open` has agreed and written the record. All money in this module is simulated; nothing real was affected. The gates above were run after the fixes by the engineer who made them. **The pass was bounded and did not reach:** the uploader, draft, join and reason-dialog components; the agency's client and clipper pages; the join, leave and remove-participant commands, the campaign timeline and `session_context`; the tests themselves. Minor points it noted and that were left as they are: no attempt limit on attaching an upload although each attach makes one secret-key read; `GET /api/files/<id>` writes its record even when reached by a cross-site navigation; the funding card's "simulated" mark follows the ledger's current mode rather than a flag on each transaction (Module 9 must carry the flag per transaction).

What these results do **not** cover:
- Under D13 nobody reviewed business rules, interface or test quality independently; only the security-and-money pass above was made.
- No human has looked at the new pages. The page walk as twelve roles and the screenshots were examined by automated engineer agents.
- No list was paged in a browser with more than one page of rows, and the fully empty state was seen only on some lists; both are covered by unit tests.
- Uploads tried in a browser: MP4, PNG and PDF, and one disguised file refused. Not every accepted type, nothing above 50 MiB (the local stack's cap; the video limit setting is 1,024 MB), no browser other than Chromium, nothing against a hosted project.
- No test waits for a download link's 60 seconds to pass and tries it again (TEST-PLAN §4).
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

**Module 5 — taken while its database was built**
59. The accepted forms of a clip address were written from knowledge of the five platforms, not checked online (the list is `platform/supabase/tests/clip-links.ts`, 150 forms). An address that is not in an accepted form is refused with its reason, never repaired; a reason code is compared exactly as sent.
60. Nobody outside the agency can read who checked a social account or who opened a clip for review, not even as an id in the table (column-level grants; stricter than Module 1's matrix).
61. A decision on a clip that nobody opened is recorded as passing through "in review", because BR-3 draws no direct arrow from "submitted" to a decision.
62. Starting values, all editable settings: 10 accounts per clipper; 10 account additions a day; 120 submission attempts an hour.
63. One handle rule for the five platforms: 2 to 60 letters, digits, dot, underscore, hyphen.
64. A direct caller can learn whether a link was already submitted (never by whom); attempts are limited in the application only.
65. The client has a list of its clips but no page for a single clip, and never reads the note written to the clipper, only the decision and the reason code. A note written with an acceptance is shown to the clipper like every agency note.
66. A client's members can still read the internal ids of a clip's clipper and account directly from the clips table (Module 1's grant); the ids resolve to nothing a client can read.
67. An expired clip is rejected with reason R6 and R6's label as its note; R6 cannot be switched off or change kind, and a reason a decision already carries cannot change kind. The reason list is managed by the campaign manager and the owner through a command; its screen belongs to the settings of Module 8.
68. The expiry task runs every 5 minutes where the scheduler exists; a resubmission after the deadline is refused even if the task has not run yet. The claim of a person who later left the agency still shows on a clip they opened.
69. Notification titles for accepted, needs-a-change, rejected and expired clips are drafts in both languages.
70. The consent text for linking a social account is a draft (version `draft-2026-12`, marked as draft wording on the screen) and needs legal review before launch. The words for clip states, account states and refusals are provisional in both languages.
71. Refused attempts to add a social account are not limited, only accepted ones (10 a day): an approved clipper could test many names and learn which are already linked. The names are public; an attempt limit would need a new setting.
72. In a clip's history the client's word reads as an opinion ("the client would accept / would reject"), never as a decision, and an expired clip reads "fix time ran out" under "the system" without repeating the reason.
73. **Ruling taken, fix not applied yet** (security finding 1): the client's opinion is refused to agency staff, even when they are also members of the client, and to a clipper with a stake in that campaign (a clip or a participation in it). Joining a campaign of one's own client stays allowed until the owner answers the open question in §8.
74. **Ruling taken, fix not applied yet** (security finding 3): a YouTube id must end in one of the 16 characters its encoding allows; any other is refused, never repaired. This comes from knowledge of the encoding, not from a check against the platform.

**Module 6 — planned only.** Its planning pass proposes nineteen provisional decisions (P1–P19: one rounding point, the reserve while a clip is under review, one hold per accrual, the reversal's order of sources, who records and who approves a reading, where proofs live and who opens them, and others). They are in `docs/build/m6/plan-result.json` and Part A.2 of `docs/build/m6/brief.md`, not yet checked by the lead, and will be listed here when the module's database is built.

**Working method**
39. The working papers of the module in progress are kept in `docs/build/` so that work can resume from GitHub. A module's folder is removed when the module closes.
40. A module's own migrations may be corrected in place until its report is committed; migrations of closed modules are never edited (developer guide).
53. **How D13 is applied** (the team's reading of the owner's instruction, not a decision of the owner): one planning pass per module; one security-and-money pass instead of several review angles (a second reader on the money path for Modules 6 and 9); no test layer that proves again what the database tests prove; no reference screenshots; each gate run once per stage. The rules every slice follows are in `docs/build/pipeline/lean-rules.md`; what a module left out is named in its report.
54. Module 5: the database is built in two halves (two migrations); review rows (`clip_reviews`) are read directly by agency staff only, and clippers and clients read them through readers that carry no reviewer identity — this narrows what Module 1's access matrix allowed. The module's other provisional decisions are in `docs/build/m5/lead-notes.md`.
55. A campaign file belongs to the client, not to the person who uploaded it: someone removed from the client's team, or whose client is on hold, can no longer open files they sent; agency staff always can.
56. Nobody signed in can fetch a campaign file from storage directly; every download goes through the server, which first records who opened the file.
57. The fraction of an amount is written with a dot. A comma or a space is accepted only as thousands grouping (`1,240.50`, `1 240.50`); `1,5` or `5000,50` is refused with a sentence that says how to write it (12 provisional sentences per language).
58. A prepared upload path whose file never arrives is remembered for one day after its time ran out (it was two hours), so that a very slow upload can still be attached; it stops counting against the campaign's limit after two hours, as before. A storage path is used once: after an item is removed, the same address can never be registered again.

## 7. Known limits found so far (to be confirmed in the module report)

- Hosting: the project-wide upload limit of a hosted storage service must be at least the largest configured limit (1,024 MB for video). This may need a paid plan; **not confirmed, nothing chosen or spent**.
- Money recorded against one campaign of a client can fund another campaign of the same client, because confirmation checks the client's funding balance. Correcting a funding record is Module 9.
- After a file is removed, its signed upload address stays alive for up to 2 hours and can still store an object at that path; nothing can be registered there any more, the object counts against the campaign's limit until it is swept after 6 hours.
- No attempt limit on attaching an upload, although each attach makes one secret-key read of storage. `GET /api/files/<id>` writes its opening record even when reached by a cross-site navigation. The funding card's "simulated" mark follows the ledger's current mode rather than a flag on each transaction: Module 9 must carry the flag per transaction.
- No rate limit on actions other than uploads (creating drafts, links, clients, decisions).
- The list of pending clipper applications stops at 200 rows.
- The sign-in, sign-up, password and two-step pages keep the plain browser title "Clip Mode".
- Statements in the approved specifications that disagree with the code and were left as they are (the specifications are the owner's): API-SPECIFICATION §1 names `lib/services/commands` and §2 says every command that changes money or state accepts an idempotency key (in Module 4 only the funding record takes one; the other commands are guarded by the campaign's state); DATABASE-SCHEMA shows the rewards budget and the fee as required although they are empty until terms are set; several specification files still say "awaiting approval" although D11 approved them; BR-2.1 asks for a raw file while a link is also accepted (decision 1).
- Later modules: notifications to participants and the client for several events (10), invoices at funding and refund of the remainder (9), settings screen (8), ban and reassigning a manager (8), top-up or extension of a running campaign, virus scanning.

- **Module 5, open at the pause:** the three security findings of §5 are not fixed. Noted by the same reader, not counted as findings: a client's members can also read `link_named_account`, `review_started_at`, `resubmission_count` and `fix_deadline` directly from the clips table (the same class as decision 66); a claim on a handle whose check is pending never lapses, and a refused holder may ask for a check again at once, so a squatter keeps a handle until the agency suspends them; the client's opinion can be rewritten without limit, each time adding rows; a note made only of line breaks passes the "reason required" check, because the text cleaner trims spaces only.
- **Module 5, address forms:** whether Instagram and Snapchat serve the same clip under more than one code is not known; check the platforms by hand before real rewards depend on the duplicate rule. The accepted forms of all five platforms were written from knowledge, not checked online (decision 59).
- `docs/specs/SECURITY-PLAN.md` §3.6 has no line yet for the new secret-key function `runDueClips` (it closes clips whose time to fix ran out; the system's act, no person's); the report slice adds it.

## 8. Questions still open from earlier reports

- A staging Supabase project and a mail provider, or continue locally for now.
- Making the repository private.
- May one person be both a member of a client and a clipper (currently allowed). It now has a practical effect: security finding 1 of Module 5 (§5) is what that allows today; the ruling in decision 73 closes the opinion, not the joining.
- Minimum clipper age (setting defaults to 18) and the legal review of the terms and privacy texts.
- Approval of the site copy, contact details and commercial registration number.
- Logo colour and which digits to display.
- Whether the «Cloudflare Pages» check that deploys a public preview of the repository is intended.
- Prices, commissions, payment provider, launch platforms, referral programme, VAT base (`docs/phase-1/05-OPEN-QUESTIONS-AND-DECISIONS.md`).

## 9. Exact next step

Nothing is running and nothing is half-written: every stage listed as done in §4 is committed and pushed, and the tree is clean. Resume in this order.

1. **Bring the environment back** (§10) and restore the build's scratch folder from `docs/build/` (the commands are in `docs/build/README.md`, "Restoring the scratch folder").
2. **Module 5 — fix the three database findings and build the screens, together:** one launch of `docs/build/pipeline/module-build.js` with `docs/build/m5/launch/args-m5-sdb-u.json` (slice S-db fixes the findings, each with a test that fails first; slices U1–U4 build the screens). Read `docs/build/m5/security-db-findings.md` with its rulings first. Safer and slower: S-db alone, then U1–U4.
3. **Verify that stage by hand:** `npx supabase db reset`, `npm run db:types` (expect no change), `npm run verify`, `npm run test:stack`; read the diffs of the fixes; commit; push.
4. **IT ‖ R1 ‖ the security read of the application layer:** `module-build.js` with `launch/args-m5-it-r1.json`, and beside it `module-review.js` with `launch/args-m5-review-secapp.json` (review only).
5. **Fix once** what that read finds (each fix with a test that fails first), then both gates: `npm run verify` and `LC_ALL=C.UTF-8 npm run verify:stack`.
6. **Close Module 5:** fill the report's two placeholders in `docs/reports/MODULE-05-REPORT.md` (gate results, security pass), update this file and `CLAUDE.md` §7, remove `docs/build/m5`, commit, push, check CI.
7. **Module 6** (views and rewards, the most sensitive): read the draft brief in `docs/build/m6/` against Module 5's final database and correct it (`docs/build/m6/lead-notes.md` says what to check); then its eleven slices in order — the database in three steps, one after the other, with the whole calculation table, the property tests and the concurrency and idempotency tests; two security readers on the money path before its gate.
8. Modules 7 to 12 in the roadmap's order, the same way. Still in force: no real payments, no real platform or provider connection, no deployment, no paid tools (`CLAUDE.md` §3).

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
- The working papers and the orchestration scripts are in `docs/build/` (see its README). The scripts read their papers from a scratch folder outside the repository; `docs/build/README.md` gives the commands that rebuild it, and the prepared launch files are in `docs/build/m5/launch/`.
