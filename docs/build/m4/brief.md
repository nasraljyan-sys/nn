# Module 4 (campaigns) — build brief for the application layer

Status: reviewed on 23 December 2026 and ready to build. Every database command, reader, argument, return key and error code named here was compared with the migrations (`supabase/migrations/20261222001400_campaign_content.sql`, `…001500_campaign_lifecycle.sql`, `…001600_clients_clippers_funding.sql`, `…001700_campaign_screens.sql`) and with `d0-contract.md`; the code wins, then the contract. The brief was written and reviewed by reading; the one thing executed for it is the reviewer's probe of the storage service on the local stack (B.5). What has still to be observed on a running system is listed under Open risks (1). An engineer who finds a difference between this brief and the code follows the code and says so in the report.

How to read: every engineer reads **Part A** and **the section of their own slice**, then builds without asking the others. Names in Parts B and C (files, functions, schemas, props, text keys) are contracts: use them exactly. If something you need is missing, build it inside your own files and say so in your report; never edit a file of another slice.

References: `ui-kit §n`, `db-api §n`, `req §n`, `lead-notes` are the files in `<scratch>/m4/`; `DG` is `platform/docs/DEVELOPER-GUIDE.md` (read it first). All paths below are relative to `platform/`.

# Part A — common to every slice

## A.1 Scope

| Route | Slice | Guard (shows the page; the database decides every action) |
|---|---|---|
| `/brand/campaigns` | U1 | `requireBrand` |
| `/brand/campaigns/new` | U1 | `requireBrand(path, 'request_campaign')` |
| `/brand/campaigns/[id]` | U1 | `requireBrand` |
| `/admin/clients`, `/admin/clients/[id]` | U2 | `requireAgency(path, ['campaign_manager'])` |
| `/admin/clippers` | U2 | `requireAgency(path, ['community', 'campaign_manager'])` |
| `/admin/campaigns` | U3a | `requireAgency(path, ['campaign_manager', 'finance'])` |
| `/admin/campaigns/new` | U3a | `requireAgency(path, ['campaign_manager'])` |
| `/admin/campaigns/[id]` | U3a (three sections come from U3b) | `requireAgency(path, ['campaign_manager', 'finance'])` |
| `/clipper/campaigns`, `/clipper/campaigns/[id]` | U4 | `requireClipper` (the page handles the clipper's standing) |
| `GET /api/files/[id]` | F1 | any signed-in person; `cmd_file_open` decides |

No other route, no sub-pages: a campaign page is one page with sections and in-page anchors. Every screen works in Arabic and English, at 360 px and at 1440 px. An `[id]` that is not a uuid is a not-found before any query runs (`isUuid`, B.2).

**Not built in this module.** Where a page would naturally show one of these, it shows at most one honest line (`LaterNote`, C-20) and nothing that looks finished (ui-kit §8.24): clips; views; rewards and earnings; invoices; the closing report; paying out the refundable balance; the notifications inbox (the database writes the rows, no screen reads them); support; the settings screen; clipper detail and ban; top-up or extension of a running campaign; correcting a funding record; a client switcher; choosing `managed_by`; scanning files for malware (`files.scan_status` stays `pending`: never write a sentence that implies a file was checked for viruses).

## A.2 Decisions

**Settled by the lead (do not reopen).**

| # | Decision |
|---|---|
| S1 | Guards only decide what is shown. Every command checks the caller again in the database; a screen never relies on a hidden button (ui-kit §8.19). |
| S2 | `/admin/campaigns/[id]` is the agency's single workplace for one campaign; finance uses the same page. |
| S3 | A clipper is never shown a budget amount, the fee, or any of: `fee_amount`, `fee_model`, `rewards_budget`, `requested_budget`, `review_reserve_pct`, `status_reason`, `managed_by`, `created_by`, `org_id`. The remaining budget is a percentage bar only. Clipper pages read only `clipper_campaigns`, `clipper_campaign_terms`, their own `campaign_participants` rows, and visible content. |
| S4 | Commercial terms: every key is sent every time and nothing commercial is pre-filled the first time (a saved value is shown again when the form is reopened). |
| S5 | Lists: newest first, 50 per page, previous/next links with `?page=`, filters as links in the address, no list state in the browser. |
| S6 | A person picks days. A day is a Riyadh day: a start is 00:00:00 +03:00, an end is 23:59:59 +03:00. Conversion happens on the server (`lib/dates.ts`). |
| S7 | Uploads: one request per file with progress, limits shown before the first attempt, a link offered beside the uploader, files are only ever downloaded (no `img`, `video` or `iframe` of uploaded content anywhere). |
| S8 | Errors: the screen shows only the sentence of an error code (B.1). Database text never reaches a screen. The three list codes show their items one by one. |
| S9 | Funding in this module is simulated: the `SimulatedChip` stands beside every funding amount, and the VAT line says plainly when VAT was not calculated. |
| S10 | The secret key is used only through named functions in `lib/supabase/system.ts` (DG). |
| S11 | `banned` is shown as a state where it exists and is never offered as an action. |
| S12 | Shared vocabulary lives in the text section `campaigns` (F1); shared component labels in `campaignParts` (F2); each screen slice has its own section file(s). |

**PROVISIONAL — taken to keep the work moving; R1 lists them for the owner in `PROGRESS.md`; none is an approved decision.**

| # | Provisional decision | From |
|---|---|---|
| P1 | Content may be an external link, not only a file. | PROGRESS §5.1 |
| P2 | The browser uploads directly to private storage with a one-time signed address; the server inspects the file before it is registered; `connect-src` gains exactly the Supabase origin. | PROGRESS §5.2 |
| P3 | Simulated funding (record, confirm) is built now. | PROGRESS §5.3 |
| P4 | VAT is not computed in simulation while the base is undecided, and the screen says so. | PROGRESS §5.4 |
| P5 | Deciding clipper applications, suspending and reinstating are built now, minimal. | PROGRESS §5.5 |
| P6 | A campaign is funded and settled once, keyed by itself; recording a payment carries a caller key. | PROGRESS §5.6 |
| P7 | Cancelling a running campaign (agency owner only): fees stay, earned stays, the remainder returns at a later settlement; the status stays `cancelled`. | PROGRESS §5.7 |
| P8 | A chosen day is a Riyadh day. | PROGRESS §5.8 |
| P9 | Any member of a client reads its campaigns' budget and agreed fee; `view_billing` guards the funding block only. | lead |
| P10 | Instructions are plain text shown with their line breaks; no formatting. | lead |
| P11 | A client sees how many clippers joined, never who. | lead |
| P12 | A person in two clients acts for the first one; a switcher comes with Module 7. | lead |
| P13 | A client edits its own organisation details in Module 7. | lead |
| P14 | Inquiries are turned into clients by hand (a link from the clients page to `/admin/requests`, no conversion button). | lead |
| P15 | The client's page offers cancelling only before approval (`draft`, `in_review`), to the owner or a member with `request_campaign`; the agency's page offers it to the campaign manager up to `approved`. The database, following BR-2.9, would also accept the client's own cancellation while `approved`; on the screens that step is the campaign manager's. | lead |
| P16 | Tones for the three states the design system does not name: `approved` → info, `paused` → wait, `completed` → mute. | this brief |
| P17 | The periodic work (complete due campaigns, sweep stale uploads) is triggered by the two agency campaign pages, at most once every 5 minutes per server process, until a scheduler exists. | this brief |
| P18 | A stale upload is a stored object with no `files` row older than 6 hours (the database's reader defaults to one day and never lists anything younger than one hour; a signed upload address is honoured for about two hours). | this brief |
| P19 | A member whose only client is suspended is sent to `/account/suspended`, which gains an organisation variant. | this brief |
| P20 | The screens offer less than the database allows: remove a participant and leave only while `active` or `paused`; show/hide content only while the campaign takes content; payment method `simulated` only; no `provider_ref`; a suspended clipper is offered nothing, not even leaving. | this brief |
| P21 | A file whose bytes are of another type than the one it was stored as is refused, even if both are accepted types. The comparison is with the type storage recorded at the upload, never with anything the browser says afterwards (B.5). | this brief |
| P22 | The stage of each page (D-sections) and the derived funding states (`none`, `awaiting`, `partial`, `ready`, `funded`). | this brief |
| P23 | `category` stays free text; there is no category filter. | this brief |

## A.3 Personas, and what each may do in each state

| Id | Persona | In the database | In browser tests |
|---|---|---|---|
| AO | agency owner | role `agency_owner`, second factor | `agencyOwner(page)` |
| CM | campaign manager | `campaign_manager`, second factor | `agencyMember(page, ['campaign_manager'])` |
| FN | finance | `finance`, second factor | `agencyMember(page, ['finance'])` |
| CY | community | `community`, second factor | `agencyMember(page, ['community'])` |
| BO | client owner | `brand_owner` | `makeBrandOwner()` |
| BR | client member who may request | `brand_member` + `request_campaign` | `makeBrandMember(orgId, ['request_campaign'])` (T2 adds) |
| BM | client member, no permission | `brand_member` | `makeBrandMember(orgId, [])` |
| BB | client member who sees billing | `brand_member` + `view_billing` | `makeBrandMember(orgId, ['view_billing'])` |
| CL | approved clipper | `clipper_profiles.status = approved` | `makeClipper()` |
| CA / CS | applicant / suspended clipper | `applied` / `suspended` | `makeClipper('applied')` / T2 adds `'suspended'` |

AO passes every agency check. `reviewer` has no section in this module. BM and BB see what BO sees and are offered no action; only BO and BB see the funding block.

**State × role → actions offered, with the command behind each.** "Content+" = add a file (`cmd_campaign_prepare_upload` → storage → `cmd_campaign_add_asset`) or a link (`cmd_campaign_add_link`). The pure functions of `lib/campaigns/offers.ts` (B.4) implement this table; pages ask them and never re-derive it.

| State | CM, AO on `/admin/campaigns/[id]` | FN, AO (same page) | BO, BR on `/brand/campaigns/[id]` | CL on `/clipper/campaigns/[id]` |
|---|---|---|---|---|
| (none) | new campaign for a client → `cmd_campaign_create_draft` | – | new campaign → `cmd_campaign_create_draft` | – |
| `draft` | edit → `cmd_campaign_update_draft`; Content+; remove → `cmd_campaign_remove_asset`; show/hide → `cmd_campaign_set_asset_visibility`; send for review → `cmd_campaign_submit`; cancel (reason) → `cmd_campaign_cancel` | reads | edit; Content+; remove content; send for review; cancel (reason) — same commands | not visible |
| `in_review` | return (note) → `cmd_campaign_return`; set terms → `cmd_campaign_set_terms`; publish instructions (no price changes) → `cmd_campaign_publish_terms`; approve → `cmd_campaign_approve`; Content+, remove, show/hide; cancel | reads | Content+ (no removal); cancel (reason) | not visible |
| `approved` | publish a new instructions version (note required; may change `rate_per_1000`, `fixed_reward`, `min_views`, `clip_cap`, `clipper_cap`); activate → `cmd_campaign_activate`; Content+, remove, show/hide; cancel | record a simulated payment → `cmd_funding_record`; confirm funding → `cmd_funding_confirm` | Content+; funding block (BO, BB); cancelling is no longer offered here (P15) | not visible |
| `active` | pause (reason) → `cmd_campaign_pause`; answer a pause request: pause, or dismiss → `cmd_campaign_dismiss_pause_request`; complete → `cmd_campaign_complete`; publish a new version; Content+, remove, show/hide; remove a participant (reason) → `cmd_campaign_remove_participant`; **AO only:** cancel (reason) | reads funding | request a pause (reason) → `cmd_campaign_request_pause` (hidden while a request is pending); Content+ | join → `cmd_campaign_join(version shown)` while submissions are open; accept a new version → same command; leave → `cmd_campaign_leave`; download visible content once joined |
| `paused` | resume → `cmd_campaign_resume`; complete; publish a new version; Content+, remove, show/hide; remove a participant; **AO only:** cancel | reads funding | Content+ | participants only: accept a new version, leave, download; newcomers do not see it |
| `completed` | reads (participants listed, nothing offered) | settle → `cmd_campaign_settle` | reads | participants see it as ended; nothing offered |
| `cancelled` | reads | settle, only while `settled_at` is null and the campaign is still funded (it was cancelled while running) | reads, with the reason | not visible; a former participant gets the "no longer available" state |
| `settled` | reads | reads | reads | participants see it as ended |

Notes that cut across the table: activation is manual and needs confirmed funding, a start day that has arrived and an end day that has not passed; an `approved` campaign whose end day passed can only be cancelled. A pause request is three columns on the row (`pause_requested_at`, `pause_request_note`, `pause_requested_by`), not a state. "Submissions closed" is `submissions_closed_at` on a campaign that stays `active`. `status_reason` holds the reason of the last transition only; the lasting record is the activity list. A settled campaign refuses every change (`CAMPAIGN_LOCKED`). Content starts visible to clippers only when its kind is `raw` and it was added by the agency, or by the client while the campaign is `draft` or `in_review`; everything else starts hidden until the agency shows it.

**Where each rule is reached** (I1 and T2 check against this list; "later" needs data of a later module and is exercised, if at all, by SQL in T1).

| Rule | Screen and control |
|---|---|
| BR-2.1 | U1 section 5 and U3a row 4: send for review — the client, or the campaign manager on its behalf |
| BR-2.2 | U3a row 4: return with a note; U1 section 2 shows it |
| BR-2.3 | U3b terms and instructions, then U3a row 7: approve |
| BR-2.4 | U3b funding (finance records and confirms), then U3a row 9: activate |
| BR-2.5, 2.6, 2.11 | U3a row 9: pause, resume · U1 section 9: request a pause · U3a row 3: answer it |
| BR-2.7 | U3a row 9: complete by hand · at the end day by `runDueCampaigns` (P17) · "budget used up": later |
| BR-2.8 | U3b funding: settle (its four blockers: later) |
| BR-2.9, 2.10 | U1 section 9 (before approval) and U3a row 9: cancel · a running campaign: the agency owner only |
| BR-2.12 | U3b instructions, `mode="next"` |
| BR-2.13 | U4 view `closed` and the card's chip when `submissions_closed_at` is set; the closing itself: later |
| BR-2.14 | `ActivityList` on U1 and U3a |
| BR-8.1 | U2 applications · U4 standing notice; the view lists nothing to an applicant |
| BR-8.2 | U4 join card: the version shown is the version recorded |
| BR-8.3 | U4 `ClipperTermsList` and `PercentBar`; never the fee or a budget amount (S3) |
| BR-8.4 | U2 suspend and reinstate; a suspended clipper is offered nothing (submitting and withdrawing: later) |
| BR-8.5 | nothing to build: no leaderboard or referral screen exists |

## A.4 Vocabulary and tone map

Say the same thing with the same word in all three panels. Keys are in the `campaigns` section; the Arabic adjectives agree with «حملة».

| Database value | Key | Arabic | English | Tone |
|---|---|---|---|---|
| `draft` | `campaigns.status.draft` | مسودة | Draft | info |
| `in_review` | `campaigns.status.in_review` | قيد المراجعة | In review | wait |
| `approved` | `campaigns.status.approved` | معتمدة | Approved | info (P16) |
| `active` | `campaigns.status.active` | نشطة | Active | ok |
| `paused` | `campaigns.status.paused` | متوقفة مؤقتاً | Paused | wait (P16) |
| `completed` | `campaigns.status.completed` | مكتملة | Completed | mute (P16) |
| `cancelled` | `campaigns.status.cancelled` | ملغاة | Cancelled | no |
| `settled` | `campaigns.status.settled` | مسوّاة مالياً | Settled | mute |

| Group (key prefix) | Values → Arabic / English |
|---|---|
| `campaigns.pricing.` | `cpm` لكل ألف مشاهدة / Per 1,000 views · `fixed` مبلغ ثابت لكل مقطع / Fixed amount per clip · `hybrid` ثابت مع مبلغ لكل ألف مشاهدة / Fixed plus per 1,000 views |
| `campaigns.fee.` | `percent` نسبة من ميزانية المكافآت / Percentage of the rewards budget · `fixed` مبلغ ثابت / Fixed amount · `percent_min` نسبة بحدّ أدنى / Percentage with a minimum |
| `campaigns.kind.` | `raw` مادة خام / Raw footage · `brief` موجز / Brief · `brand` هوية العلامة / Brand assets · `other` أخرى / Other |
| `campaigns.participant.` | `joined` منضم / Joined (ok) · `left` غادر / Left (mute) · `removed` أُبعد / Removed (no) |
| `campaigns.clipperStatus.` | `applied` متقدّم / Applicant (wait) · `approved` معتمد / Approved (ok) · `suspended` موقوف مؤقتاً / Suspended (no) · `banned` محظور / Banned (no) |
| `campaigns.clientStatus.` | `active` نشط / Active (ok) · `suspended` موقوف مؤقتاً / Suspended (no) |
| `campaigns.completion.` | `manual` أنهتها الوكالة / Ended by the agency · `ended` بلغت تاريخ نهايتها / Reached its end date · `budget_exhausted` استُنفدت ميزانيتها / Budget used up |
| `campaigns.funding.` (derived, B.4) | `none` لم تُحدَّد الشروط بعد / Terms not set yet (mute) · `awaiting` بانتظار الدفعة / Awaiting payment (wait) · `partial` وصل جزء من المبلغ / Partly received (wait) · `ready` وصل المبلغ وينتظر التأكيد / Received, awaiting confirmation (info) · `funded` مموَّلة / Funded (ok) |
| `campaigns.record.` | `pending` مسجَّلة / Recorded · `confirmed` مؤكَّدة / Confirmed · `failed` لم تكتمل / Not completed (in this module only a payment recorded for a campaign that was then cancelled before it ran: the money moved to the client's refundable balance) |
| `campaigns.method.` | `simulated` محاكاة / Simulated · `bank_transfer` تحويل بنكي / Bank transfer · `provider` مزوّد دفع / Payment provider |
| `campaigns.vatBase.` | `fee_only` على العمولة فقط / On the fee only · `full` على كامل المبلغ / On the full amount · `undecided` لم يُحدَّد أساس الضريبة بعد، فلم تُحتسب / The VAT basis is not decided yet, so VAT was not calculated |
| `campaigns.side.` | `agency` الوكالة / Agency · `brand` العميل / Client · `system` النظام / System |
| `campaigns.activity.` — the `kind` values of `campaign_timeline()` | `created`, `created_on_behalf` (kind `created` with `on_behalf` true), `state`, `draft_updated`, `content_added`, `content_removed`, `content_shown`, `content_hidden`, `terms_set`, `instructions_published`, `pause_requested`, `pause_request_dismissed`, `submissions_closed`, `funding_recorded`, `funding_confirmed`, `funding_refunded`, `participant_removed`, `settled`, and `other` for a kind the application does not know — one short sentence each, without the actor (the list shows name and side beside it) |

Words: the organisation that advertises is «العميل» / "client" in agency screens and is named by its own name in its own panel; the text clippers accept is «التعليمات» / "instructions" (the database calls it terms versions); the numbers agreed with the client are «الشروط التجارية» / "commercial terms"; files and links are «المحتوى» / "content"; «كليبر» / "clipper". To the person concerned a suspension is «موقوف مؤقتاً» / "on hold", as the existing account and clipper-home texts say; the agency's chips say "Suspended". Wording follows ui-kit §4.5 and §7.17: plain, says what happens next, never blames, no exclamation marks.

## A.5 Conventions (by reference)

| Topic | Rule | Where |
|---|---|---|
| Page skeleton | `pageStart(props)` → guard → texts → loaders → `PanelShell` → `PageHeader` (the only `h1`) → exactly one `Stage` → cards. Agency pages use the compact stage with `titleAs="h2"`. An `[id]` is checked with `isUuid` before any loader; a loader that returns null → `notFound()`. | ui-kit §3.1–3.5, §7.1, §8.12, DG |
| This Next.js | `params` and `searchParams` are promises; read `node_modules/next/dist/docs/` before using an API not already used in this repository. No `loading.tsx` anywhere (it would turn a not-found into a 200). | ui-kit §8.26 |
| Forms | Client form with `useActionState`, `useFormMessages`, `noValidate`, values kept from `failure.values`; the server validates with the schema of B.2 and names the field. Field names are the ones in B.2, nothing else. | ui-kit §3.6, §3.7, §1.7, §7.7, §8.16 |
| Buttons that run a command | `ActionButton` for a command without typed input and without a list answer; `CommandButton` (C-15) for submit, approve, confirm funding and settle; `ReasonDialog` (C-14) wherever a reason is typed. `ConfirmDialog` is not used for commands: it closes whatever the server says. | ui-kit §3.8, §8.10, §9.19 |
| After success | Every action ends with `revalidatePath('/', 'layout')`; the page is read again. An action that navigates lands on `?done=<key>` and the page shows `DoneAlert` (C-21). No toast after a server action. | ui-kit §9.20 |
| Errors | `useFormMessages(state)` gives `formError`, `fieldError(name)`, `detailWords`; never print `error.message`. | B.1, ui-kit §1.17 |
| Texts | No sentence in code. Every key in both languages with identical keys. Shared words come from `campaigns`, `campaignParts`, `common`, `platforms`, `roles`, `permissions`, `status`; everything else from your own section. Plurals with ICU, no string building. The section `common` already has `cancel`, `close`, `saving`, `sending`, `loading`, `optional`, `currency`: use them for exactly those words; a button names its own act from your section. No slice changes `common`, `status`, `platforms`, `roles`, `permissions`, `application` or `team`. Do not run `npm run i18n:index` (F1 created every section file; the index does not change when keys are added). | ui-kit Part 4, §8.23 |
| Dates | Show with `formatDate` (a day) or `formatDateTime` (a moment), both Riyadh time. Enter with `DayField`. Never build a date string in a component. | ui-kit §8.22, B.7 |
| Money | Whole halalas everywhere in code; show with `Amount` (C-11); enter with `AmountField` (riyals as text, parsed on the server by `parseAmountToHalalas`). Figures carry the `num` class and `dir="ltr"`. | ui-kit §8.13, §8.5 |
| Honesty labels | `SimulatedChip` beside every funding amount; `DemoChip` when `is_demo`; a figure this module does not maintain (views, clips, spent, reserved) is not shown at all. `SimulatedChip` and `DemoChip` are async server components: pass them into client components as props. | ui-kit §7.3, §1.6, §8.15, §8.24 |
| Lists | `DataTable` (cells are rendered twice: ids need `view`), `FilterLinks` (C-13), `Pager` (C-12; a second list on one page pages with a parameter of its own). Filter and page values are read from the address only through `pageParam`, `statusParam`, `platformParam`, `choiceParam` (B.2). Two empty states: nothing yet, and nothing in this filter. | ui-kit §1.8, §3.10, §7.6, §8.8, §8.21, §3.11 |
| Markup | No `style` attribute; tokens and logical properties only; breakpoints `md` and `desk`; targets at least 44 px; every control reachable and operable by keyboard; `<bdi>` around names and titles inside sentences. | ui-kit §8.1, §8.2, §2.4, §7.16, §8.5 |
| Links | `Link` from `lib/i18n/navigation` for pages. A stored file is opened only through `FileLink` (a plain anchor to `/api/files/<id>?l=<locale>`; never `Link`, whose prefetch would record an access). External links: `target="_blank" rel="noopener noreferrer nofollow"`. | ui-kit §8.17, B.5 |
| Titles in two languages | Show `title_en` (or `name_en`, `body_en`) in English when it exists, otherwise the Arabic text with `lang="ar" dir="rtl"` on that element. | ui-kit §9.5 |
| Running things | The stack and a dev server (`http://127.0.0.1:3100`) are running; leave them alone. `npm run test:stack`, `npm run verify:stack` and `npx supabase db reset` **wipe the shared database**: only slices that work alone run them — F1 for its one upload test (B.8), T1 and T2. `npm run test:db` rebuilds its own test database and two runs at once collide: only a slice that works alone runs it. Slices that work in parallel do not run `npm run build`. Check your own files with `npm run typecheck`, `npm run lint`, `npm run check:conventions` and judge only your files. Look at a screen with a throwaway `tests/e2e/zz-look-<slice id>-<name>.spec.ts` (git-ignored; the slice id in the name keeps two engineers off one file) run with `APP_ORIGIN=http://127.0.0.1:3100 npx playwright test tests/e2e/zz-look-<slice id>-<name>.spec.ts --trace off --output <scratch>/m4/<your slice>`; make people and campaigns with `tests/support/campaign-world.ts` and take files from `tests/support/sample-files.ts` (B.8); open agency pages as a fresh `agencyMember(page, roles)` (an existing fixture), and sign a client's person or a clipper made by `campaign-world` in with `signIn(page, email)`. | lead-notes |
| Reports | Say what you ran and what it printed. Anything not done or not checked is said so. No notes or scratch files in the repository. | lead |

# Part B — F1: the server foundation (alone, first)

Before coding: read `d0-contract.md`. No database work is left for F1: nothing in this brief needs a migration. Confirm `lib/supabase/database.types.ts` already lists `upload_rules`, `upload_orphans`, `cmd_file_open`, `campaign_participants.removal_reason` and the thirteen `campaign_timeline` columns (if not, run `npm run db:types` once and say so). F1 builds only two small screens (the organisation variant of the suspended page and the panels' error screen); its proof is the unit tests, the type checker against the generated types, one small stack test of a real upload (B.8), and one throwaway look-spec that drives `tests/support/campaign-world.ts` to `settled`.

## B.1 Errors — `lib/errors.ts`

- `errorCodes` gains the 24 codes below. `ActionFailure` gains `detail?: string`.
- New exports: `missingWords` (the nine words, as a const tuple) and type `MissingWord`; `detailOf(code, details)` → the database `details` text **only** when the code is `CAMPAIGN_INCOMPLETE`, `TERMS_INCOMPLETE` or `SETTLE_BLOCKED` and every comma-separated item is one of the nine words, otherwise `undefined`; `failureOf(error)` → `{ code: errorCodeOf(error.message), detail: detailOf(code, error.details) }`. No other database text is ever copied into a result.
- Sentences go to `errors.json` under the code; the nine words to `campaigns.json` under `missing.<word>`.

| Code | Arabic | English |
|---|---|---|
| `INVALID_STATE` | لم يعد هذا الإجراء متاحاً في الحالة الحالية. حدّث الصفحة لترى ما تغيّر. | This action is no longer available in the current state. Reload the page to see what changed. |
| `REASON_REQUIRED` | اكتب السبب في 3 أحرف على الأقل. | Write the reason in at least 3 characters. |
| `CAMPAIGN_INCOMPLETE` | لا تُرسل الحملة للمراجعة قبل استكمال ما يلي: | The campaign cannot be sent for review until this is complete: |
| `TERMS_INCOMPLETE` | لا تُعتمد الحملة قبل استكمال ما يلي: | The campaign cannot be approved until this is complete: |
| `CAMPAIGN_ENDED` | انقضى تاريخ نهاية الحملة، فلم يعد هذا الإجراء ممكناً. | The campaign's end date has passed, so this is no longer possible. |
| `CAMPAIGN_NOT_FUNDED` | لا تُفعَّل الحملة قبل تأكيد تمويلها. | The campaign cannot be activated before its funding is confirmed. |
| `CAMPAIGN_NOT_STARTED` | لم يحن تاريخ بداية الحملة بعد. | The campaign's start date has not arrived yet. |
| `CAMPAIGN_CLOSED` | أُغلق باب الانضمام إلى هذه الحملة. | This campaign is no longer taking new clippers. |
| `TERMS_OUTDATED` | صدرت نسخة أحدث من التعليمات. حدّث الصفحة واقرأها ثم وافق عليها. | A newer version of the instructions was published. Reload the page, read it, then accept it. |
| `CLIPPER_NOT_APPROVED` | حسابك ككليبر غير معتمد حالياً، فلا يمكنك الانضمام إلى الحملات. | Your clipper account is not approved at the moment, so you cannot join campaigns. |
| `SETTLE_BLOCKED` | لا تُسوّى الحملة مالياً قبل معالجة ما يلي: | The campaign cannot be settled until this is dealt with: |
| `FILE_TYPE_NOT_ALLOWED` | نوع الملف غير مقبول. المقبول: MP4 و MOV و JPG و PNG و WebP و PDF. | This file type is not accepted. Accepted: MP4, MOV, JPG, PNG, WebP and PDF. |
| `FILE_TOO_LARGE` | حجم الملف أكبر من الحد المسموح لنوعه. للمواد الطويلة أضف رابطاً بدل الرفع. | The file is larger than the limit for its type. For long footage, add a link instead of uploading. |
| `TOO_MANY_FILES` | بلغ محتوى الحملة الحد الأقصى لعدد العناصر. يلزم حذف عنصر قبل إضافة آخر. | The campaign's content has reached its maximum number of items. One has to be removed before another is added. |
| `UPLOAD_NOT_FOUND` | لم يكتمل رفع الملف. ارفعه مرة أخرى. | The upload did not complete. Upload the file again. |
| `ALREADY_DECIDED` | سبق البتّ في هذا الطلب. حدّث الصفحة. | This application has already been decided. Reload the page. |
| `ALREADY_FUNDED` | سبق تأكيد تمويل هذه الحملة. | This campaign's funding has already been confirmed. |
| `FUNDING_INSUFFICIENT` | المبلغ المسجَّل أقل من المستحق، فلا يمكن تأكيد التمويل. | The amount recorded is less than the amount due, so funding cannot be confirmed. |
| `SIMULATION_ONLY` | المدفوعات الحقيقية غير مفعّلة. المتاح الآن تسجيل دفعة بالمحاكاة فقط. | Real payments are not enabled. Only a simulated payment can be recorded for now. |
| `VAT_BASE_UNSET` | لم يُحدَّد بعد أساس احتساب ضريبة القيمة المضافة، فلا يمكن تأكيد تمويل حقيقي. | The basis for calculating VAT is not decided yet, so real funding cannot be confirmed. |
| `IDEMPOTENCY_KEY_REUSED` | سُجّلت هذه الدفعة من قبل. حدّث الصفحة قبل تسجيل دفعة أخرى. | This payment was already recorded. Reload the page before recording another. |
| `CAMPAIGN_LOCKED` | سُوّيت هذه الحملة مالياً ولم يعد تعديلها ممكناً. | This campaign has been settled and can no longer be changed. |
| `INVALID_TRANSITION` | لا تنتقل الحملة إلى هذه الحالة من حالتها الحالية. | The campaign cannot move to that state from its current one. |
| `TERMS_FROZEN` | الميزانية والعمولة ونموذج التسعير تُثبَّت عند الاعتماد. الأسعار والحدود تتغيّر بإصدار نسخة جديدة من التعليمات فقط. | Budget, fee and pricing model are fixed at approval. Prices and limits change only by publishing a new version of the instructions. |

| Word (`campaigns.missing.`) | Arabic | English |
|---|---|---|
| `objective` | هدف الحملة | The campaign's objective |
| `requested_budget` | الميزانية المطلوبة | The requested budget |
| `raw_content` | مادة خام واحدة على الأقل، ملفاً أو رابطاً | At least one item of raw footage, a file or a link |
| `commercial_terms` | الشروط التجارية | The commercial terms |
| `instructions` | نسخة أولى من التعليمات | A first version of the instructions |
| `clips_in_review` | مقاطع ما زالت قيد المراجعة | Clips still in review |
| `open_appeals` | اعتراضات مفتوحة | Open appeals |
| `reserved_balance` | مبالغ محجوزة لم تُحسم بعد | Reserved amounts not yet resolved |
| `earning_window` | مدة احتساب المشاهدات لم تنتهِ بعد | The earning window has not ended yet |

## B.2 Validation — `lib/validation/campaigns.ts`

The form repeats the database's limits so that the person learns which field is wrong (the database answers `VALIDATION_FAILED` without a detail). Text is trimmed; an empty optional text becomes `null`. Amounts are typed in riyals and become whole halalas through `parseAmountToHalalas`; "amount" below means 0.01 to 1,000,000,000.00 SAR (1 to 100,000,000,000 halalas) unless a row says otherwise. A day is `YYYY-MM-DD`. F1 writes one sentence per visible field name in `fieldErrors.json`, in both languages, stating the rule of the Limits column, plus `fieldErrors.invalid` (a generic sentence used when a field has no sentence of its own).

| Schema | Fields: limits |
|---|---|
| `campaignDraftInput` | `org_id` uuid · `title_ar` 1–160 · `title_en` ≤160, optional · `objective` ≤2000, optional · `audience_note` ≤1000, optional · `category` ≤60, optional · `platforms` at least one of `tiktok, instagram, youtube, snapchat, x` · `requested_budget` amount, optional · `panel` `brand` or `admin` |
| `campaignDraftUpdateInput` | the same without `panel`, plus `campaign_id` uuid |
| `campaignIdInput` | `campaign_id` uuid |
| `reasonInput` | `campaign_id` uuid · `reason` 3–1000 |
| `assetLinkInput` | `campaign_id` · `asset_url` the `httpUrl` rule of `lib/validation/site.ts` (the database's own pattern), ≤500 · `asset_kind` one of `raw, brief, brand, other` · `asset_title` ≤160, optional |
| `uploadPrepareInput` | `campaignId` uuid · `mime` one of the six accepted types · `size` whole number ≥1 · `kind` as `asset_kind` · `title` ≤160, optional — checked here so that nothing is sent for a kind or title the server would refuse afterwards (a failure names them `asset_kind`, `asset_title`, whose sentences exist) |
| `uploadAttachInput` | `campaignId` uuid · `path` exactly `<campaignId>/<uuid>`, lower case · `kind` as `asset_kind` · `title` ≤160, optional — no type and no size: the server reads both from the stored object |
| `assetIdInput`, `assetVisibilityInput` | `asset_id` uuid · `visible` `1` or `0` |
| `termsInput` | `campaign_id` · `pricing_model` `cpm, fixed, hybrid` · `rate_per_1000` amount, required for `cpm` and `hybrid`, not sent for `fixed` · `fixed_reward` amount, required for `fixed` and `hybrid`, not sent for `cpm` · `rewards_budget` amount · `fee_type` `percent, fixed, percent_min` · `fee_percent` 0–100, at most 2 decimals, for `percent` and `percent_min` · `fee_fixed` 0 to 1,000,000,000.00, for `fixed` · `fee_minimum` the same range, for `percent_min` · `min_views` whole number ≥0 · `clip_cap`, `clipper_cap` amount, empty = no cap · `starts_on`, `ends_on` days, end not before start and not before today in Riyadh · `review_reserve_pct` 0–100 · `close_submissions_pct` above 0, at most 100 · `earning_window_days` whole number 1–365 · `hold_days` whole number 0–90 · `client_can_review` checkbox · `audience_rule` ≤500, optional |
| `instructionsFirstInput` (in review) | `campaign_id` · `body_ar` 10–8000 · `body_en` ≤8000, optional · `hashtags` one text field split on spaces, commas and «،», a leading `#` removed, at most 10 items of 1–60 characters · `disclosure` checkbox · `change_note` ≤1000, optional |
| `instructionsNextInput` (after approval) | the same with `change_note` 3–1000 required, plus `rate_per_1000`, `fixed_reward` amount (only the ones the pricing model uses) · `min_views` whole number ≥0 · `clip_cap`, `clipper_cap` amount, empty = remove the cap |
| `fundingRecordInput` | `campaign_id` · `amount` amount · `idempotency_key` 8–120 of letters, digits and `-` |
| `participantRemovalInput` | `campaign_id` · `clipper_id` uuid · `reason` 3–1000 |
| `joinInput` | `campaign_id` · `terms_version` whole number ≥1 · `accept_terms` must be ticked |
| `clientInput`, `clientUpdateInput` | `name_ar` 1–160 · `name_en` ≤160, optional · `commercial_reg` ≤40, optional · `vat_number` ≤40, optional · `billing_email` an email ≤254, optional · update adds `org_id` uuid |
| `clientStatusInput` | `org_id` · `status` `active` or `suspended` · `reason` 3–1000, required when suspending |
| `applicationDecisionInput` | `application_id` uuid · `decision` `approved` or `rejected` · `reason` 3–1000, required when rejecting |
| `clipperSuspendInput`, `clipperIdInput` | `clipper_id` uuid · `reason` 3–1000 (suspend only) |

Pure helpers exported beside the schemas and unit-tested: `termsPayload(parsed)` → the object for `p_terms` with every key present (`starts_at = dayStartIso(starts_on)`, `ends_at = dayEndIso(ends_on)`, `fee_model` built from the three fee fields, caps as numbers or `null`, `audience_rule` as text or `''`); `requirementsPayload(parsed)` → `{ hashtags, disclosure }`; `changesPayload(parsed, pricingModel)` → the keys the model allows; `pageParam(value)` → whole number ≥1, default 1; `statusParam(value)` → a `campaign_status` or `undefined`; `platformParam(value)` → a platform or `undefined`; `choiceParam(value, allowed)` → the value when it is one of `allowed`, else `undefined` (the other filters: `show`, the client and clipper states); `isUuid(value)`.

## B.3 Server actions

Shape (a) is `(previous: FormState, form: FormData) => Promise<FormState>`; shape (b) is a plain async function returning `ActionResult<T>`, called from the uploader. Every action: validate with the schema (`parse` from `lib/action-helpers.ts`, which also returns the typed values) → `createClient()` → the command with the person's session → on error `fail(failureOf(error))` → on success `revalidatePath('/', 'layout')`. **Limit bucket:** none, except `prepareUploadAction`, which calls `countAttempt('file_upload', <user id>)` once per prepared file (the id is read from the session on the server; a refusal is `RATE_LIMITED` with `retryAfterSeconds`); no other bucket exists and an unknown bucket would block everyone. Actions that redirect read a hidden `locale` field, as `lib/auth/actions.ts` does; the address they go to is one of the fixed paths in the tables below with an id the database has just returned, and `panel` and `locale` are checked against their lists first — never text from the form.

`lib/action-helpers.ts` (new, not a `'use server'` file) exports `fail`, `typed`, `parse`: the third use of these helpers; the two older private copies stay untouched.

**`lib/campaigns/actions.ts`**

| Action (shape a) | Form fields | Schema | Command ← mapping | On success |
|---|---|---|---|---|
| `createDraftAction` | draft fields, `org_id`, `panel`, `locale` | `campaignDraftInput` | `cmd_campaign_create_draft(p_org_id, p_title_ar, p_title_en, p_objective, p_audience_note, p_category, p_platforms, p_requested_budget)` | redirect `/<panel>/campaigns/<new id>?done=created` |
| `updateDraftAction` | draft fields, `campaign_id` | `campaignDraftUpdateInput` | `cmd_campaign_update_draft(p_campaign, the same seven)` | `{ ok: true }` |
| `submitCampaignAction` | `campaign_id` | `campaignIdInput` | `cmd_campaign_submit(p_campaign)` | `{ ok: true }`; refusal `CAMPAIGN_INCOMPLETE` carries `detail` |
| `returnCampaignAction` | `campaign_id`, `reason` | `reasonInput` | `cmd_campaign_return(p_campaign, p_note ← reason)` | `{ ok: true }` |
| `setTermsAction` | terms fields | `termsInput` | `cmd_campaign_set_terms(p_campaign, p_terms ← termsPayload)` | `{ ok: true, data: { fee_amount } }` |
| `publishInstructionsAction` | instructions fields | reads the campaign's `status` and `pricing_model` with the person's session (not readable → `NOT_FOUND`), then `instructionsFirstInput` or `instructionsNextInput` | `cmd_campaign_publish_terms(p_campaign, p_body_ar, p_body_en, p_requirements ← requirementsPayload, p_change_note, p_changes ← {} in review, changesPayload after)` | `{ ok: true, data: { version } }` |
| `approveCampaignAction` | `campaign_id` | `campaignIdInput` | `cmd_campaign_approve(p_campaign)` | `{ ok: true }`; `TERMS_INCOMPLETE` carries `detail` |
| `activateCampaignAction`, `resumeCampaignAction`, `completeCampaignAction`, `dismissPauseRequestAction`, `leaveCampaignAction` | `campaign_id` | `campaignIdInput` | `cmd_campaign_activate`, `cmd_campaign_resume`, `cmd_campaign_complete`, `cmd_campaign_dismiss_pause_request`, `cmd_campaign_leave` — each `(p_campaign)` | `{ ok: true }` |
| `pauseCampaignAction`, `requestPauseAction`, `cancelCampaignAction` | `campaign_id`, `reason` | `reasonInput` | `cmd_campaign_pause`, `cmd_campaign_request_pause`, `cmd_campaign_cancel` — each `(p_campaign, p_reason)` | `{ ok: true }` |
| `recordFundingAction` | `campaign_id`, `amount`, `idempotency_key` | `fundingRecordInput` | `cmd_funding_record(p_campaign, p_amount, p_method ← 'simulated', p_provider_ref ← null, p_idempotency_key)` | `{ ok: true }` |
| `confirmFundingAction` | `campaign_id` | `campaignIdInput` | `cmd_funding_confirm(p_campaign)` | `{ ok: true }` (a repeat answer is also success) |
| `settleCampaignAction` | `campaign_id` | `campaignIdInput` | `cmd_campaign_settle(p_campaign)` | `{ ok: true, data: { returned_to_client } }`; `SETTLE_BLOCKED` carries `detail` |
| `removeParticipantAction` | `campaign_id`, `clipper_id`, `reason` | `participantRemovalInput` | `cmd_campaign_remove_participant(p_campaign, p_clipper, p_reason)` | `{ ok: true }` |
| `joinCampaignAction` | `campaign_id`, `terms_version`, `accept_terms` | `joinInput` | `cmd_campaign_join(p_campaign, p_terms_version)` | `{ ok: true }` |

**`lib/campaigns/content-actions.ts`**

| Action | Input | Schema | What it does | Result |
|---|---|---|---|---|
| `prepareUploadAction` (b) | `{ campaignId, mime, size, kind, title }` | `uploadPrepareInput` | `countAttempt('file_upload', user id)` → `prepareUpload` (B.5) | `ActionResult<{ path, uploadUrl }>` |
| `attachUploadAction` (b) | `{ campaignId, path, kind, title }` | `uploadAttachInput` | `attachUpload` (B.5) | `ActionResult<{ assetId }>` |
| `addLinkAction` (a) | `campaign_id`, `asset_url`, `asset_kind`, `asset_title` | `assetLinkInput` | `cmd_campaign_add_link(p_campaign, p_url, p_kind, p_title)` | `{ ok: true }` |
| `removeAssetAction` (a) | `asset_id` | `assetIdInput` | `cmd_campaign_remove_asset(p_asset)`; when the answer names `{ bucket, path }` → `discardUpload(bucket, path)` (both from the database's answer, never from the form) | `{ ok: true }` |
| `setAssetVisibilityAction` (a) | `asset_id`, `visible` | `assetVisibilityInput` | `cmd_campaign_set_asset_visibility(p_asset, p_visible)` | `{ ok: true }` |

**`lib/campaigns/people-actions.ts`**

| Action (shape a) | Form fields | Schema | Command ← mapping | On success |
|---|---|---|---|---|
| `createClientAction` | client fields, `locale` | `clientInput` | `cmd_client_create(p_name_ar, p_name_en, p_commercial_reg, p_vat_number, p_billing_email)` | redirect `/admin/clients/<new id>?done=created` |
| `updateClientAction` | client fields, `org_id` | `clientUpdateInput` | `cmd_client_update(p_org_id, the same five)` | `{ ok: true }` |
| `setClientStatusAction` | `org_id`, `status`, `reason` | `clientStatusInput` | `cmd_client_set_status(p_org_id, p_status, p_reason)` | `{ ok: true }` |
| `decideApplicationAction` | `application_id`, `decision`, `reason` | `applicationDecisionInput` | `cmd_clipper_decide_application(p_application, p_decision, p_note ← reason)` | `{ ok: true }` |
| `suspendClipperAction` | `clipper_id`, `reason` | `clipperSuspendInput` | `cmd_clipper_suspend(p_clipper, p_reason)` | `{ ok: true }` |
| `reinstateClipperAction` | `clipper_id` | `clipperIdInput` | `cmd_clipper_reinstate(p_clipper)` | `{ ok: true }` |

Arguments the generated types call non-null but the SQL accepts as null are passed with the cast already used in `lib/supabase/system.ts` (db-api §8.1). The client's team (invite, edit, remove) reuses `components/team` and the Module 2 actions unchanged.

## B.4 Types, loaders and pure helpers

**`lib/campaigns/types.ts`** (no server import; client components may import it): `CampaignStatus`, `Platform`, `PricingModel`, `AssetKind`, `ParticipantStatus`, `ClipperStatus`, `FeeModel` (the three shapes of db-api §4.2), `CampaignRow` (every column of `campaigns`, with `fee_model: FeeModel | null` and `audience_rule: string | null` — a JSON string in a `jsonb` column; anything that is not a string is read as null), `CampaignListItem`, `CampaignStats` (`clippers_count`, `remaining` only), `ContentItem` (the eleven columns of `campaign_content()`), `TermsVersion` (`version, body_ar, body_en, requirements: { hashtags: string[]; disclosure: boolean }, change_note, published_at`), `TimelineEntry` (the thirteen columns of `campaign_timeline()`: `at, kind, from_status, to_status, reason, actor_name, actor_side, on_behalf, subject, content_kind, terms_version, amount, simulated`; `kind` is narrowed to the list of A.4, anything else becomes `other`; `amount` is null for a reader who may not see the funding, and `subject` of a removal is null for the client), `Funding` (the answer of `campaign_funding()`: `{ due: { rewards, fee, vat, total, vat_base, vat_rate } or null, funded, received, client_balance, budget_balance, refundable, simulated }`), `FundingRecord` (`id, amount, method, status, is_simulated, created_at, confirmed_at` — never `provider_ref`, `idempotency_key`, `recorded_by`), `Participant` (the six columns of `campaign_participants_list()`), `UploadRules` (`types, limits_mb: { video, image, document }, max_items`), `ClientRow` (`id, name_ar, name_en, commercial_reg, vat_number, billing_email, status, is_demo, created_at`), `ClipperRow`, `Application` (the fourteen columns of `clipper_applications_list()`), `ClipperCampaign` (the view's columns), `ClipperTerms`, `ClipperContentItem` (`id, kind, title, url, file_id, mime, size_bytes`), `Page<T>` (`rows, page, hasPrevious, hasNext`). Json answers are narrowed to these shapes by small checking functions, not by a blind cast.

**`lib/campaigns/data.ts`** and **`lib/campaigns/people-data.ts`** (`import 'server-only'`; each uses the person's session; a list asks for 51 rows to know `hasNext`; "not yours" is `null` or an empty list, an unexpected database error is thrown). `people-data.ts` holds `activeClients`, `listClients`, `client`, `countClients`, `pendingApplications`, `listClippers` and `myClipperProfile`; every other loader is in `data.ts`.

| Loader | Source | Returns |
|---|---|---|
| `listCampaigns({ status?, orgId?, page })` | `campaigns` with the client's names, `created_at` descending | `Page<CampaignListItem>` (`id, code, title_ar, title_en, status, platforms, requested_budget, rewards_budget, starts_at, ends_at, created_at, updated_at, pause_requested_at, is_demo, org_id, client_name_ar, client_name_en`) |
| `countCampaigns({ orgId?, statuses? })` | `campaigns`, head count (all states when `statuses` is absent) | `number` |
| `agencyCampaign(id)` | `campaigns`, `organizations`, `campaign_stats` | `{ campaign: CampaignRow, client: { id, name_ar, name_en, status }, stats: CampaignStats or null }` or `null` |
| `brandCampaigns(orgId, { show, page })` | `campaigns` of that organisation; `show` is `current` (`draft, in_review, approved, active, paused`), `past` or `all` | `Page<CampaignListItem>` |
| `brandCampaign(orgId, id)` | `campaigns`, `campaign_stats` | `{ campaign: CampaignRow, stats }` or `null` |
| `campaignContent(id)` | `campaign_content(p_campaign)` | `ContentItem[]` |
| `campaignVersions(id)` | `campaign_terms_versions`, newest first | `TermsVersion[]` |
| `campaignTimeline(id, page)` | `campaign_timeline(p_campaign)`, asked newest first (`at` descending) with a range: the reader itself answers oldest first and the Data API stops at 200 rows, which would silently drop the newest entries | `Page<TimelineEntry>`, newest first, 50 a page |
| `timelineLatest(id, kind, toStatus?)` | `campaign_timeline(p_campaign)` filtered on `kind` (and on `to_status` when given), newest first, one row | `TimelineEntry` or `null` — who returned the draft (`'state', 'draft'`), who asked for the pause (`'pause_requested'`); independent of the activity page being shown |
| `campaignFunding(id)` | `campaign_funding(p_campaign)`; a refusal is `null` | `Funding` or `null` |
| `fundingRecords(id)` | `funding_records`, newest first | `FundingRecord[]` |
| `campaignParticipants(id, page)` | `campaign_participants_list(p_campaign)` with a range, `joined_at` descending (the reader has no paging and the Data API stops at 200 rows) | `Page<Participant>` |
| `uploadRules()` | `upload_rules()` — `{ types, limits_mb: { video, image, document }, max_items }` | `UploadRules`, or `null` without a valid session |
| `termsDefaults()` | `settings` keys `close_submissions_pct`, `earning_window_days`, `hold_days` | the three numbers, or `null` when unreadable (shown as a hint, never pre-filled) |
| `clipperCampaigns({ platform?, page })` | `clipper_campaigns`, `starts_at` descending | `Page<ClipperCampaign>` |
| `clipperCampaign(id)` | `clipper_campaigns`, `clipper_campaign_terms`, own `campaign_participants` row (its `removal_reason`) | `{ kind: 'visible', campaign, versions: ClipperTerms[], removalReason: string or null }`, or `{ kind: 'gone' }` when the view has no row but the caller has a participation row, or `null` |
| `clipperContent(id)` | `campaign_assets` with `files`, through row-level security | `ClipperContentItem[]` (empty unless joined, approved, and the campaign is active or paused) |
| `myClipperProfile()` | the caller's own `clipper_profiles` row | `{ status, suspension_reason }` or `null` (the clipper may read their own suspension reason) |
| `activeClients()` | `organizations`, type `brand`, status `active`, by Arabic name, at most 200 | `{ id, name_ar, name_en }[]` |
| `listClients({ status?, page })`, `client(id)`, `countClients(status)` | `organizations`, type `brand` | `Page<ClientRow>`; `ClientRow` or `null`; `number` |
| `pendingApplications()` | `clipper_applications_list('pending')` | `Application[]` (the database stops at 200) |
| `listClippers({ status?, page })` | `clipper_profiles`, `created_at` descending | `Page<ClipperRow>` (`user_id, display_name, status, country, city, suspension_reason, approved_at, created_at`) |

**`lib/campaigns/offers.ts`** (pure, unit-tested against the table of A.3; pages call these and never re-derive the rules):

| Function | Answer |
|---|---|
| `takesContent(status)` | true for `draft, in_review, approved, active, paused` |
| `agencyOffers({ campaign, roles, funded })` | a list from: `edit_draft, submit, return, set_terms, publish_first, publish_next, approve, record_funding, confirm_funding, activate, pause, resume, answer_pause_request, complete, cancel, settle, add_content, remove_content, toggle_content, remove_participant`. `funded` is `campaignFunding(id)?.funded`: `settle` is offered on a `completed` campaign, and on a `cancelled` one only while `settled_at` is null and `funded` is true — the database's own test (a campaign cancelled before it ran was refunded and is no longer funded) |
| `brandOffers({ campaign, brand })` | a list from: `edit_draft, submit, add_content, remove_content, cancel, request_pause, see_funding` (`cancel` only in `draft` and `in_review`, P15; `see_funding` only with `view_billing`, from `approved` on) |
| `clipperViewOf({ row, standing, now })` | one of `open, closed, joined, terms_changed, left, removed, ended, suspended` (paused is `row.status`, shown beside it), decided in this order: a standing other than `approved` → `suspended` · participation `removed` → `removed` · campaign `completed` or `settled` → `ended` · participation `joined` → `terms_changed` when the accepted version is behind the current one, else `joined` · participation `left` → `left` · otherwise `closed` when `submissions_closed_at` is set or the end has passed, else `open` |
| `clipperOffers(view, row)` | a list from: `join, accept_new_version, leave, download`, as the table of D.5 gives them per view |
| `missingForSubmit(campaign, content)`, `missingForApproval(campaign, versions)` | the `MissingWord`s the database would list, in its order |
| `activationBlockers(campaign, funding, now)` | a list from `not_funded, not_started, ended` |
| `fundingStateOf(funding)` | `none` (no `due` yet) · `funded` · `ready` (the client's funding balance, `client_balance`, covers `due.total` — the very check the database makes at confirmation) · `partial` (something is `received` for this campaign but the balance does not cover the total) · `awaiting` |

**`lib/campaigns/tones.ts`**: `campaignTone`, `participantTone`, `clipperTone`, `clientTone`, `fundingTone` — the maps of A.4, typed so that a missing value is a compile error.

## B.5 Upload and download plumbing, file by file

| File | Contents |
|---|---|
| `lib/campaigns/file-type.ts` (pure) | `CAMPAIGN_BUCKET` (`campaign-assets`); `acceptedTypes` (the six); `classOfMime(mime)` → `video, image, document` or null; `extensionOfMime(mime)`; `recogniseFileType(head)` → one of the six or null, from the first 32 bytes only: PDF (`%PDF-`), PNG (its 8-byte signature), JPEG (`FF D8 FF`), WebP (`RIFF` + `WEBP` at byte 8), ISO media (`ftyp` at byte 4; brand `qt  ` → QuickTime; brands `isom, iso2, iso4, iso5, iso6, mp41, mp42, avc1, M4V , dash` → MP4; any other brand, including audio and HEIC brands, → null); `downloadName(title, mime)` → a file name made of letters, digits, spaces, `-` and `_` (other characters dropped, at most 80, a fixed fallback word when nothing is left) plus the extension |
| `lib/supabase/system.ts` (secret key; each function gets a comment saying why it needs the key, and the header list is extended) | `readUploadHead(bucket, path)` → `{ head, size, storedType }` or null: one `GET` of the object with `range: bytes=0-31`; the real size is read from `content-range` (lead-notes) and `storedType` — the type storage recorded when the object was written — from the same answer's `content-type` (observed by the reviewer on the local stack: the answer is a 206 whose `content-type` is the type declared at the upload — JPEG bytes sent as `image/png` come back as `image/png`, storage does not look inside — and whose `content-range` ends in the real size; `storage.from(bucket).info(path)` reports the same `contentType`, should a later storage version stop sending the header. Never from the browser) · `attestUpload(bucket, path, mime, size)` → null or an `ErrorCode`, from `cmd_file_attest` · `discardUpload(bucket, path)` → boolean: `cmd_file_release`, and only when it answers true the object is removed from storage · `listStaleUploads(olderThanHours)` → `{ bucket, path }[]`, from `upload_orphans(p_older_than interval)` (oldest first, at most 200 a call, never anything younger than one hour) · `runDueCampaigns()` → number, from `cmd_run_due_campaigns()` · every function here that takes a path refuses one that is not `<uuid>/<uuid>` and a bucket other than `CAMPAIGN_BUCKET`, and the bytes read never leave `lib/campaigns/uploads.ts` |
| `lib/campaigns/uploads.ts` (server-only; every function takes the person's Supabase client as its first argument so that T1 can drive it without a browser) | `prepareUpload(person, input)`: `cmd_campaign_prepare_upload(p_campaign, p_mime, p_size)` (answers `{ bucket, path, max_bytes, expires_at }` and writes the caller's upload ticket) → at once, in the same call, `createSignedUploadUrl(path)` with the person's session (storage asks the ticket when the address is made, within 15 minutes of preparing, and then honours the address for about two hours) → `{ path, uploadUrl }` (storage refusing to sign straight after a successful prepare is unexpected: `INTERNAL`) · `attachUpload(person, input)`: the steps below · `openFile(person, fileId)`: `cmd_file_open(p_file)` (answers `{ bucket, path, mime, size_bytes, title, campaign_id }`, records the access, refuses with `NOT_FOUND`) → `createSignedUrl(path, 60, { download: downloadName(title, mime) })` with the person's session → `{ url }` or null (the `download` option is always passed; without it storage sends no content-disposition) |
| `lib/campaigns/upkeep.ts` (server-only) | `STALE_UPLOAD_HOURS` (6); `sweepStaleUploads({ olderThanHours?, limit? })` → number discarded (`listStaleUploads`, then `discardUpload` for the first `limit` of them, default 10, so that the page which triggers it is not held up); `upkeep()`: at most once every 5 minutes per server process runs `runDueCampaigns()` and `sweepStaleUploads()`, waits for both, never throws |
| `app/api/files/[id]/route.ts` | `GET`: an id that is not a uuid → 404; no session (`cmd_file_open` answers `UNAUTHENTICATED`) → redirect to the login page, Arabic unless `?l=en` — one of two constant addresses, with no return address taken from the request; `openFile` → null → 404 with an empty body; otherwise a 303 redirect to the signed address. Always `cache-control: no-store` and `referrer-policy: no-referrer`. It never streams the bytes itself |
| `proxy.ts` | `connect-src 'self' <origin of SUPABASE_URL>` (plus the existing `ws:` in development); only `'self'` when the variable is missing or not an address; the comment above the line is rewritten to say why. `img-src`, `media-src` and everything else unchanged |

**`attachUpload`, in order.** (1) The path has the form `<campaignId>/<uuid>` for the campaign named, otherwise `VALIDATION_FAILED`; the bucket is always `CAMPAIGN_BUCKET`, never taken from the caller. (2) With the person's own session the campaign's row (`id, status`) must be readable and still take content, otherwise `NOT_FOUND` or `INVALID_STATE`: the secret key is not used for someone who cannot see the campaign. (3) `readUploadHead` → null → `UPLOAD_NOT_FOUND`. (4) `recogniseFileType(head)`; null, or different from `storedType` → `discardUpload`, `FILE_TYPE_NOT_ALLOWED` (P21). The browser is not asked for the type again and would not be believed. (5) `attestUpload` with the **recognised** type and the **real** size; `FILE_TYPE_NOT_ALLOWED` or `FILE_TOO_LARGE` → `discardUpload` and that code; `UPLOAD_NOT_FOUND` → that code, nothing discarded. (6) `cmd_campaign_add_asset(p_campaign, p_path, p_kind, p_title)` with the person's session; `TOO_MANY_FILES` or `VALIDATION_FAILED` → `discardUpload` and that code (the database raises these two only after it has found the object to be the caller's own: d0-contract gives the order and T1 pins it); any other refusal (`UPLOAD_NOT_FOUND`, `NOT_FOUND`, `FORBIDDEN`, `INVALID_STATE`, `UNAUTHENTICATED`) → that code, **nothing discarded** (the sweep clears what is left). (7) Success → `{ assetId }`.

**Why it cannot be steered.** The path comes from the browser, so: before the database has confirmed the owner, an object is discarded only for a fault of its own (bytes of no accepted type, stored under another type, larger than its class allows) — an object nobody could ever attach; afterwards only on the two refusals that follow the database's ownership check. Pointed at somebody else's upload, the function reads 32 bytes it hands to nobody, records a true statement about them, and is then refused by the database with nothing changed. This is the one place where the brief is narrower than d0-contract's "on any failure … delete": deleting on a refusal about the *caller* would let one person remove another's upload.

**The browser half** (built by F2, C-6): `prepareUploadAction` → `XMLHttpRequest` `PUT` to `uploadUrl` with the headers `content-type: <mime>` and `x-upsert: false` (d0-contract) and the file as the body, reporting progress → `attachUploadAction`. One file at a time; `RATE_LIMITED` from the first step stops the queue and shows its sentence with the minutes. A `PUT` answered 413 shows the sentence of `FILE_TOO_LARGE`, 415 that of `FILE_TYPE_NOT_ALLOWED`, any other failure or an abort that of `UPLOAD_NOT_FOUND`; none of them is followed by a clean-up call (the sweep removes what is left): an action that deletes a path named by the browser must not exist.

## B.6 Who may see a page

| File | Change |
|---|---|
| `lib/auth/permissions.ts` (new, pure) | `agencyHas(context, roles)` (the owner always passes) · `brandCan(brand, permission)` (the client owner always passes) · `isApprovedClipper(context)` |
| `lib/auth/context.ts` | `SessionContext` gains `suspended_brands: { org_id, name_ar, name_en }[]` (treated as empty when absent) · `homePathOf` sends a person with no panel and at least one suspended organisation to `/account/suspended` (after its existing rules for a missing profile and an unfinished second step; a person with any panel goes to that panel as today) |
| `lib/auth/guards.ts` | `requireBrand(nextPath, permission?)`: no active organisation but a suspended one → redirect to `/account/suspended`; a `permission` the member lacks → `notFound()`; still acts for the first organisation (P12). `requireAgency` and `requireClipper` unchanged |
| `app/[locale]/(auth)/account/suspended/page.tsx` | after `requireSignedIn()`, in this order: the account itself is not active → today's page, unchanged · the account is active, has no active client organisation and `suspended_brands` is not empty → the organisation variant (texts `auth.suspended.orgStageTitle`, `orgTitle`, `orgBody` with the organisation's name in `bdi`; the sign-out button stays; a person who also has another panel gets a link to it) · anything else → redirect to `homePathOf(context)` as today. The page never redirects to itself |
| `app/[locale]/(panel)/error.tsx` (new, client) | the panels' error screen: the `errors.INTERNAL` sentence and a retry button; nothing from the error object is shown |

## B.7 Navigation, texts, small shared changes

| File | Change |
|---|---|
| `lib/panel/nav.ts` | admin `clients`: `built: true`, roles `['campaign_manager']` · admin `campaigns`: `built: true`, roles `['campaign_manager', 'finance']` · admin `clippers`: `built: true`, roles `['community', 'campaign_manager']` · brand `campaigns` and clipper `campaigns`: `built: true` |
| `components/auth/use-form-messages.ts` | the hard-coded list of field names goes: `fieldError(name)` answers `fieldErrors.<name>` when that key exists (`t.has`), else `fieldErrors.invalid`, whenever the failure names the field. The hook also returns `detailWords` (the `MissingWord`s of `failure.detail`, empty otherwise) |
| `lib/dates.ts` (new, pure) | `isDay(value)` · `dayStartIso(day)` → `<day>T00:00:00+03:00` · `dayEndIso(day)` → `<day>T23:59:59+03:00` · `riyadhDayOf(iso)` → the Riyadh day of a moment · `todayInRiyadh(now?)` |
| `lib/format.ts` | adds `formatDateTime(value, locale)` (medium date, short time, Riyadh), `formatFileSize(bytes, locale)`, `formatPercent(value, locale)`; `formatDate` unchanged |
| `lib/i18n/messages/{ar,en}/errors.json` | the 24 sentences of B.1 |
| `lib/i18n/messages/{ar,en}/fieldErrors.json` | `invalid` and one sentence for each of: `org_id, title_ar, title_en, objective, audience_note, category, requested_budget, reason, asset_url, asset_kind, asset_title, pricing_model, rate_per_1000, fixed_reward, rewards_budget, fee_type, fee_percent, fee_fixed, fee_minimum, min_views, clip_cap, clipper_cap, starts_on, ends_on, review_reserve_pct, close_submissions_pct, earning_window_days, hold_days, audience_rule, body_ar, body_en, hashtags, change_note, amount, name_ar, name_en, commercial_reg, vat_number, billing_email, accept_terms` (`platforms`, `status`, `note` exist) |
| `lib/i18n/messages/{ar,en}/campaigns.json` (new) | the groups of A.4 (`status, pricing, fee, kind, participant, clipperStatus, clientStatus, completion, funding, record, method, vatBase, side, activity`), `missing` (B.1), and `terms`: one label per term for the definition lists of all three panels — `requested_budget, objective, audience_note, category, platforms, pricing_model, rate_per_1000, fixed_reward, rewards_budget, fee_model, fee_amount, min_views, clip_cap, clipper_cap, noCap, starts_at, ends_at, review_reserve_pct, close_submissions_pct, earning_window_days, hold_days, days, client_can_review, audience_rule, yes, no, notSet` |
| `lib/i18n/messages/{ar,en}/panel.json` | `brand.home.emptyBody` and `emptyAction` reworded (the request now starts at `/brand/campaigns/new`), new `brand.home.openCampaigns`, `brand.home.noPermission` · `clipper.home.emptyTitle` and `emptyBody` reworded (campaigns exist now; clips and earnings come later), new `clipper.home.rejectedTitle`, `rejectedBody` (the application was not accepted; the note is on the application page, where a new application can be sent), `viewApplication`, `browseCampaigns` · `admin.home.emptyBody` reworded (clients, campaigns and clipper applications work now; it must no longer say that every other section is unbuilt) |
| `lib/i18n/messages/{ar,en}/auth.json` | `suspended.orgStageTitle`, `suspended.orgTitle`, `suspended.orgBody` |
| `lib/i18n/messages/{ar,en}/status.json` | no change: campaign states live in `campaigns.status`; the masculine `status.approved` stays for people |
| Empty section files, both languages, containing `{}` | `campaignParts` (F2), `brandCampaigns` (U1), `adminClients`, `adminClippers` (U2), `adminCampaigns` (U3a), `adminCampaignDeal` (U3b), `clipperCampaigns` (U4); then `npm run i18n:index` once, so that no later slice touches `lib/i18n/messages/index.ts` |

## B.8 F1's files, tests and definition of done

**New:** `lib/action-helpers.ts` · `lib/dates.ts` · `lib/validation/campaigns.ts` · `lib/auth/permissions.ts` · `lib/campaigns/{types,tones,offers,file-type,uploads,upkeep,actions,content-actions,people-actions,data,people-data}.ts` · `app/api/files/[id]/route.ts` · `app/[locale]/(panel)/error.tsx` · `lib/i18n/messages/{ar,en}/campaigns.json` and the seven empty pairs · `tests/support/campaign-world.ts` · `tests/support/sample-files.ts` · `tests/support/server-only.ts` (an empty module) · `tests/stack/upload-smoke.test.ts` · `tests/unit/{campaign-validation,dates,file-type,campaign-offers,campaign-texts,format,permissions}.test.ts`.
**Changed:** `lib/errors.ts` · `lib/format.ts` · `lib/auth/context.ts` · `lib/auth/guards.ts` · `lib/panel/nav.ts` · `lib/supabase/system.ts` · `proxy.ts` · `components/auth/use-form-messages.ts` · `app/[locale]/(auth)/account/suspended/page.tsx` · `lib/i18n/messages/{ar,en}/{errors,fieldErrors,panel,auth}.json` · `lib/i18n/messages/index.ts` (generated) · `tests/unit/panel-nav.test.ts` (the three admin sections and the two `campaigns` sections are no longer planned) · `tests/unit/errors.test.ts` only if it needs it · `vitest.config.ts` (an alias of `server-only` to the empty module, so that tests can import server modules).

**`tests/support/campaign-world.ts`** (not a test; used by every look-spec, by T1 and by T2's fixtures). It makes people the way `tests/e2e/fixtures.ts` and `tests/stack/direct-api.test.ts` already do, and then calls the real commands through the Data API with each persona's own token: `agencyPerson(roles)`, `clientWithOwner()`, `clientMember(orgId, permissions)`, `clipperPerson(status)`, and `campaignAt(target, options?)` where `target` is a `campaign_status` or `joined` — it walks create → link of kind `raw` → submit → terms (start today, end in 30 days) → instructions → approve → record and confirm simulated funding → activate → (join / pause / complete / settle / cancel) and returns `{ campaignId, orgId, people }`, where each person carries `id` and `email` (the password is the `PASSWORD` of `tests/support/stack.ts`), so that a look-spec can sign the client's owner or the clipper in. With no clips in this module nothing blocks a settlement, so `settled` is reached by commands alone. No upload inside it.

**`tests/support/sample-files.ts`**: a small valid file of each of the six types built from bytes in code, plus the lies (HTML text, a ZIP head, an audio `ftyp` head, a HEIC head). Used by the `file-type` unit test, by F1's upload test, by every look-spec that uploads, by T1 and by T2.

**`tests/stack/upload-smoke.test.ts`** (F1's own proof of its upload path; T1's `upload-path` covers the rest). As a client owner made by `campaign-world`: `prepareUpload` → a `fetch` `PUT` of the sample PNG with `content-type` and `x-upsert: false` → `attachUpload` answers an asset id and the `files` row carries `image/png` and the real size → `openFile` → the signed address answers with an attachment header. The HTML lie sent as `image/png` is `FILE_TYPE_NOT_ALLOWED` and its object is gone. A second person's `attachUpload` of the first person's valid, unattached object is `UPLOAD_NOT_FOUND` and the object is still there.

| Unit test | Asserts |
|---|---|
| `campaign-validation` | every schema: one accepted example, each limit one step over, the cross-field rules of `termsInput`; `termsPayload`, `requirementsPayload`, `changesPayload` give exactly the keys of db-api §4.1 and §4.4 |
| `dates` | start and end of a Riyadh day, a day near midnight UTC, `riyadhDayOf` round trip, rejected shapes |
| `file-type` | a correct head of each of the six types; HTML, a ZIP, an audio `ftyp` brand, HEIC, an empty head, a truncated head → null; `downloadName` with Arabic, slashes, dots and an empty title |
| `campaign-offers` | each cell of the table in A.3 for AO, CM, FN, BO, BR, BM, CL (settle on a cancelled campaign with and without `funded`; no client cancel from `approved` on); the clipper views; `missingForSubmit` and `missingForApproval` orders |
| `campaign-texts` | every value of every enumeration in A.4, the nine words, and the 24 codes have a text in both languages; `campaigns` has identical keys in both |
| `format`, `permissions` | the three new formatters in both languages; the owner passes, a member needs the permission |

**Done when:** `npm run typecheck`, `npm run lint`, `npm run check:conventions`, `npm test`, `npm run test:db` pass (output kept for the report); the look-spec that drives `campaignAt('settled')` and `campaignAt('joined')` passes against the dev server's stack; `/`, `/admin`, `/brand`, `/clipper` still render on the dev server with the five newly built menu items leading to a 404 only until the screen slices land; the organisation variant of `/account/suspended` and the unchanged account variant were looked at in both languages at 360 and 1440; `npx vitest run --project stack tests/stack/upload-smoke.test.ts` passes (like every stack run it empties the local database first: run it before the look-specs, not between them); every function added to `system.ts` is named in the report for R1's security-plan table.

# Part C — F2: shared campaign components (alone, second)

All in `components/campaigns/`. F2 reads F1's types, actions and texts and changes none of them. Labels inside these components come from F2's own section `campaignParts` (client components read it with `useTranslations`); vocabulary comes from `campaigns`. "Server" means an async server component: a client component receives it as a prop or child, never imports it. Every component gets an entry in `/dev/components` (ui-kit Part 6), named after it (`gallery.campaigns.<ComponentName>`), showing each of its states in both directions. F2 works alone after F1 has ended: a fault in an F1 file that blocks F2 is repaired by F2 in that file and listed in its report (the one-owner rule protects slices that run at the same time).

| # | Component — file | Kind | Props | Behaviour | Used by |
|---|---|---|---|---|---|
| C-1 | `CampaignStatusChip`, `ParticipantChip`, `ClipperStatusChip`, `ClientStatusChip`, `FundingStateChip` — `status-chips.tsx` | server | `{ status }` (`{ state }` for the last) | `StatusChip` with the tone from `lib/campaigns/tones.ts` and the text from `campaigns` | all |
| C-2 | `DefinitionList` — `definition-list.tsx` | plain | `{ items: { label: string; value: ReactNode; note?: ReactNode }[]; columns?: 1 or 2 }` | a `dl`; one column on phones, two from `md` when asked; figures keep `num` | all |
| C-3 | `RequestList`, `TermsList`, `ClipperTermsList` — `terms-list.tsx` | server | `RequestList { campaign, locale }` · `TermsList { campaign: CampaignRow; show: 'agency' or 'brand'; locale }` · `ClipperTermsList { campaign: ClipperCampaign; locale }` | definition lists with the labels of `campaigns.terms`. `RequestList`: objective, audience, category, platforms, requested budget. `TermsList`: pricing model, the rate and/or fixed reward it uses, rewards budget, fee model and fee amount, minimum views, the two caps or "no cap", start and end day, earning window, hold days, client review, audience rule; `agency` adds review reserve and the close-submissions percentage. `ClipperTermsList`: pricing model, rate, fixed reward, minimum views, caps, days, earning window, hold days, audience rule — **never** a budget or a fee (S3). `TermsList` renders nothing while `pricing_model` is null | U1, U3a, U3b, U4 |
| C-4 | `LongText` — `long-text.tsx` | plain | `{ ar: string; en?: string or null; locale }` | the reader's language, else Arabic marked `lang="ar" dir="rtl"`; line breaks kept; never interprets markup | F2, U1, U3, U4 |
| C-5 | `InstructionsView` — `instructions-view.tsx` | server | `{ versions: (TermsVersion or ClipperTerms)[]; current: number or null; accepted?: number or null; locale }` | the current version: number, publication moment, change note, body (`LongText`), hashtags (each shown with `#`, `dir="ltr"`), the disclosure requirement; "you accepted version N" when `accepted` is given; older versions newest first, each in a `Disclosure`; nothing when there is no version | U1, U3b, U4 |
| C-6 | `ContentUploader` (and the presentational `UploadRow` it exports for the gallery) — `content-uploader.tsx` | client | `{ campaignId: string; rules: UploadRules; itemsLeft: number }` | Before any attempt it states the accepted types, the limit of each class and how many items are left, and says that long raw footage is better added as a link. The person picks the kind, an optional title, and one or more files. Each file is a row: name, size, a native `progress`, and one state — waiting, sending (percent), checking, added, or refused with the sentence of the code (for `VALIDATION_FAILED`, the sentence of the field it names). Files go one at a time through `prepareUploadAction` (which also checks the kind and the title, so nothing is sent for a form the server would refuse) → `PUT` → `attachUploadAction` (B.5); `RATE_LIMITED` stops the queue, says in how many minutes to try again, and leaves the remaining rows waiting. A file of the wrong type or size is refused in the browser with the same sentence the server would give (a courtesy; the server checks again). A row can be cancelled while sending. After each added file `router.refresh()`. Progress is announced politely (`role="status"`), not on every percent | U1, U3a |
| C-7 | `LinkForm` — `link-form.tsx` | client | `{ campaignId: string }` | `useActionState(addLinkAction)`: `asset_url`, `asset_kind`, `asset_title`; empties itself on success | U1, U3a |
| C-8 | `ContentList`, `ClipperContentList` — `content-list.tsx` | server | `ContentList { items: ContentItem[]; can: { remove: boolean; toggle: boolean }; showVisibility: boolean; locale; empty: string }` · `ClipperContentList { items: ClipperContentItem[]; locale; empty: string }` | one row per item: kind, title, `FileLink` or an external link, who added it (name and side), the moment; `showVisibility` adds a "shown to clippers / hidden" chip; `can.toggle` adds show/hide (`ActionButton` → `setAssetVisibilityAction`); `can.remove` adds remove (`ActionButton` with a confirmation → `removeAssetAction`). The clipper list has kind, title and the link only. An item's `url` becomes a link only when it passes `httpUrl`; otherwise it is shown as text | U1, U3a, U4 |
| C-9 | `FileLink` — `file-link.tsx` | server | `{ fileId: string; title: string or null; mime: string; sizeBytes: number; locale }` | a plain anchor to `/api/files/<fileId>?l=<locale>` with the download icon, the type's short name and `formatFileSize`; the accessible name says "download" and the title. Nothing uploaded is ever rendered inline | C-8 |
| C-10 | `ActivityList` — `activity-list.tsx` | server | `{ entries: TimelineEntry[]; locale }` | in the order given (the loader gives newest first; the page puts a `Pager` with `param="activity"` under it); each entry: `formatDateTime`, the sentence of its `kind` from `campaigns.activity` (`created` with `on_behalf` true uses `created_on_behalf`; the sentence receives `subject` in `bdi`, the `campaigns.kind` word of `content_kind` and `terms_version` as values where the entry carries them, and stands without them where they are null — a client's removal entry has no name), the actor's name in `bdi` with the side chip (`campaigns.side`), from → to chips for a `state` entry, the reason or note as a quotation (except on a `state` entry that ends in `completed`: its `reason` is one of the words `manual`, `ended`, `budget_exhausted` and is shown through `campaigns.completion`, never quoted), `amount` when it is not null as `Amount` with the entry's `simulated`; an entry without an actor shows the system side; an unknown kind shows `campaigns.activity.other` | U1, U3a |
| C-11 | `Amount` — `amount.tsx` | server | `{ halalas: number or null; locale; simulated?: boolean }` | `formatAmount` + the currency word from `common`, `num`, `dir="ltr"`; `simulated` puts the `SimulatedChip` beside it; null shows a dash with a hidden "not set" | all |
| C-12 | `Pager` — `pager.tsx` | server | `{ pathname: string; query: Record<string, string or undefined>; page: number; hasPrevious: boolean; hasNext: boolean; param?: string; anchor?: string }` | previous / next links that keep the other query values; `param` (default `page`) names the address parameter, so that a second list on one page pages on its own (`activity`, `people`), and `anchor` is the id of the card both links return to; a `nav` with a label; renders nothing when there is one page; the arrow icon flips with direction | lists |
| C-13 | `FilterLinks` — `filter-links.tsx` | plain | `{ label: string; pathname: string; param: string; current: string or undefined; options: { value: string or undefined; label: string }[]; keep?: Record<string, string or undefined> }` | a labelled row of links, the current one marked `aria-current="true"`; choosing a filter drops `page`; scrolls sideways inside its own box on phones instead of wrapping (the page itself never scrolls sideways) | lists |
| C-14 | `ReasonDialog` — `reason-dialog.tsx` | client | `{ trigger: string; triggerVariant?; title: string; body?: ReactNode; reasonLabel: string; reasonHint?: string; confirm: string; pending: string; cancel: string; tone?: 'default' or 'danger'; action; hidden: Record<string, string> }` | a native `dialog` with a form on `useActionState`: a `reason` text area (3–1000) and the hidden fields. On a refusal it stays open, shows the code's sentence, the field's sentence and any list items, and keeps what was typed; on success it closes and focus returns to the trigger. `body` states the effect of the act | U1, U2, U3a |
| C-15 | `CommandButton` — `command-button.tsx` | client | `{ action; hidden: Record<string, string>; label: string; pending: string; variant?; confirm?: { question; yes; no } }` | as `ActionButton`, and on a refusal that carries list items it shows the sentence followed by `MissingList` | U1, U3a, U3b |
| C-16 | `MissingList` — `missing-list.tsx` | plain (uses `useTranslations('campaigns')`) | `{ title?: string; words: readonly MissingWord[] }` | a list of the words' texts; nothing when empty | C-14, C-15, U1, U3a |
| C-17 | `DayField` — `day-field.tsx` | plain | `{ name; label; defaultValue?: string; min?: string; hint?: string; error?: string; required?: boolean }` | a labelled `input type="date"` kept `dir="ltr"`; under it always the sentence that days are counted in Riyadh time | U3b |
| C-18 | `PercentField`, `WholeNumberField` — `number-fields.tsx` | plain | the props of `Field` without `type` | decimal / numeric keyboards, `dir="ltr"`, `num`; the percent field shows a `%` mark | U3b |
| C-19 | `PercentBar` — `percent-bar.tsx` | plain | `{ label: string; percent: number or null; valueText: string; emptyText: string }` | a native `progress` styled with tokens, the label and `valueText` visible; `emptyText` instead of a bar when null. No amount anywhere in it | U4 |
| C-20 | `LaterNote` — `later-note.tsx` | server | `{ items: ('clips' or 'views' or 'earnings' or 'invoices' or 'report' or 'refund' or 'clipper_detail' or 'top_up' or 'funding_correction')[] }` | one muted paragraph beginning with the `panel.planned.chip` chip and naming what comes in later modules | U1–U4 |
| C-21 | `DoneAlert` — `done-alert.tsx` | plain | `{ done: string or undefined; messages: Record<string, string> }` | `Alert tone="ok"` with the message of a known key; nothing otherwise | U1, U2, U3a |
| C-22 | `BackLink` — `back-link.tsx` | plain | `{ href; label: string }` | a text link with the arrow icon (flipped by direction), placed in `PageHeader`'s `action` on `[id]` pages | U1–U4 |
| C-23 | `PlatformMarks` — `platform-marks.tsx` | server | `{ platforms: Platform[] }` | the platforms' names from `platforms` as quiet chips; no logos | lists, C-3 |
| C-24 | `DraftForm` — `draft-form.tsx` | client | `{ mode: 'create' or 'edit'; panel: 'brand' or 'admin'; locale; orgId?: string; clients?: { id: string; name: string }[]; selectedClient?: string; campaign?: the seven draft values and `id` }` | the draft's fields (B.2) with `createDraftAction` or `updateDraftAction`; `clients` shows a `SelectField` named `org_id` (admin, create), otherwise `org_id` is hidden; the platforms are a `ChoiceGroup` of `Check`s, as `components/site/inquiry-form.tsx` does; the budget is an `AmountField`; in `edit` a quiet "saved" line after success; says that only the Arabic title and one platform are needed to save, and what review will need | U1, U3a |

**Also F2's:** `components/ui/icon.tsx` gains `download, external, plus, calendar, pause, play, bin, pencil, lock` (no other slice edits that file); `app/globals.css` only if `progress` cannot be styled with utilities, additions only. Gallery: `components/dev/campaign-gallery.tsx` (server; one block per component above with fixed sample data marked by `DemoChip`), `components/dev/campaign-demo.tsx` (client; local stand-in actions that refuse once and then succeed, so `ReasonDialog`, `CommandButton`, `LinkForm` and `UploadRow` show their states without touching the server; field names prefixed `g_` where a real form is not used; the uploader's entry is idle with sample rules, and becomes the live `ContentUploader` for a campaign when the gallery is opened with `?campaign=<id>`, which is how F2 tries a real upload — the gallery does not exist in production), one import and one element added to `app/[locale]/(dev)/dev/components/page.tsx`, and the group `campaigns` added to `gallery.json` in both languages.

**`campaignParts` key groups:** `draft` · `upload` · `link` · `content` · `file` · `instructions` · `activity` · `pager` · `filters` · `reason` · `command` · `day` · `number` · `percent` · `amount` · `later` · `back`.

**F2's files:** the 24 files above in `components/campaigns/` · `components/dev/campaign-gallery.tsx` · `components/dev/campaign-demo.tsx` · `components/ui/icon.tsx` (changed) · `app/globals.css` (only if needed) · `app/[locale]/(dev)/dev/components/page.tsx` (changed) · `lib/i18n/messages/{ar,en}/campaignParts.json` (filled) · `lib/i18n/messages/{ar,en}/gallery.json` (changed).

**Done when:** typecheck, lint and conventions pass; `/dev/components` on the dev server shows every entry in Arabic and English at 360 and 1440 with no console error and no layout break (a look-spec, screenshots kept in the scratch folder); with the keyboard alone one can open and close `ReasonDialog`, and operate `ContentUploader`, `LinkForm`, `FilterLinks`, `Pager`; a real file of each class was sent once through the live gallery entry (`?campaign=<id>` of a `campaignAt('draft')` campaign, signed in as its owner), each row reached "added", and a renamed HTML file was refused with the type sentence (say honestly if any of this could not be done).

# Part D — the screen slices (in parallel, on disjoint files)

Common to all five slices: read F1 and F2, change neither. Decide what to show with the functions of `lib/campaigns/offers.ts`. A refusal's sentence appears beside the control that caused it. A campaign, client or file that is not the reader's is a not-found; a loader that throws lands on the panels' error screen (B.6). An `[id]` that fails `isUuid` is a not-found before any loader runs; the loader that decides not-found runs first, the others then run together, not one after another. Each slice's **definition of done**: typecheck, lint and conventions report nothing in its files; every key of its section exists in both languages; each of its pages was opened on the dev server as every persona named for it, in Arabic and English, at 360 and 1440, in every state listed (look-specs, screenshots kept in the scratch folder, list of what was and was not looked at in the report); no console error and no blocked-content report; every action on the page was carried out once and the refusal of at least one was seen; every control works with the keyboard alone.

## D.1 — U1: the client's pages

**Files:** `app/[locale]/(panel)/brand/campaigns/page.tsx` · `app/[locale]/(panel)/brand/campaigns/new/page.tsx` · `app/[locale]/(panel)/brand/campaigns/[id]/page.tsx` · `app/[locale]/(panel)/brand/page.tsx` (changed) · `components/brand-campaigns/{campaign-table,campaign-stage,state-notes,send-for-review,funding-block}.tsx` · `lib/i18n/messages/{ar,en}/brandCampaigns.json`. Personas to look as: BO, BR, BM, BB.

**`/brand/campaigns`**

| Aspect | Content |
|---|---|
| Guard | `requireBrand('/brand/campaigns')`; `canRequest = brandCan(brand, 'request_campaign')` |
| Loaders | `brandCampaigns(brand.org_id, { show, page })` · `countCampaigns({ orgId, statuses: ['draft'] })` · `countCampaigns({ orgId, statuses: ['active', 'paused'] })` |
| Header | eyebrow: the organisation's name; title; action: "New campaign" → `/brand/campaigns/new`, only with `canRequest` |
| Stage | drafts waiting to be sent, as the figure; when there are none, the number of running campaigns; when the client has no campaign at all, an invitation to request the first (its button only with `canRequest`) |
| Sections | `FilterLinks` on `show` (current, past, all; default current) → `DataTable`: campaign (title as the link, code under it), state chip, platforms, budget (the agreed rewards budget once set, otherwise the requested one, each labelled), start – end days or "not set yet", last change → `Pager` |
| Empty and error | no campaign yet: `EmptyState` with the new-campaign action, or for a member without `canRequest` the sentence that the owner or a member with the permission can request one; nothing in this filter: the second empty state with a link to "all" |
| Phone | the table's stacked view; the state chip directly under the title |
| Text groups | `list.title`, `list.stage.*`, `list.filters.*`, `list.columns.*`, `list.empty.*` |

**`/brand/campaigns/new`** — guard `requireBrand(path, 'request_campaign')`; no loader. Stage: the three steps of a request (save a draft → add the content → send for review), no button. One card: `DraftForm mode="create" panel="brand" orgId={brand.org_id}`, followed by a quiet note that the budget typed is a request and that the agency proposes prices, fee and dates after review. Text group `new.*`.

**`/brand/campaigns/[id]`** — guard `requireBrand(path)`. Loaders: `brandCampaign(brand.org_id, id)` (null → `notFound()`), `campaignContent`, `campaignVersions`, `campaignTimeline(id, pageParam(activity))`, `timelineLatest(id, 'state', 'draft')` (only for a draft that carries a `status_reason`), `uploadRules` (only when `add_content` is offered), `campaignFunding` (only when `see_funding` is offered). `offers = brandOffers({ campaign, brand })`. Header: eyebrow the organisation's name; title; chip `CampaignStatusChip` (and `DemoChip` when `is_demo`); action `BackLink` to the list. Stage: the state in words and one sentence on what happens next and who acts (`page.next.<status>`); from `active` on, the number of clippers who joined (`stats.clippers_count`) — a count, never names (P11); a stage button only in `draft` with `submit` offered (it jumps to the send card).

| # | Section | Shown when | Content and actions |
|---|---|---|---|
| 1 | `DoneAlert` | `?done=created` | the draft was saved; next: add content, then send |
| 2 | State notes | see right | `draft` with a `status_reason`: the agency's note, who returned it and when (from `timelineLatest`; the note stands without them when it answers null) · `paused`, `cancelled`: the reason · `completed`: the completion reason from `campaigns.completion` · a pending pause request: when it was asked and its note |
| 3 | Details | `edit_draft` offered | `DraftForm mode="edit" panel="brand"` |
| 3′ | Your request | otherwise | `RequestList` |
| 4 | Content | always | `ContentList` (`can.remove` when `remove_content` is offered, no toggle, names shown) → with `add_content`: `ContentUploader`, `LinkForm`. After the draft stage, a line that content can still be added but only the agency removes it. From `approved` on: `showVisibility` (the chip only), and a line that what is added now reaches clippers once the agency releases it |
| 5 | Send for review (`id="send"`) | `submit` offered | `MissingList` of `missingForSubmit` when something is missing, then `CommandButton` → `submitCampaignAction`; the button is always there, the server's list wins |
| 6 | Commercial terms | not `draft` | `TermsList show="brand"`; while still unset, one line that the agency is preparing them |
| 7 | Instructions | not `draft` | `InstructionsView`; while there is no version, one line |
| 8 | Funding | `see_funding` offered and the state is `approved` or later | `funding-block`: the amount due line by line (rewards, fee, the VAT line worded by `campaigns.vatBase`, total), the amount received, `FundingStateChip`; every amount is `Amount simulated`; no action; `LaterNote` (`invoices`). On a `cancelled` or `settled` campaign: the due lines and, instead of the amount received, the client's refundable balance labelled as a balance across all its campaigns, with `LaterNote` (`refund`) |
| 9 | Actions | something offered | `request_pause` → `ReasonDialog` → `requestPauseAction` (the note goes to the agency; hidden while a request is pending) · `cancel` → `ReasonDialog tone="danger"` → `cancelCampaignAction` (the body says the campaign ends and cannot be reopened) |
| 10 | Activity | always | `ActivityList` and `Pager` (`param="activity"`, `anchor="activity"`, the id of this card) — the client sees who did what, by name and side (journey R5) |
| 11 | `LaterNote` | from `active` on | `clips`, `views`, `report` |

BM and BB get sections 2, 3′, 4 (read-only), 6, 7, 10, 11 — and 8 for BB. Phone: one column; the uploader's rows stack; long titles wrap. Text groups: `page.next.*`, `page.notes.*`, `page.request.*`, `page.content.*`, `page.send.*`, `page.terms.*`, `page.instructions.*`, `page.funding.*`, `page.actions.*`, `page.activity.*`, `page.done.*`.

**`/brand` (home, changed):** the empty state stops saying that requests are not built: with `canRequest` its action leads to `/brand/campaigns/new`, otherwise it shows `panel.brand.home.noPermission`; a link `panel.brand.home.openCampaigns` leads to the list. Only keys of `panel.brand.home` (F1) are used; nothing else on the page changes.

## D.2 — U2: the agency's clients and clippers

**Files:** `app/[locale]/(panel)/admin/clients/page.tsx` · `app/[locale]/(panel)/admin/clients/[id]/page.tsx` · `app/[locale]/(panel)/admin/clippers/page.tsx` · `components/admin-people/{client-form,client-table,application-item,clipper-table}.tsx` · `lib/i18n/messages/{ar,en}/{adminClients,adminClippers}.json`. Personas: CM, AO for clients; CY, CM, AO for clippers; FN must get a not-found on all three.

**`/admin/clients`**

| Aspect | Content |
|---|---|
| Guard | `requireAgency('/admin/clients', ['campaign_manager'])` |
| Loaders | `listClients({ status, page })` · `countClients('active')` · `countClients('suspended')` |
| Header | title; action: a link to the form card (`#new`) |
| Stage (compact) | the number of active clients; the number suspended when it is not zero |
| Sections | `FilterLinks` on `status` (all, active, suspended) → `DataTable`: client (Arabic name as the link, English name under it), `ClientStatusChip`, commercial registration (`dir="ltr"`), billing email (`dir="ltr"`), created → `Pager` → card `id="new"`: `client-form` in create mode (`createClientAction`; lands on the client's page) → one quiet line linking to `/admin/requests`: an inquiry becomes a client by creating it here (P14) |
| Empty | no client yet (points at the form); nothing in this filter |
| Text groups (`adminClients`) | `list.*`, `form.*` |

**`/admin/clients/[id]`** — same guard. Loaders: `client(id)` (null → `notFound()`), `listCampaigns({ orgId: id, page })`, `countCampaigns({ orgId: id })`. Header: eyebrow "Clients"; title the client's name; chip `ClientStatusChip`; action `BackLink`. Stage (compact): the client's state and the number of its campaigns; stage button "New campaign for this client" → `/admin/campaigns/new?client=<id>`, only while the client is active.

| # | Section | Content and actions |
|---|---|---|
| 1 | `DoneAlert` | `created`: the client exists; next, invite its first owner below |
| 2 | Details | `client-form` in edit mode → `updateClientAction` (the five fields; the two numbers and the email `dir="ltr"`) |
| 3 | Team | `TeamSection` of `components/team` with `orgId={id}`, `kind="brand"`, `selfId`, `canEdit` and `canInvite` (both true for the campaign manager; both false while the client is suspended, when the database refuses every team change), `inviteRoles` (`brand_owner`, `brand_member`), `invitePermissions` (the four). Above it one line: the invitation link appears once and is sent to the person by hand until notifications are built. While suspended: a line that invitations are closed |
| 4 | Campaigns | `DataTable` of the client's campaigns (title → `/admin/campaigns/<id>`, state, days) → `Pager` → the same new-campaign link; empty state when none |
| 5 | Account state | active: `ReasonDialog tone="danger"` → `setClientStatusAction` with hidden `status=suspended`; suspended: the recorded state and `ActionButton` with a confirmation → hidden `status=active`. The dialog states only effects verified in db-api §1.7 (members lose the client panel; invitations are refused) |

Text groups: `page.*`, `team.*`, `campaigns.*`, `state.*`, `done.*`.

**`/admin/clippers`**

| Aspect | Content |
|---|---|
| Guard | `requireAgency('/admin/clippers', ['community', 'campaign_manager'])`; `canSuspend = agencyHas(context, ['campaign_manager'])` |
| Loaders | `pendingApplications()` · `listClippers({ status, page })` |
| Stage (compact) | the number of applications waiting for a decision, or that none is waiting |
| Applications card | one `application-item` per application: display name, full name, email (`dir="ltr"`), country and city, bio, the answers (labels from the existing `application` section), sample links (external; a link only when it passes `httpUrl`, otherwise text), the day it was sent. Actions: accept — `ActionButton` with a confirmation → `decideApplicationAction` with hidden `decision=approved`; reject — `ReasonDialog` → hidden `decision=rejected` (the hint says the applicant reads this reason) |
| Clippers card | `FilterLinks` on `status` (all, approved, suspended, applied, banned) → `DataTable`: display name, `ClipperStatusChip`, country and city, approved on, the suspension reason when suspended; with `canSuspend`: suspend — `ReasonDialog tone="danger"` → `suspendClipperAction` on an approved clipper (the hint says the clipper reads this reason); reinstate — `ActionButton` with a confirmation → `reinstateClipperAction` on a suspended one; nothing on `applied` or `banned` → `Pager` → `LaterNote` (`clipper_detail`) |
| Empty | no application waiting; no clipper yet; nothing in this filter |
| Text groups (`adminClippers`) | `stage.*`, `applications.*`, `clippers.*`, `suspend.*`, `empty.*` |

CY sees both cards without suspend or reinstate. More than 200 waiting applications cannot be paged (the reader has no paging): show a line when exactly 200 came back. Phone, all three pages: tables stacked, each application a card of its own, dialogs full width, email addresses allowed to break.

## D.3 — U3a: the agency's campaign pages

**Files:** `app/[locale]/(panel)/admin/campaigns/page.tsx` · `app/[locale]/(panel)/admin/campaigns/new/page.tsx` · `app/[locale]/(panel)/admin/campaigns/[id]/page.tsx` · `components/admin-campaigns/{campaign-table,campaign-stage,section-nav,pause-request,request-section,approval-section,lifecycle-section,content-section,participants-section}.tsx` · `lib/i18n/messages/{ar,en}/adminCampaigns.json`. Personas: CM, AO, FN; CY must get a not-found. **First act:** the `[id]` page with its guard, loaders, header, stage and U3b's three sections wired with their props (rows 5, 6 and 8 below), before any section of its own, so that U3b can look at its work on the real page.

**`/admin/campaigns`** — guard `requireAgency('/admin/campaigns', ['campaign_manager', 'finance'])`; first `await upkeep()`. Loaders: `listCampaigns({ status, page })`, `countCampaigns({ statuses: ['in_review'] })`, `countCampaigns({ statuses: ['approved'] })`. Header: title; action "New campaign" only with `agencyHas(context, ['campaign_manager'])`. Stage (compact): campaigns in review as the figure, and one line with the number approved and waiting for funding or activation. Sections: `FilterLinks` on `status` (all and the eight states) → `DataTable`: campaign (title as the link, code), client, `CampaignStatusChip` plus a "pause requested" chip when `pause_requested_at` is set, budget (agreed or requested, labelled), days, last change → `Pager`. Empty: none yet (with the new-campaign action for CM); nothing in this filter. Text group `list.*`.

**`/admin/campaigns/new`** — guard `requireAgency(path, ['campaign_manager'])`. Loader `activeClients()`; `?client=<id>` preselects that client when it is in the list. Stage (compact): the campaign is created on the client's behalf and the client sees who created it. Card: `DraftForm mode="create" panel="admin" clients selectedClient`. No active client → `EmptyState` linking to `/admin/clients`. Text group `new.*`.

**`/admin/campaigns/[id]`** — guard `requireAgency(path, ['campaign_manager', 'finance'])`; first `await upkeep()`. Loaders: `agencyCampaign(id)` (null → `notFound()`), `campaignContent`, `campaignVersions`, `campaignTimeline(id, pageParam(activity))`, `timelineLatest(id, 'pause_requested')` (only while a request is pending), `campaignFunding`, `fundingRecords`, `uploadRules`, `campaignParticipants(id, pageParam(people))` (from `active` on), `termsDefaults` (when `set_terms` is offered). `offers = agencyOffers({ campaign, roles: context.agency_roles, funded: funding?.funded ?? false })`. Header: eyebrow the client's name; title; chips `CampaignStatusChip`, `DemoChip`; action `BackLink`. Stage (compact, `titleAs="h2"`): the state and what the agency does next (`page.next.<status>`; a finance wording for `approved` and `completed`).

| # | Section (`id`) | Shown when | Content and actions |
|---|---|---|---|
| 1 | `DoneAlert` | `?done=created` | the draft exists; add content and send it for review, or leave it to the client |
| 2 | `section-nav` | always | in-page links to the cards below; scrolls sideways on phones |
| 3 | `pause-request` | `answer_pause_request` offered | the client's note, when it was asked (`pause_requested_at`) and by whom (the `actor_name` of `timelineLatest`; left out when it answers null) → "Pause" (`ReasonDialog` → `pauseCampaignAction`) and "Dismiss" (`ActionButton` with a confirmation → `dismissPauseRequestAction`) |
| 4 | `request` | always | `RequestList`. In `draft` with `edit_draft`: `DraftForm mode="edit" panel="admin"`, then `MissingList` of `missingForSubmit` and `CommandButton` → `submitCampaignAction`. In review with `return`: `ReasonDialog` "Return with a note" → `returnCampaignAction` (the hint says the client reads the note) |
| 5 | `terms` | not `draft` | U3b's `TermsSection` with `canEdit = offers.includes('set_terms')` and `defaults` |
| 6 | `instructions` | not `draft` | U3b's `InstructionsSection` with `mode` = `first` (`publish_first`), `next` (`publish_next`) or `read` |
| 7 | `approval` | `approve` offered | `MissingList` of `missingForApproval`, one sentence on what approval fixes for good (budget, fee, pricing model), `CommandButton` with a confirmation → `approveCampaignAction` |
| 8 | `funding` | `approved` or later | U3b's `FundingSection` with `can = { record, confirm, settle }` taken from `offers` |
| 9 | `lifecycle` | one of its actions offered | `activate`: the items of `activationBlockers` when there are any, and `ActionButton` → `activateCampaignAction` · `pause`: `ReasonDialog` → `pauseCampaignAction` (the hint says the client reads this reason; clippers do not) · `resume`: `ActionButton` → `resumeCampaignAction` · `complete`: `ActionButton` with a confirmation that says submissions stop and settlement follows → `completeCampaignAction` · `cancel`: `ReasonDialog tone="danger"` → `cancelCampaignAction` (the client reads the reason; before the campaign ran, the body says that any funding returns in full to the client's refundable balance); for a running campaign (AO only) its body states P7 |
| 10 | `content` | always | `ContentList` with `can` from `remove_content` and `toggle_content`, `showVisibility` → with `add_content`: `ContentUploader`, `LinkForm` |
| 11 | `participants` | `active` or later | the number joined; `DataTable`: clipper, `ParticipantChip`, the version accepted (a chip when it is behind the current one), joined on, `ClipperStatusChip`; with `remove_participant` on a `joined` row: `ReasonDialog` → `removeParticipantAction` (the hint says the clipper reads the reason) → `Pager` (`param="people"`, `anchor="participants"`) |
| 12 | `activity` | always | `ActivityList` → `Pager` (`param="activity"`, `anchor="activity"`) |
| 13 | `LaterNote` | always | `clips`, `views`, `earnings`, `report`, `top_up`, `funding_correction` |

FN sees every card and is offered only what `FundingSection` offers. Phone: cards in one column, tables stacked, dialogs full width. Text groups: `list.*`, `new.*`, `page.next.*`, `page.nav.*`, `page.pauseRequest.*`, `page.request.*`, `page.approval.*`, `page.lifecycle.*`, `page.content.*`, `page.participants.*`, `page.done.*`.

## D.4 — U3b: terms, instructions and funding sections

**Files:** `components/admin-campaign-deal/{terms-section,terms-form,instructions-section,instructions-form,funding-section,funding-form}.tsx` · `lib/i18n/messages/{ar,en}/adminCampaignDeal.json`. **First act:** create the three section files exporting the components below with these exact props and an empty card, so that U3a's page compiles; then fill them. U3b looks at its sections on U3a's `[id]` page, which U3a wires first (D.3); it creates no page of its own.

| Component (server) | Props | Card `id` |
|---|---|---|
| `TermsSection` | `{ campaign: CampaignRow; canEdit: boolean; defaults: { close_submissions_pct: number; earning_window_days: number; hold_days: number } or null; locale }` | `terms` |
| `InstructionsSection` | `{ campaign: CampaignRow; versions: TermsVersion[]; mode: 'first' or 'next' or 'read'; locale }` | `instructions` |
| `FundingSection` | `{ campaign: CampaignRow; funding: Funding or null; records: FundingRecord[]; can: { record: boolean; confirm: boolean; settle: boolean }; locale }` | `funding` |

**`TermsSection`.** Saved terms are shown with `TermsList show="agency"`. With `canEdit`, `terms-form` (client, `setTermsAction`): groups in this order — pricing (`pricing_model` as a `SelectField` with no choice made at first — the kit has no radio group; `rate_per_1000` and `fixed_reward` as `AmountField`s, the one the model does not use hidden once the choice is made and labelled "not used by this model" without scripting); budget and fee (`rewards_budget`; `fee_type` as a `SelectField` with `fee_percent`, `fee_fixed`, `fee_minimum` shown the same way); limits (`min_views` as `WholeNumberField`; `clip_cap`, `clipper_cap` as `AmountField`s, empty meaning no cap); days (`starts_on`, `ends_on` as `DayField`s); review and timing (`review_reserve_pct`, `close_submissions_pct` as `PercentField`s; `earning_window_days`, `hold_days` as `WholeNumberField`s, each with the agency's current default as a hint when `defaults` is given); `client_can_review` (`Check`); `audience_rule` (`TextAreaField`). Empty the first time (S4); afterwards filled from the saved row (days through `riyadhDayOf`). After a save the fee the server computed is shown (`fee_amount`). Without `canEdit` and after approval: one line that budget, fee and pricing model are fixed, and that prices and limits change only with a new version of the instructions.

**`InstructionsSection`.** `InstructionsView` of all versions. `mode="first"`: `instructions-form` with `body_ar`, `body_en`, `hashtags`, `disclosure`, and `change_note` (offered from the second version on), filled from the latest version when there is one; a line that any number of versions can be published before approval. `mode="next"`: the same with `change_note` required and the prices and limits the pricing model uses (`rate_per_1000`, `fixed_reward`, `min_views`, `clip_cap`, `clipper_cap`) filled with the current values; above the button a notice that joined clippers are notified and must accept the new version, and that budget, fee, pricing model and dates cannot change. On success: "version N published".

**`FundingSection`.** In order: the amount due — rewards, fee, the VAT line (the sentence of `campaigns.vatBase.<vat_base>`; an amount only when one was calculated), total; the amount received for this campaign, the client's funding balance (labelled as a balance across all of the client's campaigns, because confirmation checks that balance, not this campaign's receipts) and `FundingStateChip` (`fundingStateOf`); the records (`DataTable`: amount, method, record state, moment); every amount is `Amount simulated`, and one sentence says no real money moved. With `can.record` while not funded: `funding-form` (client, `recordFundingAction`): `amount` with the total due as a hint (not pre-filled), and a hidden `idempotency_key` that the section makes with `randomUUID()` when it renders and the form keeps in its state, so a retry after a refusal repeats the key; the form is keyed by the number of records so that a recorded payment starts a new key. When the state is already `ready`, the record form sits closed inside a `Disclosure` ("record another payment"), so that the amount due is not entered twice by mistake. With `can.confirm`: `CommandButton` with a confirmation → `confirmFundingAction`, offered when the state is `ready`, otherwise a line saying what is still short. With `can.settle`: what settlement does (the unspent remainder returns to the client's refundable balance; the campaign is locked), then `CommandButton` with a confirmation → `settleCampaignAction` (a refusal lists its blockers; the success message states the amount returned, from the action's answer); once settled, or cancelled: the client's refundable balance (`funding.refundable`, labelled as a balance across all of the client's campaigns) and `LaterNote` (`refund`). On a cancelled campaign the amount-received line is not shown (the records stay listed): what was received has moved to the refundable balance. `funding` null → one line that funding figures appear once the terms are set.

Personas: CM (terms, instructions), FN (funding, settle), AO (all). Text groups (`adminCampaignDeal`): `terms.*`, `instructions.*`, `funding.*`, `settle.*`. Phone: every group of fields in one column; the fee and pricing choices stack; the records table in its stacked view.

## D.5 — U4: the clipper's pages

**Files:** `app/[locale]/(panel)/clipper/campaigns/page.tsx` · `app/[locale]/(panel)/clipper/campaigns/[id]/page.tsx` · `app/[locale]/(panel)/clipper/page.tsx` (changed) · `components/clipper-campaigns/{campaign-card,standing-notice,state-notice,join-form}.tsx` · `lib/i18n/messages/{ar,en}/clipperCampaigns.json`. Personas: CL, CA (application not sent, pending, rejected), CS. Phone first: these pages are designed at 360 and then widened.

**`/clipper/campaigns`**

| Aspect | Content |
|---|---|
| Guard | `requireClipper('/clipper/campaigns')`; `standing = context.clipper.status` |
| Loaders | `clipperCampaigns({ platform, page })` for `approved` and `suspended`; `myClipperApplication(context.user_id)` (it exists, in `lib/panel/data.ts`) for `applied`; `myClipperProfile()` for `suspended` (its reason is shown) |
| Stage | approved: the number of campaigns open to join on this page; otherwise the standing in one sentence |
| Sections | `standing-notice` (applied: not sent, under review, or not accepted — each with a link to `/clipper/application`; suspended: the reason, joining is closed, campaigns already joined stay below; banned) → `FilterLinks` on `platform` (all and the five) → cards, one column on phones, two from `md`, three from `desk`: title, the client's name, `PlatformMarks`, the reward (rate per 1,000 views and/or fixed reward as `Amount`), `PercentBar` of `budget_remaining_pct`, the end day, chips for paused, joined / left / removed, "instructions changed", "closed to new clippers"; the whole card is one link → `Pager` → `LaterNote` (`clips`, `earnings`) |
| Empty | approved and nothing listed; nothing for this platform |
| Text groups | `list.*`, `standing.*`, `card.*` |

**`/clipper/campaigns/[id]`** — guard `requireClipper(path)`. Loader `clipperCampaign(id)`: null → an approved clipper gets `notFound()`, any other standing (`applied`, `suspended`, `banned`) gets `standing-notice` in the normal frame, which says nothing about the campaign; `{ kind: 'gone' }` → the frame with the "no longer available" notice and a link back (in both cases the frame keeps the page's one `h1` and one `Stage`, whose sentence is the notice's first line); `{ kind: 'visible' }` → the page below, with `clipperContent(id)` when `download` is offered. `view = clipperViewOf({ row, standing, now })`, `offers = clipperOffers(view, row)`. Header: eyebrow the client's name; title; chips: the campaign's state and the participation; action `BackLink`. Stage: the reward as the figure (both figures for `hybrid`), under it `PercentBar` of the remaining budget; a stage button that jumps to the join card when `join` or `accept_new_version` is offered. Sections: `state-notice` → "Terms" (`ClipperTermsList`) → "Instructions" (`InstructionsView` with `accepted`) → join card (`id="join"`, when offered): `join-form` (client, `joinCampaignAction`; hidden `campaign_id` and `terms_version` = the version shown on this page; a `Check` named `accept_terms` whose label names that version; the button reads "Accept and join" or "Accept the new version") → "Content": `ClipperContentList` when `download` is offered (or a line that nothing was shared yet); before joining, the sentence that content can be downloaded after joining → leave (`ActionButton` with a confirmation → `leaveCampaignAction`) when offered → `LaterNote` (`clips`, `views`, `earnings`).

| `view` | `state-notice` says | Offered |
|---|---|---|
| `open` | open; read the instructions and join | `join` |
| `closed` | no longer taking new clippers (submissions closed or the end day passed) | – |
| `joined` | you are in; when the campaign is paused, that it is paused | `download`, `leave` |
| `terms_changed` | the instructions changed: version N replaces the one you accepted, with its change note | `accept_new_version`, `download`, `leave` |
| `left` | you left this campaign; you may join again while it is open | `join` when the campaign is active and open |
| `removed` | the agency removed you from this campaign, with the reason (`removalReason`; the sentence stands without it when it is null) | – |
| `ended` | the campaign has ended (`completed`, `settled`) | – |
| `suspended` | your account is on hold — or banned, each with its own sentence — and nothing can be done here for now | – |

Never on these pages: any amount of budget, the fee, the client's requested budget, a reason for a state change other than the clipper's own removal. Text groups: `page.state.*`, `page.terms.*`, `page.instructions.*`, `page.join.*`, `page.content.*`, `page.leave.*`, `page.gone.*`.

**`/clipper` (home, changed; X47):** an applicant whose application was **rejected** is told so (`panel.clipper.home.rejectedTitle`, `rejectedBody`) with a link `viewApplication` to `/clipper/application`, where the note is shown and a new application may be sent (the database allows applying again), instead of being told to complete an application; an applicant with no application keeps today's text; a pending one keeps today's text; an approved clipper's empty state uses the reworded `emptyTitle` / `emptyBody` and a link `browseCampaigns` to `/clipper/campaigns`. Only keys of `panel.clipper.home` (F1) are used.

# Part E — integration, tests, documents (each alone, in this order)

## E.1 — I1: integration

From its stage on, I1 may change any Module 4 file to repair a fault between slices, and lists every such change.

| Step | What |
|---|---|
| 1 | The seven section files are filled, with identical keys in both languages; `lib/i18n/messages/index.ts` is current (run `npm run i18n:index`; it should change nothing). |
| 2 | The five menu items open their pages for the roles of A.1 and for nobody else; the catch-all pages no longer answer for them. |
| 3 | `tests/e2e/site.spec.ts` (around lines 227–240): the "not built" check moves from `/brand/campaigns` to a section that is still planned (`/brand/clips`); the not-found checks stay as they are. |
| 4 | `npm run verify` (typecheck, lint, conventions, unit tests, database tests, production build); output kept. On that build: the response header carries exactly `connect-src 'self' <Supabase origin>`, and `img-src` and `media-src` are as before. |
| 5 | The walk: every page of A.1, as every persona of A.3 that may open it and one that may not, in Arabic and English, at 360 and 1440, with a campaign in each of the eight states (made with `campaign-world`), including: a real upload of each class and one refused file; a download through `/api/files/[id]`; each `ReasonDialog` refused once and accepted once; the suspended-organisation notice; the rejected applicant's home. |
| 6 | Across slices: one word per thing and one tone per state (A.4); the HTML of both clipper pages contains neither the formatted rewards budget nor the fee of the campaign shown (S3); every funding amount has its simulated chip; no page shows a figure this module does not maintain; no console error, no blocked-content report during an upload. |

**Files:** `tests/e2e/site.spec.ts` (changed) · whatever it repairs. **Done when** `npm run verify` passes and the walk's findings are either fixed or listed as open.

## E.2 — T1: stack tests through the real services

T1 runs `npm run test:stack`, which empties the shared database: it works alone. It imports the pure and server modules of F1 directly (F1 already aliased `server-only` to an empty module in `vitest.config.ts`) and leaves F1's `tests/stack/upload-smoke.test.ts` as it is.

**Files:** `tests/stack/campaign-commands.test.ts` · `tests/stack/campaign-refusals.test.ts` · `tests/stack/upload-path.test.ts`. Sample files come from F1's `tests/support/sample-files.ts`.

| File | Asserts, each call made with the persona's own token through the Data API |
|---|---|
| `campaign-commands` | every arrow of db-api §3.1 once, by a persona allowed to fire it, including a draft created by CM on the client's behalf; the two list refusals with their words in the database's order (`CAMPAIGN_INCOMPLETE`, `TERMS_INCOMPLETE`), and `SETTLE_BLOCKED` with a clip in review inserted by SQL (this module cannot submit one); a settlement that returns the unspent budget, and the refusal to settle a campaign cancelled before it ran (its `campaign_funding().funded` is false; it is true for one cancelled while running, which can be settled once); the output of `termsPayload`, `requirementsPayload` and `changesPayload` (imported from `lib/validation/campaigns.ts`) is accepted by the database for each pricing and fee model; a repeated funding key; `TERMS_OUTDATED` on a join with an old version; pause request, dismissal, pause, resume; a new version with a changed rate and a removed cap; the readers the loaders use (`campaign_content`, `campaign_timeline` with kind, name and side for both sides — the amount null for a member without `view_billing`, the removed clipper's name null for the client —, `campaign_funding`, `campaign_participants_list`, `upload_rules`) return the shapes of `lib/campaigns/types.ts`, and every `kind` the timeline returns during the walk is one of the list in A.4; what the application relies on in d0-contract's changes — showing or hiding content on a closed campaign is `INVALID_STATE`, approval rewrites the `terms` snapshot of the current instructions version, a removed clipper reads `removal_reason` on their own row, `session_context()` lists a suspended client under `suspended_brands` and not under `brands` —; the timeline asked newest first with a range returns the newest entries, filtered on `kind` it returns the newest entry of that kind, and the participants reader accepts a range; `runDueCampaigns()` completes a campaign whose end has passed |
| `campaign-refusals` | BM cannot create, submit or cancel (`FORBIDDEN`); another client's owner gets `NOT_FOUND`; FN cannot return, set terms, approve or activate; CM cannot record or confirm funding or settle; CM cannot cancel a running campaign; CY cannot suspend or reinstate; CA cannot join (`CLIPPER_NOT_APPROVED`); a removed clipper cannot rejoin; CL reads no row of `campaigns`, `funding_records`, `campaign_terms_versions`, and `clipper_campaigns` has none of the columns of S3; a member of a suspended client reads nothing; an anonymous caller gets nothing; a signed-in person cannot call `cmd_file_attest`, `cmd_file_release`, `cmd_run_due_campaigns` or `upload_orphans` |
| `upload-path` | for each of the six types: `prepareUpload` as BO → `PUT` of real bytes to the signed address → `attachUpload` → the `files` row carries the recognised type and the real size → `openFile` → the signed address returns the same bytes with an attachment header and the expected file name. The lies: HTML sent as `image/png` → `FILE_TYPE_NOT_ALLOWED` and the object is gone from storage; JPEG bytes sent as `image/png` → refused and gone (P21; the ranged read reports the stored type `image/png`); a file above its class limit (the limit lowered through the setting `upload_limits_mb` for the test and restored after) → refused, nothing left behind; a path that was never prepared → storage makes no signed address for it and `attachUpload` answers `UPLOAD_NOT_FOUND`; a path prepared by somebody else → no signed address for the second person, and their `attachUpload` of the first person's valid object is refused with `UPLOAD_NOT_FOUND` while the object stays in storage and its owner can still attach it; a person who cannot see the campaign gets `NOT_FOUND` before the secret key is used; with the campaign full, the owner's attach is `TOO_MANY_FILES` and the object is gone, while another person's attach of such an object is `UPLOAD_NOT_FOUND` and the object stays (the order of the database's refusals, on which the discard rule of B.5 rests); the same path attached twice → the second is refused; a path of another campaign → `VALIDATION_FAILED`; an address made in time still takes the file after the ticket's 15 minutes (the ticket's `expires_at` moved back with SQL). Then: removing the item removes the object; `openFile` is null for a clipper who has not joined, for a hidden item and for a stranger, and a URL for a joined clipper, and each successful opening leaves a `file.opened` row in the audit log; an unattached object whose `created_at` was moved back two hours with SQL is removed by `sweepStaleUploads({ olderThanHours: 1 })`, while a fresh unattached object and every attached one stay (the reader never lists anything younger than an hour); `countAttempt('file_upload', subject)` refuses the attempt after the bucket's limit |

**Done when** `npm run test:stack` passes twice in a row; every refusal the brief names that could not be produced is listed with the reason.

## E.3 — T2: browser journeys, quality checks, reference screenshots

**Files:** `tests/e2e/campaigns.spec.ts` · `tests/e2e/campaigns-behalf.spec.ts` · `tests/e2e/fixtures.ts` (changed: `makeBrandMember(orgId, permissions)`, `makeClipper('suspended')`, and the re-export of `campaign-world`) · `tests/e2e/quality.spec.ts` (changed) · `tests/e2e/screenshots.spec.ts` (changed). Files are given to the page as buffers from `tests/support/sample-files.ts`. Every step also holds: no console error (`watchConsole`), no blocked-content report.

**Journey R1, first part — `campaigns.spec.ts`**

| # | Persona | Does | Assertion |
|---|---|---|---|
| 1 | BO, Arabic | opens `/brand/campaigns`, starts a new campaign with a title, two platforms, an objective and a budget | lands on the campaign's page; chip «مسودة»; the saved message |
| 2 | BO | presses "send for review" with no content | the page stays a draft and lists «مادة خام واحدة على الأقل، ملفاً أو رابطاً» |
| 3 | BO | uploads a small MP4 as raw footage, adds a link as the brief | the file row passes through sending to added; the content list shows both items with BO's name |
| 4 | BO, keyboard only | sends for review | chip «قيد المراجعة»; the edit form and the remove buttons are gone |
| 5 | CM | finds it under the in-review filter of `/admin/campaigns`, opens it, returns it with a note | chip «مسودة» on the agency's page |
| 6 | BO | opens the campaign | the note and CM's name are shown; edits the objective; sends again |
| 7 | CM | tries to approve | refusal listing «الشروط التجارية» and «نسخة أولى من التعليمات» |
| 8 | CM | fills every field of the terms form (start today), saves; publishes version 1 of the instructions; approves | the terms card shows the computed fee; version 1 is shown; chip «معتمدة» |
| 9 | BO, switches to English on the campaign page | reads terms and funding | chip "Approved"; terms read-only; the funding card shows the total due with the Simulated chip and the sentence that VAT was not calculated; no cancel control is offered (P15) |
| 10 | BM | opens the same campaign | sees terms and activity, no funding card, no action |
| 11 | FN | opens the campaign, records a simulated payment of the total, confirms | the record is listed; state «مموَّلة»; FN is offered no activation |
| 12 | CM | activates | chip «نشطة» |
| 13 | CL, 360 px wide | opens `/clipper/campaigns` | the card shows the reward and a percentage bar; the page's text contains neither the rewards budget nor the fee |
| 14 | CL, keyboard only | opens the campaign, presses join without ticking | the sentence of `accept_terms`; then ticks and joins: the joined notice |
| 15 | CL | downloads the raw footage | a download starts and its file name ends in `.mp4` |
| 16 | CM, then BO | open the campaign | CM's participants table lists CL; BO sees "1" clipper and no name |
| 17 | CM | pauses with a reason, then resumes | while paused: BO sees «متوقفة مؤقتاً» with the reason, CL sees the paused notice; after resuming all three show «نشطة» |
| 18 | CA | opens `/clipper/campaigns` | the standing notice, no campaign |

**Journey R5 — `campaigns-behalf.spec.ts`**

| # | Persona | Does | Assertion |
|---|---|---|---|
| 1 | CM | creates a client on `/admin/clients` | lands on the client's page with the reminder to invite its owner |
| 2 | CM | invites the first owner by email | the invitation link is shown once |
| 3 | new person | follows the link and completes the Module 2 invitation steps | is the client's owner; `/brand/campaigns` shows the empty state |
| 4 | CM | "new campaign for this client": saves a draft, uploads a PDF as the brief, adds a link as raw footage | the client's name is preselected; the content list shows both items with CM's name and the agency side |
| 5 | client owner | opens `/brand/campaigns` and the campaign | the campaign is listed; the activity shows that CM created it on the client's behalf, by name, and each content item names CM and «الوكالة» |
| 6 | client owner | edits the title and sends for review | the activity shows the owner's own name with «العميل» |
| 7 | client owner, English | reads the activity | the same entries with the English side names |
| 8 | CM | suspends the client with a reason | the client's page shows it suspended; invitations are closed |
| 9 | client owner | opens `/brand/campaigns` | is taken to the suspended notice, which names the organisation |
| 10 | CM, then client owner | reactivates; the owner opens the list | the list is back |

**Quality checks** (`quality.spec.ts`; each page in both languages, at both widths, with the checks the file already applies to panel pages). The security-header test changes to expect exactly `connect-src 'self' <Supabase origin>`.

| Page | As | Data it needs |
|---|---|---|
| `/brand/campaigns`, `/brand/campaigns/new` | BO | one draft and one active campaign |
| `/brand/campaigns/[id]` | BO | a draft with one file and one link; an active campaign |
| `/admin/clients`, `/admin/clients/[id]` | CM | two clients, one suspended; the open one has an owner and a campaign |
| `/admin/clippers` | CY | one pending application, one approved and one suspended clipper |
| `/admin/campaigns`, `/admin/campaigns/new` | CM | campaigns in review, approved and active; one active client |
| `/admin/campaigns/[id]` | CM on a campaign in review; FN on an approved one; CM on an active one with a participant and a pause request | as named |
| `/clipper/campaigns` | CL; CA | one open campaign |
| `/clipper/campaigns/[id]` | CL before joining; CL joined | an active campaign with one visible file |
| `/account/suspended` | the owner of a suspended client | one suspended client |

**Reference screenshots** (`screenshots.spec.ts`; Arabic and English, 360 and 1440, as the file does today). The existing `brand-section-not-built` moves to `/brand/clips`.

| Name | Page, persona, data |
|---|---|
| `brand-campaigns`, `brand-campaigns-empty` | the list as BO with campaigns in four states; as a new BO |
| `brand-campaign-new` | the form as BO |
| `brand-campaign-draft`, `brand-campaign-returned`, `brand-campaign-in-review`, `brand-campaign-approved`, `brand-campaign-active`, `brand-campaign-cancelled` | the campaign page as BO in each of those states (returned = a draft with the agency's note; approved shows the funding card; active has one clipper and a pending pause request) |
| `admin-clients`, `admin-client`, `admin-client-suspended` | as CM |
| `admin-clippers`, `admin-clippers-community` | as CM and as CY, with one pending application, one approved and one suspended clipper |
| `admin-campaigns`, `admin-campaign-new` | as CM |
| `admin-campaign-draft`, `admin-campaign-in-review`, `admin-campaign-active`, `admin-campaign-settled` | as CM (in review with the terms form filled; active with a participant and a pause request) |
| `admin-campaign-approved-finance`, `admin-campaign-completed-finance` | as FN (the funding form; the settle block) |
| `clipper-campaigns`, `clipper-campaigns-applicant` | as CL with two open campaigns; as CA |
| `clipper-campaign-open`, `clipper-campaign-joined`, `clipper-campaign-terms-changed`, `clipper-campaign-removed`, `clipper-campaign-ended` | as CL in each view |
| `account-suspended-organisation` | the owner of a suspended client |

**Done when** `npm run verify:stack` passes (it empties the database: T2 works alone), and the screenshots were looked at one by one; anything that looks wrong is fixed or listed.

## E.4 — R1: documents (last)

| File | What |
|---|---|
| `docs/reports/MODULE-04-REPORT.md` | in Arabic, in the shape of `MODULE-03-REPORT.md`: what was built, what was tested and what it printed, what was not tested, the provisional decisions P1–P23, the open questions |
| `PROGRESS.md` | the state at the end of the module, the test results, the provisional decisions waiting for the owner, the exact next step (Module 5) |
| `docs/specs/*.md` | only where this module changed a fact: the stale statements listed in db-api §9.10 and req §8; in `SECURITY-PLAN.md` the table of secret-key functions (the five added to `system.ts`), the one exception to "the browser talks to this server only" (the signed upload address and `connect-src`), the file-access record written by `cmd_file_open`, and the rule that uploaded files are only downloaded |
| `platform/README.md`, `platform/docs/DEVELOPER-GUIDE.md` | the upload path and its files; `lib/action-helpers.ts`; `tests/support/campaign-world.ts`; that `test:stack` empties the local database; that field sentences no longer need a list in `use-form-messages`; the new sections of the navigation |

R1 does not change `CLAUDE.md` unless the lead says so (that file changes only with an approved decision). The repository is public: no secrets, no client data, no names of models, no session links in any document.

# Part F — slices and open risks

| Id | Title | Stage | Owns (under `platform/` unless it starts with `docs/` or `platform/`, or is `PROGRESS.md`) | Depends on |
|---|---|---|---|---|
| D0 | database | 0 | `supabase/migrations/**` · `supabase/tests/**` · `tests/stack/storage.test.ts` · `lib/supabase/database.types.ts` | – |
| F1 | server foundation | 1 | `lib/campaigns/**` · `lib/validation/campaigns.ts` · `lib/action-helpers.ts` · `lib/dates.ts` · `lib/format.ts` · `lib/errors.ts` · `lib/auth/{context,guards,permissions}.ts` · `lib/panel/nav.ts` · `lib/supabase/system.ts` · `proxy.ts` · `components/auth/use-form-messages.ts` · `app/api/files/**` · `app/[locale]/(panel)/error.tsx` · `app/[locale]/(auth)/account/suspended/page.tsx` · `lib/i18n/messages/*/{campaigns,errors,fieldErrors,panel,auth}.json` · `lib/i18n/messages/index.ts` · `tests/support/{campaign-world,sample-files,server-only}.ts` · `tests/stack/upload-smoke.test.ts` · `vitest.config.ts` · `tests/unit/**` (it also creates the seven empty section pairs, which belong to their slices from then on; `lib/supabase/database.types.ts` only by regeneration, if a name is missing) | D0 |
| F2 | shared components | 2 | `components/campaigns/**` · `components/dev/campaign-*.tsx` · `components/ui/icon.tsx` · `app/globals.css` (additions only, if needed) · `app/[locale]/(dev)/dev/components/page.tsx` · `lib/i18n/messages/*/{campaignParts,gallery}.json` | F1 |
| U1 | client pages | 3 | `app/[locale]/(panel)/brand/campaigns/**` · `app/[locale]/(panel)/brand/page.tsx` · `components/brand-campaigns/**` · `lib/i18n/messages/*/brandCampaigns.json` | F1, F2 |
| U2 | agency: clients and clippers | 3 | `app/[locale]/(panel)/admin/clients/**` · `app/[locale]/(panel)/admin/clippers/**` · `components/admin-people/**` · `lib/i18n/messages/*/{adminClients,adminClippers}.json` | F1, F2 |
| U3a | agency: campaign pages | 3 | `app/[locale]/(panel)/admin/campaigns/**` · `components/admin-campaigns/**` · `lib/i18n/messages/*/adminCampaigns.json` | F1, F2, the props of U3b (D.4) |
| U3b | agency: terms, instructions, funding | 3 | `components/admin-campaign-deal/**` · `lib/i18n/messages/*/adminCampaignDeal.json` | F1, F2 |
| U4 | clipper pages | 3 | `app/[locale]/(panel)/clipper/campaigns/**` · `app/[locale]/(panel)/clipper/page.tsx` · `components/clipper-campaigns/**` · `lib/i18n/messages/*/clipperCampaigns.json` | F1, F2 |
| I1 | integration | 4 | `tests/e2e/site.spec.ts` · repairs anywhere in Module 4 | U1–U4 |
| T1 | stack tests | 5 | `tests/stack/campaign-*.test.ts` · `tests/stack/upload-path.test.ts` | I1 |
| T2 | journeys, quality, screenshots | 6 | `tests/e2e/campaigns*.spec.ts` · `tests/e2e/fixtures.ts` · `tests/e2e/quality.spec.ts` · `tests/e2e/screenshots.spec.ts` | T1 |
| R1 | documents | 7 | `docs/reports/MODULE-04-REPORT.md` · `PROGRESS.md` · `docs/specs/**` · `platform/README.md` · `platform/docs/DEVELOPER-GUIDE.md` | all |

No slice changes `supabase/config.jsonc`, `package.json`, `playwright.config.ts`, the three catch-all `[section]` pages, `lib/panel/data.ts`, `lib/validation/site.ts`, `components/team/**`, `components/ui/**` other than `icon.tsx`, or the message sections named in A.5. An engineer who believes one of them has to change stops and says so in the report.

**Open risks**

1. **Checked by reading, with one probe.** Names, arguments, return keys and error codes were compared with the migrations and `d0-contract.md`; no database command was called for this brief. The reviewer ran one probe on the local stack: a `PUT` to a signed upload address, then the ranged read with the secret key (B.5). The gateway's answer to a browser's preflight was asked for as well: a cross-origin `PUT` carrying `content-type` and `x-upsert` is allowed on the local stack. Not observed: the upload itself sent by a real browser with `XMLHttpRequest` and its progress events (every probe ran in Node) — F2 settles it with its real uploads and T2 pins it. Nothing was tried against a hosted Supabase project.
2. **The periodic work has no scheduler** (P17). Where `pg_cron` is not available, a due campaign completes only when an agency campaign page is opened; a clipper can meanwhile see a campaign as active after its end day (the database still refuses the join).
3. **Large files.** D0's migration says storage asks for the ticket when the signed address is made and then honours the address for about two hours; a transfer that needs longer than that fails after the wait. And the storage service has a limit of its own in its configuration, beside the bucket's (lead-notes W1; on the local stack every upload is capped at 50 MiB, d0-contract): if it is lower than the limit `upload_rules()` states, a file the page calls acceptable is refused by storage. T1 checks the first and reports the second; the uploader's advice to use a link for long footage softens both.
4. **`attachUpload` receives the path from the browser.** This is closed without a database change by the order of B.5: nobody who cannot see the campaign reaches the secret key; before the database has confirmed the owner an object is discarded only for a fault of its own; afterwards only on the two refusals that follow the database's ownership check. It rests on the order of refusals inside `cmd_campaign_add_asset`, which T1 pins. A positive proof of ownership before the first read (a service-only lookup of the upload ticket) would be tidier; it is not needed for correctness and is left to the lead.
5. **The storage origin.** The page's policy allows the origin of the server's `SUPABASE_URL`; the signed address the browser receives must be on that same origin in every deployment.
6. **Red between stages.** From F1 until I1, the check in `tests/e2e/site.spec.ts` that expects `/brand/campaigns` to be an unbuilt section fails, and the reference screenshot `brand-section-not-built` points at a built page until T2. The security-header check in `tests/e2e/quality.spec.ts` keeps passing meanwhile (it looks for `connect-src 'self'` inside the header) and is made exact by T2. Nobody runs the browser suite in between.
7. **`npm run test:stack` empties the shared database.** One careless run during stage 3 wipes every engineer's look data and signs everybody out.
8. **F1 is the largest slice.** If it has to be cut, the clean line is F1a (errors, validation, helpers, dates, permissions and guards, navigation, texts, tones, offers and their tests) and F1b (actions, loaders, upload plumbing, the route, the `system.ts` functions, `upkeep`, the world helper, the upload test).
9. **U3a and U3b meet at three components.** Their first acts (D.3, D.4) exist so that each compiles and can be looked at without the other being finished.
10. **`SETTLE_BLOCKED` cannot be reached through the screens of this module**, because all four blockers need clips. Its list is exercised by T1 with a clip inserted by SQL, as the database tests do, and is seen on a screen only in the gallery.
11. **No limit on actions other than uploads.** No rate-limit bucket exists for creating drafts, links, clients or decisions.
12. **Lists read tables directly.** Clients, campaigns and clippers page through row-level security with ranges; pending applications come from a reader that stops at 200; the activity and participants readers are paged by the application with ranges, because the Data API returns at most 200 rows a call.
13. **Small honest gaps:** a person with one active and one suspended client is told nothing about the suspended one; a refused or stale file address answers a bare 404; an error inside a page shows the new generic error screen (added by this brief, not asked for by the lead); money recorded against one campaign of a client can fund another campaign of the same client, because the database checks the client's balance — the funding card says whose balance it shows, and nothing more; a valid MP4 whose major brand is not on the list of B.5, or a file stored under one accepted type whose bytes are of another (P21), is refused and the person is told to add a link instead.
