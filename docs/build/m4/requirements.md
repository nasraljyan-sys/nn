# Module 4 (Campaigns) — what the approved documents require of its screens and flows

Written 23 December 2026 (UTC) from a read-only pass over `/home/user/nn` (branch `claude/sharp-newton-sby8nt`).
Nothing was run for this file: no test, no build, no database, no browser. Nothing in the repository was changed.

## How to read this file

**References.** Every statement carries `ALIAS:line`. The aliases stand for these paths:

| Alias | Path |
|---|---|
| CLAUDE | `/home/user/nn/CLAUDE.md` (the file on disk, 82 lines) |
| PROG | `/home/user/nn/PROGRESS.md` |
| ROADMAP | `/home/user/nn/docs/specs/IMPLEMENTATION-ROADMAP.md` |
| BR | `/home/user/nn/docs/specs/BUSINESS-RULES.md` |
| PRD | `/home/user/nn/docs/specs/PRODUCT-REQUIREMENTS.md` |
| API | `/home/user/nn/docs/specs/API-SPECIFICATION.md` |
| SEC | `/home/user/nn/docs/specs/SECURITY-PLAN.md` |
| ARCH | `/home/user/nn/docs/specs/SYSTEM-ARCHITECTURE.md` |
| DBS | `/home/user/nn/docs/specs/DATABASE-SCHEMA.md` |
| TEST | `/home/user/nn/docs/specs/TEST-PLAN.md` |
| DS | `/home/user/nn/docs/specs/DESIGN-SYSTEM.md` |
| MBP | `/home/user/nn/docs/specs/MASTER-BUILD-PROMPT.md` |
| REQ | `/home/user/nn/docs/phase-1/03-REQUIREMENTS.md` |
| MAP | `/home/user/nn/docs/phase-1/04-SITEMAP.md` |
| OQ | `/home/user/nn/docs/phase-1/05-OPEN-QUESTIONS-AND-DECISIONS.md` |
| VIS | `/home/user/nn/docs/phase-1/06-VISUAL-DIRECTION.md` |
| M3R | `/home/user/nn/docs/reports/MODULE-03-REPORT.md` |
| GUIDE | `/home/user/nn/platform/docs/DEVELOPER-GUIDE.md` (as it stands in the working tree; another session has uncommitted edits in it) |
| NAV | `/home/user/nn/platform/lib/panel/nav.ts` |
| PANEL | `/home/user/nn/platform/lib/i18n/messages/ar/panel.json` (the English file has the same keys) |
| M01 | `/home/user/nn/platform/supabase/migrations/20261222000100_foundation.sql` |
| M03 | `…/migrations/20261222000300_campaigns.sql` |
| M06 | `…/migrations/20261222000600_finance.sql` |
| M09 | `…/migrations/20261222000900_reference_data.sql` |
| M10 | `…/migrations/20261222001000_authz.sql` |
| M11 | `…/migrations/20261222001100_access_policies.sql` |
| M12 | `…/migrations/20261222001200_identity_commands.sql` |
| M14 | `…/migrations/20261222001400_campaign_content.sql` |
| M15 | `…/migrations/20261222001500_campaign_lifecycle.sql` |
| M16 | `…/migrations/20261222001600_clients_clippers_funding.sql` |
| MATRIX | `/home/user/nn/platform/supabase/tests/access-matrix.ts` |
| CTEST | `/home/user/nn/platform/supabase/tests/campaigns.test.ts` |

Other code files are cited by their path under `/home/user/nn/` (for example `platform/lib/errors.ts:36-44`).

**Quotations.** Arabic between « and » is copied from the source. Two conventions: where the source is a row of a table, its cells are joined with a dash inside one quotation (for example «رفع ملف — 20 في الساعة لكل مستخدم» for the two cells of API:200); and an ellipsis (…) inside a quotation marks words left out. English between double quotation marks is copied from an English source (PROGRESS.md, the developer guide, code comments, test names).

**Markers.**

- **[DOC]** — stated by an approved document: the ten specifications (approved by D11, CLAUDE:25), the phase-1 documents, CLAUDE.md.
- **[DB]** — what the Module 4 database layer already does. It is written and tested (PROG:29-64), and for column detail «**الترحيلات هي المرجع النهائي.**» (DBS:8). It is not an owner decision; it is what the screens will call, so a screen cannot offer more than it allows.
- **[PROV]** — a provisional decision recorded in PROG §5. «ما يُتخذ من قرارات مؤقتة يُسجَّل في `PROGRESS.md` لتراجعه لاحقاً، ولا يُعدّ قراراً معتمداً.» (CLAUDE:26)
- **[INFERRED]** — my reading; no document says it in these words.
- **[GAP]** — the documents are silent, or the piece does not exist yet.
- **X1 … X49** — the conflicts, gaps and ambiguities, numbered and listed with both references in section 8.1. (Rows of the requirement tables in section 2 are numbered by their topic letter: A1 … L7.)
- **PROV-1 … PROV-8** — the eight provisional decisions of PROG:114-121, restated in section 7.1.

**Which document wins.** BUSINESS-RULES «**هي المرجع عند أي خلاف.**» (MBP:21; also CLAUDE:25). «إن تعارضت وثيقتان، أوقف العمل واسأل صاحب المشروع. لا تختر بنفسك.» (MBP:27). D12 removed the stops between modules (CLAUDE:26) but did not remove this rule; a conflict that must be settled to draw a screen therefore has to be written down as a provisional decision in PROGRESS.md, never chosen silently **[INFERRED from CLAUDE:26 + MBP:27]**. Section 8 lists every conflict found.

**State when this file was written.**

- Module 4: «**In progress, paused.** Database layer done and tested; application layer not started» (PROG:23); «nothing below is started» (PROG:66). The on-disk CLAUDE.md says the application code and screens are «جارية» (CLAUDE:79).
- Dashboard pages that exist: `admin/page.tsx`, `admin/requests`, `admin/team`, `admin/[section]`, `brand/page.tsx`, `brand/team`, `brand/[section]`, `clipper/page.tsx`, `clipper/application`, `clipper/[section]`, `account` (listing of `platform/app/[locale]/(panel)/`). No campaigns, clients or clippers page exists; `platform/lib/` has no `campaigns` folder; `platform/app/api/` holds only `session/expired/route.ts`.
- «**لا شيء من الوحدة ٤ ظاهر للمستخدم بعد:** القوائم ما زالت تعرض «الحملات» و«العملاء» كأقسام قادمة، وهذا صحيح.» (PROG:11)
- `git status` showed two files modified by another session during this pass (`platform/.gitignore`, `platform/docs/DEVELOPER-GUIDE.md`). They were not changed by this task.

---

## 1. Scope, gate, and the open decisions that touch Module 4

### 1.1 Scope and gate, verbatim (ROADMAP:56-63)

```
### الوحدة ٤ — الحملات · كبيرة

- إنشاء المسودة ورفع المحتوى الخام، من العميل أو من الوكالة نيابةً.
- دورة الحياة كاملة ([BR-2](BUSINESS-RULES.md))، وإصدارات التعليمات.
- إدارة العملاء في لوحة الإدارة.
- انضمام الكليبر للحملة وقبول الشروط.

**البوابة:** اختبارات BR-2 و BR-8؛ الجزء الأول من الرحلة ر١.
```

In English: (1) creating the draft and uploading raw content, by the client or by the agency on the client's behalf; (2) the whole lifecycle (BR-2) and the versions of the instructions; (3) client management in the admin panel; (4) a clipper joining a campaign and accepting the terms. Gate: the BR-2 and BR-8 tests, and the first part of journey R1 (ر١). PROG:27 restates the same.

### 1.2 The gate every module must pass, verbatim (TEST:154-161)

```
الوحدة لا تُعدّ منتهية إلا إذا:

1. اختباراتها كلها ناجحة في تشغيل نظيف.
2. اختبارات الوحدات السابقة ما زالت ناجحة.
3. فحص الأنواع والتنسيق بلا أخطاء.
4. جُرِّبت يدوياً في المتصفح على جوال وسطح مكتب.
5. كُتب تقريرها: ما اختُبر، ما لم يُختبر، القصور المعروف.
6. اعتمدتها أنت.
```

- Working rules of the roadmap: «**لا انتقال لوحدة قبل اجتياز بوابة سابقتها** … واعتمادك.» (ROADMAP:9); «كل وحدة تنتهي بتقرير: ما بُني، ما اختُبر، ما لم يُختبر، القصور، وما يلزم منك.» (ROADMAP:10); «كل وحدة تُرفع على فرع التطوير. لا نشر ولا دمج في الفرع الافتراضي دون طلبك.» (ROADMAP:11).
- D12 (CLAUDE:26): «تُستكمل الوحدات ٤ إلى ١٢ بالترتيب دون انتظار اعتماد بين وحدة وأخرى … **يبقى كما هو:** بوابة اختبار وتقرير لكل وحدة، وكل القواعد الملزمة في §3». So items 1–5 above stand in full; item 6 is not waited for, and Module 4 stays «لم تعتمدها أنت بعد» (CLAUDE:79). See conflict X2 in section 8.
- «لا تُعلن ميزة مكتملة قبل اختبارها فعلياً، ولا وحدة قبل اجتياز بوابتها.» (TEST:8; CLAUDE §3 rule 9).

### 1.3 Open decisions that touch Module 4, with their defaults

«**لا قرار من هذه يعطّل البدء.** كلها إعدادات أو محوّلات لها افتراضي يعمل، عدا وعاء الضريبة الذي يلزم قبل الوحدة ٩.» (ROADMAP:149)

| Decision | Needed before | Default if not settled | Source | What it means for Module 4 screens |
|---|---|---|---|---|
| Fee model («نموذج الرسوم») | Module 4 | «الثلاثة متاحة، ويُختار لكل حملة» | ROADMAP:141; OQ:22; BR:181 | The commercial-terms form offers three fee models per campaign: percentage of the rewards budget, fixed amount, percentage with a minimum. Nothing is pre-filled (BR:239; MBP:58). |
| Digits («الأرقام عربية أم لاتينية») | Module 3 | «لاتينية» | ROADMAP:135; PRD:118; OQ:10 | Latin digits in both languages. |
| Logo colour | Module 3 | «العلامة المؤقتة الزرقاء» | ROADMAP:134; OQ:9 | Only the shell; no Module 4 screen depends on it. |
| Clipper registration | Module 2 | «طلب» | ROADMAP:136; BR:200; BR:233; PRD:112 | A person decides each application; the minimal `/admin/clippers` does it now **[PROV-5]**. |
| Who accepts clips | Module 5 | «الوكالة، ورأي العميل اختياري لكل حملة» | ROADMAP:137; PRD:111 | The per-campaign switch `client_can_review` is set in Module 4's terms form (API:80); what it enables is Module 5. |
| Launch platforms | Module 5 | «الخمس كلها بالمسار اليدوي» | ROADMAP:138; OQ:16 | The platform choice lists all five (M01:23; labels in `platform/lib/i18n/messages/ar/platforms.json`). |
| Audience condition («شرط الجمهور») | Module 6 | «اختياري لكل حملة، بإثبات يدوي» | ROADMAP:139; BR:93; OQ:20 | Not Module 4. No command sets `audience_rule` (M03:57). Do not draw it. |
| Hold period and minimum withdrawal | Module 6 | «المقترح في جدول الإعدادات» (hold 3 days, BR:225) | ROADMAP:140 | `hold_days` is a per-campaign term that falls back to the setting (M15:332-334), and one of the figures a clipper sees before joining (BR:202). |
| Leaderboard and referrals | Module 7 | «معطّلتان» | ROADMAP:142; BR:204; PRD:117 | Nothing in Module 4. |
| Mail provider | Module 10 | «داخل النظام فقط» | ROADMAP:143 | No email. Notification rows are written now and shown in Module 10 (PROG:49). An invitation link is shown once to the inviter (SEC:164). |
| Payment provider and legal opinion | before any real money | «محاكاة فقط» | ROADMAP:145; CLAUDE:22 (D7); PRD:114 | Funding in Module 4 is simulated and labelled «محاكاة» wherever an amount appears (BR:170; DS:133). |
| VAT base («وعاء ضريبة القيمة المضافة») | Module 9 | «**لا افتراضي؛ يحدده محاسبك**» | ROADMAP:146; BR:183; BR:228; OQ:47 | The funding block may not show a VAT amount as if decided. **[PROV-4]**: in simulation VAT is not computed and is reported as `undecided`. |
| E-invoicing | before real invoices | «فواتير موسومة غير ضريبية» | ROADMAP:147; BR:183 | Invoices are Module 9 (ROADMAP:99). None is drawn in Module 4. |
| Repository privacy | Module 1 | «يبقى علنياً مع تنبيه» | ROADMAP:132; CLAUDE:4 | No real client name, price or file in mocks, tests or screenshots. |
| Which YouTube Shorts number counts | «أول حملة على يوتيوب» (OQ:50) | none | OQ:50; ARCH:182 | «أي حملة على يوتيوب يجب أن تذكر في تعليماتها أي الرقمين يُحتسب.» (ARCH:182) — a duty of whoever writes the instructions. No field or check is defined for it **[GAP]**. |
| Prices, caps, fees | per campaign | no default | BR:239; OQ:40; CLAUDE:21 (D6); MBP:58 | Every price, cap, fee and date is typed per campaign by the agency. No placeholder may look like a recommended price. |
| One person as both a client member and a clipper | «**قبل أن أبدأ الوحدة ٤** إن أردت منعه» (M3R:131) | currently allowed | M3R:131; PROG:127 | Still unanswered. No Module 4 screen handles such a person specially. |

---

## 2. Requirements, by topic

Priorities are those of REQ:3 — «**أ** لازم للتشغيل الأول · **ب** لازم قبل الإطلاق العام · **ج** لاحق أو مشروط بقرار». A dash means the source gives no priority. PRD §4.1 lists all three dashboards' campaign parts under «الإصدار الأول (أولوية أ)» (PRD:35, :43-45).

### 2.0 The lifecycle, verbatim (BR:28-53)

States (BR:29-34): مسودة ← قيد المراجعة ← معتمدة ← نشطة ⇄ متوقفة مؤقتاً ← مكتملة ← مسوّاة مالياً؛ ملغاة «من أي حالة قبل التسوية، بشروط». Database values: `draft, in_review, approved, active, paused, completed, settled, cancelled` (M01:27-29).

| # | من ← إلى | من يملكه | الشروط | ما يحدث | Ref |
|---|---|---|---|---|---|
| BR-2.1 | مسودة ← قيد المراجعة | `brand_owner`، عضو بصلاحية `request_campaign`، أو موظف وكالة نيابةً | العنوان، الهدف، المنصات، الميزانية المطلوبة، ملف خام واحد على الأقل | إشعار لمدير الحملات | BR:39 |
| BR-2.2 | قيد المراجعة ← مسودة | `campaign_manager` | ملاحظة مكتوبة | إشعار للعميل بالمطلوب | BR:40 |
| BR-2.3 | قيد المراجعة ← معتمدة | `campaign_manager` أو المالك | التسعير، الرسوم، الحدود، التواريخ، وإصدار أول من التعليمات منشور | تُثبَّت الشروط التجارية | BR:41 |
| BR-2.4 | معتمدة ← نشطة | `campaign_manager` | تمويل مؤكَّد يساوي `rewards_budget + fee_amount` مع الضريبة المستحقة (BR-6.24) (BR-6.2)، وحلّ `starts_at` | تُفتح للكليبرز | BR:42 |
| BR-2.5 | نشطة ← متوقفة | `campaign_manager` أو المالك | سبب مكتوب | يتوقف التسليم الجديد. المراجعة والاحتساب مستمران لما سُلّم | BR:43 |
| BR-2.6 | متوقفة ← نشطة | `campaign_manager` أو المالك | — | يُفتح التسليم | BR:44 |
| BR-2.7 | نشطة/متوقفة ← مكتملة | **تلقائي** عند `ends_at` أو استنفاد الميزانية، أو يدوي من `campaign_manager` | — | يُغلق التسليم نهائياً. يُسجَّل السبب: `ended` / `budget_exhausted` / `manual` | BR:45 |
| BR-2.8 | مكتملة ← مسوّاة مالياً | `finance` | لا مقطع قيد المراجعة، لا اعتراض مفتوح، لا رصيد محجوز، انقضت نافذة الاحتساب | المتبقي يُنقل إلى مستحق العميل، يصدر التقرير الختامي، وتُقفل الحملة عن أي تعديل | BR:46 |
| BR-2.9 | مسودة/قيد المراجعة/معتمدة ← ملغاة | صاحب الطلب أو `campaign_manager` | سبب | إن كان هناك تمويل يُعاد كاملاً بقيد | BR:47 |
| BR-2.10 | نشطة/متوقفة ← ملغاة | المالك فقط | سبب مكتوب | يُغلق التسليم. ما احتُسب للكليبرز يبقى مستحقاً. المتبقي يُسوّى | BR:48 |

- **BR-2.11** «العميل لا يوقف حملة نشطة مباشرة؛ يرسل طلب إيقاف يظهر لمدير الحملات.» (BR:50)
- **BR-2.12** «بعد «معتمدة» لا تتغير الأسعار والحدود إلا بإصدار جديد من التعليمات، **ولا يسري على مقطع سُلّم قبله**.» (BR:51)
- **BR-2.13** «الإغلاق المبكر للتسليم: عند صرف `close_submissions_pct` من الميزانية (مقترح 90٪) يتوقف استقبال مقاطع جديدة، وتبقى الحملة نشطة لاحتساب ما سُلّم.» (BR:52)
- **BR-2.14** «كل انتقال يُسجَّل في `campaign_state_events` و`audit_log`. انتقال غير مذكور أعلاه مرفوض من القاعدة.» (BR:53)
- The agency owner holds every agency role (BR:13 «كل شيء»; M10:120-124), so wherever a row names `campaign_manager`, `finance` or `community`, the owner may act too **[DB]**. Every agency role needs two-step verification; without it the session has no agency role at all (M10:102-108).

### 2.A Creating and editing a campaign draft

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| A1 | «طلب حملة جديدة: الأهداف، الجمهور، المنصات، الميزانية، متطلبات المقاطع» | REQ:27 (ADV-3) | Advertiser | أ |
| A2 | Advertiser dashboard, first release: «نظرة عامة، طلب حملة ورفع المحتوى، تفاصيل الحملة، …» | PRD:43 | Advertiser | أ (PRD:35) |
| A3 | «إنشاء المسودة ورفع المحتوى الخام، من العميل أو من الوكالة نيابةً.» | ROADMAP:58 | Advertiser; agency | — |
| A4 | `campaign.createDraft` — by «معلن بصلاحية `request_campaign`، أو وكالة نيابةً (`org_id`)»; inputs «العنوان، الهدف، المنصات، الميزانية المطلوبة» | API:75 | Advertiser owner, member with the permission; agency | — |
| A5 | `campaign.updateDraft` — by «صاحبها أو وكالة»; «في «مسودة» فقط» | API:76 | same | — |
| A6 | A member acts only with the permission the owner gave: «ما يمنحه المالك من: طلب حملة، مراجعة مقاطع، عرض الفواتير»; key `request_campaign`, shown as «طلب الحملات» — «ينشئ طلبات حملات ويعدّلها.» | BR:19; DBS:58; `platform/lib/i18n/messages/ar/permissions.json:2-5` | Advertiser member | — |
| A7 | The request is a multi-step form: «طلب حملة جديدة (متعدد الخطوات)» | MAP:26 (paths are «مقترحة», MAP:3) | Advertiser | — |
| A8 | «الحملات الحالية والسابقة» / «الحملات (حالية / سابقة)» | REQ:26 (ADV-2); MAP:25 | Advertiser | أ |
| A9 | «إنشاء حملات نيابةً عن العملاء»; «إنشاء حملة (لنفسها أو نيابةً عن عميل)» | REQ:68 (ADM-4); MAP:66 | Campaign manager, owner | أ |
| A10 | The client's form carries no price, cap or fee: those are set by the campaign manager in review (API:80) and «تُدخل لكل حملة» (BR:239) | API:75 against API:80; BR:239 | Advertiser | — **[INFERRED]** |

**[DB] what the draft is today**

- `cmd_campaign_create_draft(p_org_id, p_title_ar, p_title_en, p_objective, p_audience_note, p_category, p_platforms, p_requested_budget)` (M15:127-167).
- Fields and limits: Arabic title required, 1–160 characters (M03:32); English title up to 160; objective up to 2000; audience note up to 1000; category up to 60, free text; at least one platform (M03:39; M15:104-114) out of five — tiktok, instagram, youtube, snapchat, x (M01:23); requested budget optional at creation, above zero and at most 100,000,000,000 halalas (M15:116-123), described as "what the client has in mind, not a commitment" (M15:135).
- The organisation must be an active client (type brand) the caller can see (M15:146-150); the caller must be a campaign manager/owner, or the client's owner or a member with `request_campaign` (M15:151-153).
- The campaign gets a code of the form `CM-0001` by itself (M03:30-31).
- Created by the agency: `managed_by` is set (M15:160); the first history row (nothing → draft) carries the person (M15:162-163); the audit entry `campaign.created` records `on_behalf` (M15:164-165).
- Editing: only while `draft` (M15:185-187). The edit is recorded in the audit log only (M15:197), not in the history the client reads.
- Objective and requested budget may be empty in a draft; they are demanded when it is sent for review (M15:212-213).
- Money typed by a person is parsed with `parseAmountToHalalas` (GUIDE:158-160); amounts travel as whole halalas (API:20).

### 2.B Raw content: upload and links

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| B1 | «رفع الملفات والمحتوى الخام» | REQ:28 (ADV-4) | Advertiser | أ |
| B2 | «إدارة المحتوى والمرفقات» | REQ:69 (ADM-5) | Agency | أ |
| B3 | `campaign.addAsset` / `removeAsset` — by «صاحبها أو وكالة»; inputs «`file_id`، النوع» | API:77 | Advertiser; agency | — |
| B4 | Client page section «المحتوى الخام والمرفقات»; admin campaign page lists «…التعليمات، المرفقات» | MAP:30; MAP:67 | Advertiser; campaign manager | — |
| B5 | «كل الحاويات خاصة. الوصول بروابط موقّعة تنتهي خلال دقائق» | SEC:85 | all | — |
| B6 | «قائمة مسموحة: فيديو (mp4, mov)، صور (jpg, png, webp)، PDF. الفحص على محتوى الملف لا امتداده» | SEC:86 | uploader | — |
| B7 | «حد لكل نوع (إعداد). المحتوى الخام الكبير يُرفع مباشرة للتخزين برابط موقّع» | SEC:87 | uploader | — |
| B8 | «يُولَّد اسم جديد عشوائي؛ اسم المستخدم لا يُستخدم في المسار» | SEC:88 | — | — |
| B9 | «الملفات تُنزَّل ولا تُعرض من نطاق التطبيق، فلا ينفَّذ محتواها» | SEC:89 | all | — |
| B10 | «حالة `scan_status`. **فحص الفيروسات يحتاج خدمة خارجية**؛ حتى تُعتمد، تبقى القائمة المسموحة ومنع التنفيذ هما الحماية، ويُذكر ذلك هنا كقصور» | SEC:90 | — | — |
| B11 | HTTP points: `/files/upload-url` POST «رابط رفع موقّع بعد فحص النوع والحجم والصلاحية»; `/files/{id}/download-url` GET «رابط تنزيل موقّع قصير العمر» — «جلسة + صلاحية على الملف» | API:181-182 | all | — |
| B12 | Limit: «رفع ملف — 20 في الساعة لكل مستخدم»; «القيم إعدادات.» | API:200; API:203 | uploader | — |
| B13 | «إدارة ملفات آمنة (روابط موقّعة، صلاحية وصول)» | REQ:131 (SEC-6) | — | أ |
| B14 | Always logged: «…كل وصول لملف خام.» | SEC:105 | — | — |
| B15 | The asset to protect: «المحتوى الخام للعميل قبل النشر — تسريب محتوى غير منشور» | SEC:11 | — | — |
| B16 | Clipper: «الوصول للمحتوى الخام المصرّح به»; in the access table the clipper reads of `campaign_assets` «ما وُسم مرئياً، بعد الانضمام» | REQ:47 (CLP-5); DBS:258 | Clipper | أ |
| B17 | A content item may be an external link, not only a file | PROG:114 | Advertiser; agency | — **[PROV-1]** |

**[DB] what content is today**

- An item is a stored file **or** an external link, exactly one of the two (M14:24-29). Kinds: `raw`, `brief`, `brand`, `other` (M01:31).
- Who may add: on the agency side the campaign manager/owner; on the client side the owner or a member with `request_campaign`; other agency staff and other client members are refused, outsiders get "not found" (M14:73-96).
- When: while the campaign is draft, in review, approved, active or paused (M14:99-102).
- Types accepted by the private bucket `campaign-assets`: `video/mp4, video/quicktime, image/jpeg, image/png, image/webp, application/pdf` (M14:17-20). Size limits come from the setting `upload_limits_mb` — video 1024 MB, image 20, document 20 (M14:14-15) — «not constants» (PROG:35).
- At most 50 items per campaign (M14:220-221).
- Upload steps: `cmd_campaign_prepare_upload(p_campaign, p_mime, p_size)` returns `{bucket, path, max_bytes}` (M14:204-227) → the file goes to storage → the server looks inside it and calls `cmd_file_attest` (service role only, M14:231-246) → `cmd_campaign_add_asset(p_campaign, p_path, p_kind, p_title)`, title up to 160 (M14:258-295). Refusals: `INVALID_STATE` (M14:212), `FILE_TYPE_NOT_ALLOWED` (M14:215), `FILE_TOO_LARGE` (M14:218), `TOO_MANY_FILES` (M14:220-221), `UPLOAD_NOT_FOUND` (M14:241).
- Link: `cmd_campaign_add_link(p_campaign, p_url, p_kind, p_title)`; the address must be http(s), otherwise `VALIDATION_FAILED`; same cap of 50 (M14:298-324).
- Visible to clippers at the start: raw content added by the agency, or by the client while the campaign is draft or in review. What a client adds after approval starts hidden, and so does every non-raw kind (M14:251-255). Only the agency switches visibility: `cmd_campaign_set_asset_visibility` (M14:360-381).
- Removing: the client only while the campaign is a draft (M14:346); the agency until the campaign is over (M14:329-357).
- Reading: `campaign_content(p_campaign)` returns id, kind, title, url, file_id, mime, size_bytes, visible_to_clippers, created_at, `added_by_name`, `added_by_side` (`agency` or `brand`) to any agency role and to the members of the campaign's client (M14:397-415).
- A clipper sees an item only when it is marked visible **and** the clipper is approved, joined, and the campaign is active or paused (M14:141-150, :187-191; PROG:38).
- Not scanned for malware; `scan_status` stays `pending` (M14:11-12; PROG:108).

### 2.C Sending for review

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| C1 | BR-2.1 as quoted in 2.0: conditions «العنوان، الهدف، المنصات، الميزانية المطلوبة، ملف خام واحد على الأقل»; effect «إشعار لمدير الحملات» | BR:39 | Advertiser owner, member with `request_campaign`, agency on behalf | — |
| C2 | `campaign.submitForReview` — by «صاحبها أو وكالة» | API:78 | same | — |
| C3 | First step of R1: «العميل يطلب حملة ويرفع المحتوى» | PRD:68 | Advertiser | — |
| C4 | Test: «كل انتقال مسموح ينجح من الدور الصحيح ويفشل من غيره.» | TEST:30 | — | — |

**[DB]** `cmd_campaign_submit` (M15:201-224) refuses with `CAMPAIGN_INCOMPLETE` and names what is missing as a comma-separated list of `objective`, `requested_budget`, `raw_content` (M15:212-218). `raw_content` is satisfied by any item of kind `raw`, a file or a link (M15:214-216). The screen must be able to name the missing parts (PROG:68). Campaign managers get a notification row «حملة بانتظار المراجعة: <code>» linking to `/admin/campaigns/<id>` (M15:221-223).

### 2.D The agency reviews: return, commercial terms and fees, instructions and versions, approval

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| D1 | BR-2.2 — return with «ملاحظة مكتوبة»; «إشعار للعميل بالمطلوب»; `campaign.returnToDraft` (`campaign_manager`, «ملاحظة») | BR:40; API:79 | Campaign manager | — |
| D2 | `campaign.setCommercialTerms` — `campaign_manager`; inputs «التسعير، الحدود، الرسوم، التواريخ، `client_can_review`»; «في «قيد المراجعة» فقط» | API:80 | Campaign manager | — |
| D3 | «تسعير قابل للإعداد: لكل ألف مشاهدة معتمدة، ومكافأة ثابتة للمقطع» | REQ:88 (CMP-3) | Campaign manager | أ |
| D4 | «ميزانيات الحملات، أسعار المكافآت، رسوم الوكالة» | REQ:71 (ADM-7) | Campaign manager | أ |
| D5 | BR-6.22 «نموذج الرسوم لكل حملة: نسبة من ميزانية المكافآت، مبلغ ثابت، أو نسبة بحد أدنى. الناتج يُثبَّت في `fee_amount` عند الاعتماد.» | BR:181 | Campaign manager | — |
| D6 | BR-6.23 «الرسوم منفصلة عن ميزانية المكافآت ولا تُصرف منها مكافآت.» | BR:182 | — | — |
| D7 | «الأسعار والسقوف والرسوم ليست إعدادات عامة؛ تُدخل لكل حملة.»; «لا سعر ولا عمولة ولا حد ولا مدة مكتوبة في الشيفرة.» | BR:239; MBP:58 | — | — |
| D8 | `campaign.publishTerms` — `campaign_manager`; inputs «نص التعليمات، المتطلبات، سبب التغيير»; «ينشئ إصداراً جديداً؛ BR-2.12» | API:81 | Campaign manager | — |
| D9 | «تعليمات الحملة بإصدارات؛ التغيير لا يسري على مقطع نُشر قبله (مقترح من دليل التشغيل)» | REQ:89 (CMP-4) | Campaign manager; clipper | أ |
| D10 | BR-2.12 as quoted in 2.0 | BR:51 | Campaign manager | — |
| D11 | Instructions text: «نص التعليمات يُحفظ نصاً منسّقاً بصيغة محدودة ويُنقّى عند العرض.»; «لا `dangerouslySetInnerHTML` لمحتوى المستخدم.» | SEC:74 | Campaign manager; readers | — |
| D12 | BR-2.3 — approve needs «التسعير، الرسوم، الحدود، التواريخ، وإصدار أول من التعليمات منشور»; then «تُثبَّت الشروط التجارية»; `campaign.approve` | BR:41; API:82 | Campaign manager («أو المالك», BR:41) | — |
| D13 | Admin page content: «إدارة الحملة: الإعدادات، الميزانية، الأسعار، التعليمات، المرفقات»; section text «كل الحملات وحالاتها: مراجعة الطلب، كتابة الشروط، الاعتماد، الفتح، الإيقاف، الإغلاق.» | MAP:67; PANEL:23 | Campaign manager | — |
| D14 | Second step of R1: «مدير الحملات يراجع ويحدد السعر والحدود ويعتمد» | PRD:68 | Campaign manager | — |
| D15 | A new version notifies its clippers: «إصدار جديد من تعليمات حملة انضم إليها» | BR:208 | Clipper | — |
| D16 | The asset to protect: «الشروط التجارية لكل عميل — كشف أسعار عميل لعميل آخر» | SEC:13 | — | — |
| D17 | Tests: «تغيير السعر بإصدار جديد لا يمس مقطعاً سُلّم قبله.» | TEST:34 | — | — |

**[DB] what review is today**

- Return: `cmd_campaign_return(p_campaign, p_note)` (M15:227-241). The note is 3–1000 characters (M15:74-83) and is kept as the reason of the history row, which the client can read (M15:1002-1016). The client is notified «مطلوب تعديل على الحملة: <code>», link `/brand/campaigns/<id>`.
- Terms: `cmd_campaign_set_terms(p_campaign, p_terms)` (M15:286-371), only while in review (M15:307-309). Keys (M15:283-285): `pricing_model` (`cpm`, `fixed`, `hybrid`; M01:30), `rate_per_1000`, `fixed_reward`, `min_views`, `clip_cap`, `clipper_cap`, `rewards_budget`, `fee_model`, `review_reserve_pct`, `close_submissions_pct`, `earning_window_days`, `hold_days`, `client_can_review`, `starts_at`, `ends_at`.
  - Rate per thousand is required for `cpm` and `hybrid` (M15:316); fixed reward for `fixed` and `hybrid` (M15:317); the rewards budget is required (M15:318).
  - Dates are ISO 8601 with a time zone (M15:325-328); the end must be after the start and in the future (M15:335).
  - Reserve 0–100, close share above 0 up to 100, earning window 1–365 days, hold 0–90 days (M15:336-337). Close share, window and hold fall back to the settings when left empty (M15:332-334; setting values 90, 30, 3 are proposals: BR:221, :223, :225).
  - The answer carries the computed `fee_amount` (M15:370), so the form can show the fee before approval.
- Fee models (M15:246-278): `percent` (0–100 of the rewards budget), `fixed` (an amount), `percent_min` (a percentage with a minimum).
- Instructions: `cmd_campaign_publish_terms(p_campaign, p_body_ar, p_body_en, p_requirements, p_change_note, p_changes)` (M15:391-465).
  - Allowed in review, approved, active and paused (M15:409-411).
  - Arabic text 10–8000 characters; English up to 8000, optional (M15:412). Stored as plain text.
  - Requirements accept only `hashtags` (up to 10, each 1–60 characters) and `disclosure` (yes/no) (M15:412-420).
  - In review this command changes no price (M15:421-424). After approval a written reason is required (M15:426-428) and the only figures that may change are `rate_per_1000`, `fixed_reward`, `min_views`, `clip_cap`, `clipper_cap` (M15:429-435).
  - Versions are numbered, never edited or deleted (M03:100-118), and each keeps a snapshot of the commercial terms in force (M03:108-109).
  - When the campaign is active or paused, joined clippers are notified «تحديث على تعليمات الحملة: <code>», link `/clipper/campaigns/<id>` (M15:457-463).
- Approval: `cmd_campaign_approve` (M15:468-497) refuses with `TERMS_INCOMPLETE` naming `commercial_terms` and/or `instructions` (M15:477-486), and with `CAMPAIGN_ENDED` when the end date has already passed (M15:487-489). It notifies the client «اعتُمدت الحملة: <code>» and finance «حملة بانتظار التمويل: <code>», link `/admin/campaigns/<id>` (M15:492-496).
- After approval the table itself refuses a change to budget, fee, fee model, pricing model or client (`TERMS_FROZEN`, M15:35-51).

### 2.E Funding, as far as it gates activation

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| E1 | BR-2.4 condition: «تمويل مؤكَّد يساوي `rewards_budget + fee_amount` مع الضريبة المستحقة (BR-6.24) (BR-6.2)، وحلّ `starts_at`» | BR:42 | Campaign manager | — |
| E2 | BR-6.1 «تسجيل تمويل — `external` ← `client_funding` — `finance`» | BR:149 | Finance | — |
| E3 | BR-6.2 «تمويل الحملة — `client_funding` ← `campaign_budget` + `agency_fees` + `vat_payable` — `finance`، شرط لتفعيل الحملة» | BR:150 | Finance | — |
| E4 | `funding.record` (`finance`; «`campaign_id`، المبلغ، الطريقة، المرجع»); `funding.confirm` (`finance`; «`funding_id`»); «كل أمر هنا يلزمه `idempotency_key`.» | API:139-140; API:135 | Finance | — |
| E5 | BR-6.17 «كل قيد في غير الإنتاج، وكل قيد لمزود `simulated`، يحمل `is_simulated = true` ويظهر موسوماً «محاكاة» في كل واجهة وتقرير» | BR:170 | all | — |
| E6 | «كل المدفوعات في التطوير محاكاة موسومة؛ لا أموال حقيقية»; D7 | REQ:120 (FIN-7); CLAUDE:22 | all | أ |
| E7 | «أي استعلام يعيد مبلغاً يعيد معه `is_simulated`.» | API:175 | — | — |
| E8 | BR-6.24: «الفاتورة تُصدر عند التمويل. … **وعاء الضريبة قرار لمحاسبك** … ولا قيمة افتراضية له حتى يُحسم. … ما يصدره النظام قبلها موسوم «غير ضريبية».» | BR:183 | Finance | — |
| E9 | Third step of R1: «المالية تسجّل التمويل» | PRD:68 | Finance | — |
| E10 | Test: «التفعيل بلا تمويل كامل يُرفض.» | TEST:32 | — | — |
| E11 | A client member without `view_billing` does not see billing: «عضو معلن بلا `view_billing` لا يرى الفواتير.»; the permission reads «يرى الفواتير وسجل التمويل.» | TEST:92; `platform/lib/i18n/messages/ar/permissions.json:10-13` | Advertiser member | — |
| E12 | Simulated funding (record and confirm) is built now instead of Module 9 | PROG:116 | Finance | — **[PROV-3]** |
| E13 | VAT while the base is undecided: not computed in simulation and labelled as such; refused in live mode | PROG:117 | Finance | — **[PROV-4]** |
| E14 | A campaign is funded exactly once, keyed by the campaign; recording a payment keeps a caller-supplied key | PROG:119 | Finance | — **[PROV-6]** |

**[DB] what funding is today**

- Reading: `campaign_funding(p_campaign)` returns `{due: {rewards, fee, vat, total, vat_base, vat_rate}, funded, received, client_balance, budget_balance, refundable, simulated}` to finance, the campaign manager (and owner), and client members with `view_billing`; everyone else gets nothing (M16:267-285).
- Recording: `cmd_funding_record(p_campaign, p_amount, p_method, p_provider_ref, p_idempotency_key)` (M16:289-337) — finance; key of 8–120 characters; the campaign must be `approved` (`INVALID_STATE`); refusals `ALREADY_FUNDED`, `IDEMPOTENCY_KEY_REUSED`, and `SIMULATION_ONLY` for any method other than `simulated` while the ledger is simulated (M16:323-325; M09:12). Methods in the schema: `simulated`, `bank_transfer`, `provider` (M01:61).
- Confirming: `cmd_funding_confirm(p_campaign)` (M16:342-385) — finance; one balanced entry for rewards budget, fee and VAT; `FUNDING_INSUFFICIENT` when what was received is less than what is due (M16:363-365); a repeat answers `{funded: true, repeat: true}` (M16:356-358). Campaign managers are notified «اكتمل تمويل الحملة: <code>», link `/admin/campaigns/<id>` (M16:382-383).
- VAT base: `fee_only`, `full`, or `undecided` in simulation; a live ledger refuses with `VAT_BASE_UNSET` (M16:239-263).
- Invoices, refunds and withdrawals are **not** part of this: they stay in Module 9 (PROG:116; ROADMAP:98-99).

### 2.F Activating, pausing, resuming, and the client's pause request

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| F1 | BR-2.4 — `campaign_manager`; effect «تُفتح للكليبرز»; `campaign.activate` | BR:42; API:83 | Campaign manager | — |
| F2 | BR-2.5 — «سبب مكتوب»; «يتوقف التسليم الجديد. المراجعة والاحتساب مستمران لما سُلّم» | BR:43 | Campaign manager, owner | — |
| F3 | BR-2.6 — no condition; «يُفتح التسليم» | BR:44 | Campaign manager, owner | — |
| F4 | `campaign.pause` / `resume` — «`campaign_manager`، المالك»; input «سبب» | API:84 | Campaign manager, owner | — |
| F5 | BR-2.11 «العميل لا يوقف حملة نشطة مباشرة؛ يرسل طلب إيقاف يظهر لمدير الحملات.» | BR:50 | Advertiser; campaign manager | — |
| F6 | `campaign.requestPause` — «معلن»; «سبب»; «BR-2.11؛ ينشئ إشعاراً لا انتقالاً» | API:85 | Advertiser | — |
| F7 | Fourth step of R1: «الحملة تُفتح للكليبرز» | PRD:68 | Campaign manager; clipper | — |
| F8 | BR-2.13 as quoted in 2.0 (early closing of submissions) | BR:52 | system | — |
| F9 | The campaign manager's worry: «مقطع يفوته، أو ميزانية تُستنفد دون علمه» | PRD:28 | Campaign manager | — |

**[DB]**

- `cmd_campaign_activate` (M15:524-547): refusals `CAMPAIGN_NOT_FUNDED` (M15:532-535), `CAMPAIGN_NOT_STARTED` before `starts_at` (M15:536-538), `CAMPAIGN_ENDED` (M15:539-541). Activation is always a person's act: nothing activates a funded campaign by itself. The client is notified «بدأت الحملة: <code>».
- `cmd_campaign_pause(p_campaign, p_reason)` (M15:550-565): reason 3–1000 characters; clears a waiting pause request; the client is notified «أُوقفت الحملة مؤقتاً».
- `cmd_campaign_resume(p_campaign)` (M15:568-582): no reason; refused with `CAMPAIGN_ENDED` after the end date; the client is notified «استُؤنفت الحملة».
- `cmd_campaign_request_pause(p_campaign, p_reason)` (M15:585-606): only the client's owner or a member with `request_campaign` (M15:592-594), only while `active` (M15:596-598). It stores who asked, when and why (`pause_requested_at`, `pause_requested_by`, `pause_request_note`; M14:43-46) and notifies campaign managers «العميل يطلب إيقاف الحملة: <code>».
- `cmd_campaign_dismiss_pause_request(p_campaign)` (M15:609-625): the manager declines; the requester is notified «لم يُنفَّذ طلب إيقاف الحملة: <code>».
- Because notifications are not displayed before Module 10 (PROG:49; NAV:50), «يظهر لمدير الحملات» (BR:50) can only be met in Module 4 by showing the request on the admin campaign pages **[INFERRED]**.
- Closing submissions at the set share of the budget is automatic (M15:660-679) and shows as `submissions_closed_at`; the spending that triggers it arrives with Module 6 (PROG:106).

### 2.G Completing, cancelling, settling

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| G1 | BR-2.7 as quoted in 2.0; `campaign.complete` — «`campaign_manager` أو مهمة مجدولة» | BR:45; API:86 | Campaign manager; system | — |
| G2 | Background job «إغلاق الحملات المنتهية» | ARCH:78 | system | — |
| G3 | BR-2.9 — before running: «صاحب الطلب أو `campaign_manager`»; «سبب»; «إن كان هناك تمويل يُعاد كاملاً بقيد» | BR:47 | Advertiser; campaign manager | — |
| G4 | BR-2.10 — running: «المالك فقط»; «سبب مكتوب»; «يُغلق التسليم. ما احتُسب للكليبرز يبقى مستحقاً. المتبقي يُسوّى» | BR:48 | Agency owner | — |
| G5 | `campaign.cancel` — «حسب الحالة»; «سبب» | API:87 | as above | — |
| G6 | BR-2.8 as quoted in 2.0; `campaign.settle` — `finance`; `idempotency_key` | BR:46; API:88 | Finance | — |
| G7 | BR-7.8 «الحملة لا تُسوّى وفيها اعتراض مفتوح»; error `OPEN_BLOCKERS` «لا تسوية وفيها مراجعات أو اعتراضات مفتوحة» | BR:196; API:46 | Finance | — |
| G8 | BR-6.11 «تسوية الحملة — `campaign_budget` ← `client_refundable` — `finance`» | BR:159 | Finance | — |
| G9 | «الاسترداد والتسوية عند إغلاق الحملة» | REQ:117 (FIN-4) | Finance | ب |
| G10 | Tests: «التسوية وفيها مقطع قيد المراجعة أو اعتراض مفتوح تُرفض.»; «بلوغ نسبة الإغلاق يوقف التسليم ولا يوقف الاحتساب.» | TEST:33; TEST:35 | — | — |
| G11 | Irreversible acts go through a confirmation: «للأفعال التي لا تُعكس: يذكر الأثر بالأرقام، وزر التأكيد يسمّي الفعل («اصرف 1,240.50 ر.س»)» | DS:117 | whoever acts | — |
| G12 | Cancelling a running campaign: fees stay with the agency, what clippers earned stays theirs, the remainder returns to the client by a later settlement; the status stays `cancelled` | PROG:120 | Agency owner; finance | — **[PROV-7]** |

**[DB]**

- Manual completion: `cmd_campaign_complete` (M15:647-656), from active or paused. Automatic: `campaigns_run_due` completes campaigns that reached `ends_at` or ran out of budget and records which (M15:683-705; reasons `ended`, `budget_exhausted`, `manual`: M03:63). It is scheduled every five minutes where the database has `pg_cron` (M15:714-723); the server-side caller `runDueCampaigns` does not exist yet (PROG:72), and «The scheduled job has not been observed running» (PROG:105).
- Cancelling: `cmd_campaign_cancel(p_campaign, p_reason)` (M15:770-803). Draft, in review, approved: either side (campaign manager; client owner or member with `request_campaign`), and any funding is returned in full (M15:779-780). Active or paused: the agency owner only (M15:781-784). Notifications «أُلغيت الحملة» to the client or «ألغى العميل الحملة» to managers (M15:796-802).
- Settling: `cmd_campaign_settle(p_campaign)` (M15:810-872) — finance; from `completed`, or from `cancelled` when it was funded and not yet settled (M15:831-834). It refuses with `SETTLE_BLOCKED` and names the blockers out of `clips_in_review`, `open_appeals`, `reserved_balance`, `earning_window` (M15:836-853). It answers `{returned_to_client, txn_id}` (M15:871). A cancelled campaign stays `cancelled` (M15:862-866). The client is notified «سُوّيت الحملة مالياً».
- A settled campaign refuses every later change (`CAMPAIGN_LOCKED`, M15:21-23).
- Whether a settle control belongs on a Module 4 screen is not stated by any document — see X5.

### 2.H Client management in the admin panel

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| H1 | «إدارة العملاء في لوحة الإدارة.» | ROADMAP:60 | Campaign manager | — |
| H2 | «إدارة المعلنين والعلامات» | REQ:65 (ADM-1) | Campaign manager | أ |
| H3 | `/admin/clients` «المعلنون والعلامات»; `/admin/clients/:id` «ملف العميل، حملاته، فريقه، فواتيره» | MAP:63-64 | Campaign manager | — |
| H4 | Section text: «جهات المعلنين: بياناتها وفرقها وحملاتها، وإنشاء عميل وإدارة حملته نيابةً عنه.» | PANEL:19 | Campaign manager | — |
| H5 | Role scope: campaign manager «العملاء، الحملات وانتقال حالاتها، قرارات الاحتيال والاعتراضات»; sitemap roles «مدير حملات — الحملات، العملاء، قرارات الاحتيال» | BR:14; MAP:90 | Campaign manager | — |
| H6 | Admin dashboard, first release: «العملاء، الحملات ودورة حياتها، طلبات الكليبرز، …» | PRD:45 | Agency | أ (PRD:35) |
| H7 | Query `admin.clients` | API:173 | Campaign manager | — |
| H8 | «فصل بيانات العملاء عن بعضهم»; test «عميل لا يقرأ حملة عميل آخر، ولا مقاطعها، ولا فواتيره، حتى بمعرّف صحيح.» | REQ:128 (SEC-3); TEST:89 | Advertiser | أ |
| H9 | A visitor's request does not become a client by itself: «لا يتحول الطلب إلى عميل أو حملة آلياً؛ المتابعة يدوية (D1).» | DBS:234 | Campaign manager | — |

**[DB]**

- `cmd_client_create(p_name_ar, p_name_en, p_commercial_reg, p_vat_number, p_billing_email)` (M16:23-45) — campaign manager/owner; name up to 160, commercial registration up to 40, VAT number up to 40, billing email checked. "The agency opens a client account, to run campaigns on its behalf (D3). The client's own people are invited afterwards with cmd_invite_member." (M16:21-22)
- `cmd_client_update(p_org_id, …)` (M16:48-78) — the campaign manager, or the client's own owner (M16:64).
- `cmd_client_set_status(p_org_id, p_status, p_reason)` (M16:81-109) — `active` or `suspended` (M01:16); suspending needs a written reason (M16:103-105). "Suspending a client closes its dashboard to all its members; nothing is deleted." (M16:80)
- The client's team from the admin side: the campaign manager has full authority over a client's team (M12:227, :253-255), reads its members through `team_members` (M12:488-511, line 499) and its invitations (M11:35-39). The invitation link «يظهر للداعي مرة واحدة ويرسله بنفسه، إلى أن تُبنى وحدة الإشعارات» (SEC:164).
- The client list itself: the agency reads every organisation (M11:20-23) and every campaign (M11:68-71).
- «فواتيره» (MAP:64) is Module 9 (ROADMAP:99).

### 2.I The agency acting on a client's behalf, and the client seeing who did what

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| I1 | D3 «الوكالة تستطيع إدارة الحملات نيابةً عن العميل.» | CLAUDE:18 | Agency | — |
| I2 | «الوكالة تدير الحملة نيابةً عن العميل مع بقاء العميل مطّلعاً» | REQ:37 (ADV-13) | Advertiser; agency | أ |
| I3 | R5: «موظف الوكالة ينشئ الحملة ويرفع المحتوى باسم العميل، والعميل يرى كل ذلك في لوحته مع اسم من نفّذه.» | PRD:79-80 | Agency staff; advertiser | — |
| I4 | «موظف الوكالة يدخل لوحة العميل بهويته هو، وكل فعل يُسجَّل باسمه. لا «تقمّص» لحساب العميل.» | SEC:56 | Agency staff | — |
| I5 | Journey check: «ر٥ إدارة نيابةً — العميل يرى ما نُفّذ ومن نفّذه» | TEST:110 | Advertiser | — |
| I6 | «لكل انتقال: من يملكه وما شرطه، ويُسجَّل في سجل التدقيق»; «سجل تدقيق لكل إجراء مهم»; BR-2.14 | REQ:87 (CMP-2); REQ:80 (ADM-16); BR:53 | — | أ |
| I7 | The audit log itself is read by the owner only: «وهو الوحيد الذي يرى سجل التدقيق»; test «سجل التدقيق للمالك فقط.» | BR:13; TEST:95 | Agency owner | — |

**[DB] what the client can be shown with a name today**

- Every state change, including the creation: `campaign_timeline(p_campaign)` returns time, from, to, reason, `actor_name`, `actor_side` (`system`, `agency`, `brand`) to any agency role and to any member of the campaign's client — "so the client sees what the agency did on their behalf, and by whom (journey R5)" (M15:1000-1016).
- Every content item: `campaign_content` returns `added_by_name` and `added_by_side` (M14:397-415).
- Not available to the client with a name: edits of the draft, the setting of commercial terms, and who published each version of the instructions. These are written to the audit log only (M15:197, :365, :454), which the owner alone reads (I7). `campaign_terms_versions.published_by` holds an id (M03:111) the client may read (M11:73-76), but names live in `profiles`, which client members cannot read (M11:16-18; DBS:266) — see X27.

### 2.J Clipper applications decided; suspension and reinstatement

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| J1 | BR-8.1 «التسجيل بطلب. لا حملات قبل الاعتماد. (الإعداد `clipper_signup`: `application` مقترح / `invite_only`)» | BR:200 | Clipper; agency | — |
| J2 | `clipper.decideApplication` — «`community`، `campaign_manager`»; «قبول/رفض، ملاحظة» | API:95 | Community; campaign manager | — |
| J3 | BR-8.4 «الإيقاف يمنع التسليم والسحب. المستحق المحرَّر قبل الإيقاف لا يسقط إلا بقرار احتيال موثّق.» | BR:203 | Clipper; agency | — |
| J4 | `clipper.suspend` / `reinstate` — «`campaign_manager`، المالك»; «سبب» | API:99 | Campaign manager, owner | — |
| J5 | «إدارة الكليبرز (قبول، تعليق، إيقاف)» | REQ:66 (ADM-2) | Agency | أ |
| J6 | `/admin/clippers` «الكليبرز وطلبات الانضمام»; `/admin/clippers/:id` «ملف الكليبر، حساباته، مقاطعه، سجله» | MAP:68-69 | Community; campaign manager | — |
| J7 | Section text: «طلبات الانضمام وقرارها، وملف كل كليبر وحساباته وحالته.» | PANEL:27 | same | — |
| J8 | Role scope: community «طلبات الكليبرز، الدعم، المحتوى التعليمي» | BR:17 | Community | — |
| J9 | Second step of R2: «يقدّم طلباً ← يُعتمد ← …» | PRD:71 | Clipper; agency | — |
| J10 | The agency is notified of «طلب كليبر» | BR:208 | Agency | — |
| J11 | Deciding applications and suspending/reinstating are built now (minimal) instead of Module 8; campaign managers may read applications | PROG:118; PROG:79 | Community; campaign manager | — **[PROV-5]** |

**[DB]**

- Waiting list: `clipper_applications_list(p_status default 'pending')` returns id, user_id, display_name, full_name, email, country, city, bio, answers, sample_links, status, decision_note, created_at, decided_at — oldest first, at most 200 — to community, campaign manager and owner (M16:215-229). Application states: `pending`, `approved`, `rejected` (M01:22).
- Deciding: `cmd_clipper_decide_application(p_application, p_decision, p_note)` (M16:135-170) — `approved` or `rejected`; a second decision is refused (`ALREADY_DECIDED`, M16:150-152); a rejection needs a written note of at least 3 characters (`REASON_REQUIRED`, M16:153-155); approval moves the clipper from `applied` to `approved` (M16:159-163). Notifications: «قُبل طلب انضمامك», link `/clipper/campaigns`, or «لم يُقبل طلب انضمامك», link `/clipper/application` (M16:166-169). "A rejection needs a written note, and the person may apply again." (M16:133-134)
- Suspending: `cmd_clipper_suspend(p_clipper, p_reason)` (M16:174-193) — campaign manager/owner only (M16:180), not community; approved → suspended; reason required. "suspension stops joining, submitting and withdrawing. Money already released is not taken away by a suspension." (M16:172-173). The clipper is notified «أُوقف حسابك مؤقتاً», link `/clipper`.
- Reinstating: `cmd_clipper_reinstate(p_clipper)` (M16:195-212) — no reason; «أُعيد تفعيل حسابك».
- Clipper states: `applied`, `approved`, `suspended`, `banned` (M01:21). No command sets `banned` — see X8.
- Already built on the clipper side: `/clipper/application` shows a rejected application with the team's note and lets the person apply again (`platform/app/[locale]/(panel)/clipper/application/page.tsx:39-61`; texts «لم يُقبل طلبك السابق. تستطيع التقديم من جديد.» and «ملاحظة الفريق», `platform/lib/i18n/messages/ar/application.json:6-7`). The clipper home carries the state texts: label «مقبول في الشبكة» (PANEL:138) with lead «تستطيع الانضمام للحملات عند فتحها.» (PANEL:144); label «موقوف مؤقتاً» (PANEL:139) with lead «لا يمكنك الانضمام لحملات جديدة الآن. تواصل مع الوكالة.» (PANEL:145); label «محظور» (PANEL:140) with lead «حسابك في الشبكة مغلق. تواصل مع الوكالة إن رأيت أن في ذلك خطأ.» (PANEL:146). A rejected applicant is not handled on that home page — see X47.

### 2.K A clipper browsing campaigns, what they may see, accepting the instructions, joining, leaving

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| K1 | «تصفح الحملات المفتوحة مع تصفية بالمنصة والفئة والمكافأة»; `/clipper/campaigns` «الحملات المفتوحة (تصفية: منصة، فئة، مكافأة)» | REQ:45 (CLP-3); MAP:43 | Clipper | أ |
| K2 | «تفاصيل الحملة وشروط القبول»; `/clipper/campaigns/:id` «تفاصيل الحملة، الشروط، المحتوى الخام، الانضمام» | REQ:46 (CLP-4); MAP:44 | Clipper | أ |
| K3 | «الانضمام للحملة» | REQ:48 (CLP-6) | Clipper | أ |
| K4 | «انضمام الكليبر للحملة وقبول الشروط.» | ROADMAP:61 | Clipper | — |
| K5 | Section text: «الحملات المفتوحة لك بشروطها وسعرها، والانضمام إليها.» | PANEL:157 | Clipper | — |
| K6 | BR-8.1 «…لا حملات قبل الاعتماد.» | BR:200 | Clipper | — |
| K7 | BR-8.2 «الانضمام لحملة يتطلب الموافقة على إصدار التعليمات الحالي، وتُسجَّل.» | BR:201 | Clipper | — |
| K8 | BR-8.3 «الكليبر يرى قبل الانضمام: السعر، الحد الأدنى، سقف المقطع، مدة الحجز، ونسبة المتبقي من الميزانية. لا يرى رسوم الوكالة ولا مبلغ الميزانية.» | BR:202 | Clipper | — |
| K9 | `clipper.joinCampaign` — «كليبر معتمد»; «`campaign_id`، `terms_version`»; «BR-8.2؛ يُرفض إن لم يطابق الإصدار الحالي» | API:100 | Clipper | — |
| K10 | `clipper.leaveCampaign` — «مقاطعه المسلَّمة تبقى» | API:101 | Clipper | — |
| K11 | Queries `clipper.openCampaigns`, `clipper.campaign(id)` | API:172 | Clipper | — |
| K12 | Access table: the clipper reads of `campaigns` «النشطة المفتوحة له + ما انضم إليه، **دون** `fee_amount` و`rewards_budget` الخام»; «الكليبر يقرأ `clipper_campaigns` و`clipper_campaign_terms` ولا يقرأ جدول `campaigns`.» | DBS:257; DBS:266 | Clipper | — |
| K13 | Test: «كليبر لا يرى رسوم الوكالة ولا مبلغ الميزانية الخام.» | TEST:91 | Clipper | — |
| K14 | What the clipper wants: «حملات واضحة الشروط، وصرف عادل وفي موعده» | PRD:27 | Clipper | — |
| K15 | Clipper dashboard, first release: «الرئيسية، الحملات المفتوحة والانضمام، تسليم مقطع، …» | PRD:44 | Clipper | أ (PRD:35) |
| K16 | Part of R2: «ينضم لحملة ويوافق على شروطها» | PRD:71 | Clipper | — |
| K17 | Developer rule: "A view or reader shown to clippers never selects a budget amount or a fee column (BR-8.3)." | GUIDE:105-106 | — | — |

**[DB] exactly what a clipper can be shown**

- `clipper_campaigns` (M15:877-897) has these columns and no others: id, code, title_ar, title_en, objective, audience_note, category, status, platforms, pricing_model, rate_per_1000, fixed_reward, min_views, clip_cap, clipper_cap, earning_window_days, hold_days, audience_rule, starts_at, ends_at, submissions_closed_at, current_terms_version, is_demo, brand_name_ar, brand_name_en, `joined`, `budget_remaining_pct` (a whole number 0–100), `accepted_terms_version`, `participation`.
- Which rows: active campaigns, for approved clippers (M15:895); plus any campaign in which the clipper has a participation row, while that campaign is active, paused, completed or settled (M15:896). The matrix states it: "Campaign A is active; campaign B is paused and only its participant (clipperY) keeps seeing it." (MATRIX:94-96)
- The instructions: `clipper_campaign_terms` gives campaign_id, version, body_ar, body_en, requirements, change_note, published_at — every version of a campaign the clipper can see, without the commercial snapshot (M11:118-123).
- Joining: `cmd_campaign_join(p_campaign, p_terms_version)` (M15:901-955). Refusals: `CLIPPER_NOT_APPROVED` (M15:917-919); `FORBIDDEN` for a clipper the manager removed (M15:923-925); `NOT_FOUND` when the campaign is not open; `CAMPAIGN_CLOSED` when it ended or stopped taking clips, for someone not yet in it (M15:931-933); `TERMS_OUTDATED` when the version sent is no longer the current one — "the instructions changed while the page was open" (M15:934-936). The same command is how a joined clipper accepts a newer version; each acceptance is recorded (`campaign.terms_accepted`, with `first_time`; M15:952-954).
- Leaving: `cmd_campaign_leave` (M15:957-975). A clipper who left may come back; one the manager removed may not (CTEST:799; `cmd_campaign_remove_participant`, M15:978-997, which notifies «أُخرجت من الحملة: <code>»).
- Participant states: `joined`, `left`, `removed` (M01:32). The agency's list of participants: `campaign_participants_list(p_campaign)` — clipper_id, display_name, status, accepted_terms_version, joined_at, clipper_status (M15:1019-1028).
- Content: visible items only, and only after joining (2.B).
- `is_demo` marks sample campaigns; sample data carries the «بيانات تجريبية» label (DBS:18; GUIDE:196-199).

### 2.L Requirements that cut across the topics

| # | Requirement | Source | Persona | Priority |
|---|---|---|---|---|
| L1 | «حالات الحملة: مسودة، قيد المراجعة، معتمدة، نشطة، متوقفة مؤقتاً، مكتملة / مستنفدة الميزانية، ملغاة، مسوّاة مالياً» | REQ:86 (CMP-1) | all | أ |
| L2 | Notifications: client «عند: تغيّر حالة حملته، مقاطع بانتظار رأيه، بلوغ 70٪ و90٪ من الميزانية، صدور فاتورة أو تقرير»; agency «عند: طلب حملة، طلب كليبر، …» | BR:208 | Advertiser; agency | — |
| L3 | «كل أمر ناجح يكتب حدثاً في `audit_log`، وما يلزمه إشعار يضيف مهمة للطابور.» | API:207 | — | — |
| L4 | «صلاحيات حسب الدور، تُتحقق في الخادم»; three layers «الواجهة تخفي ما لا يحق، الخادم يرفض ما لا يحق، القاعدة (RLS) تمنع ما لا يحق.» | REQ:129 (SEC-4); SEC:50 | all | أ |
| L5 | «غير موجود» و«لا تملك رؤيته» يعيدان الرد نفسه (404). | SEC:54; API:40 | all | — |
| L6 | «حالات الفراغ والخطأ والتحميل لكل شاشة»; «لا زر بلا وظيفة» | REQ:148-149 (UX-6, UX-7) | all | أ |
| L7 | The client's own view of money: «يعرف من لوحته ما صُرف وما تبقى دون أن يسأل» | PRD:17 | Advertiser | — |

**[DB] notes for L**

- Notification rows are written at each step with a link to a Module 4 page (`/admin/campaigns/<id>`, `/brand/campaigns/<id>`, `/clipper/campaigns/<id>`, `/clipper/campaigns`, `/clipper/application`, `/clipper`), but «showing and emailing them is Module 10» (PROG:49). The 70 % and 90 % budget notices of BR:208 are not produced by this layer.
- Written reasons are 3–1000 characters wherever a command asks for one (M15:74-83).
- Status labels that exist today in `platform/lib/i18n/messages/ar/status.json`: «معتمد» (:2), «قيد المراجعة» (:3), «نشطة» (:7), «مسودة» (:8), «متوقفة مؤقتاً» (:9), «مسوّاة مالياً» (:10), «بانتظار القرار» (:14). Missing: مكتملة, ملغاة, and the feminine «معتمدة» used for campaigns (BR:29) — see X22.

---

## 3. Pages: what Module 4 delivers now, and what belongs to later modules

The sitemap's paths are «مقترحة وتُثبَّت في المواصفات» (MAP:3). The list of pages PROGRESS.md plans for this module is PROG:78-80. The menu entries and their module numbers are in NAV:22-65; the sentence each unbuilt section shows is its `what` text in PANEL.

### 3.1 Advertiser dashboard (`/brand`)

**Delivered by Module 4** (PROG:78)

| Page | The sitemap says | The panel texts say | Also |
|---|---|---|---|
| `/brand/campaigns` | «الحملات (حالية / سابقة)» (MAP:25) | menu «الحملات» (PANEL:98); «طلب حملة جديدة، ومتابعة حملاتك وحالاتها وميزانياتها.» (PANEL:99) | ADV-2 (REQ:26); query `brand.campaigns` (API:171); NAV:45 marks it module 4 |
| `/brand/campaigns/new` | «طلب حملة جديدة (متعدد الخطوات)» (MAP:26) | «طلب حملة جديدة…» (PANEL:99) | ADV-3, ADV-4 (REQ:27-28); API:75-78; «Build the client's three campaign pages first (draft → content → send for review)» (PROG:140) |
| `/brand/campaigns/:id` | «تفاصيل الحملة» (MAP:27), with five sub-pages (MAP:28-32) | — | query `brand.campaign(id)` (API:171); «تفاصيل الحملة» (PRD:43) |

The five sub-pages the sitemap puts under `/brand/campaigns/:id`:

| Sub-page | The sitemap says | Module | Why |
|---|---|---|---|
| `overview` | «الأرقام والتقدم» (MAP:28) | 4 for the state, terms, dates, history and pause request; the numbers arrive with 5 and 6 and the dashboard work of 7 (ROADMAP:83) | **[INFERRED]** from ROADMAP:67-77 |
| `clips` | «المقاطع المقدَّمة والمعاينة والقرار» (MAP:29) | 5 | ROADMAP:69; NAV:46 |
| `assets` | «المحتوى الخام والمرفقات» (MAP:30) | **4** | ROADMAP:58 |
| `report` | «تقرير المشاهدات والنتائج» (MAP:31) | 9 for the final report, 7 for performance | ROADMAP:99, :83; NAV:47 |
| `spend` | «الصرف من الميزانية» (MAP:32) | needs the accrual of 6 | ROADMAP:76; ADV-8 (REQ:32) **[INFERRED]** |

**[DB] what the client's campaign page can read today:** the campaign row — the whole row, including `rewards_budget` and `fee_amount` (M11:68-71); the versions of the instructions (M11:73-76); the content with who added it (`campaign_content`); the history with who did each step (`campaign_timeline`); participation rows (M11:85-90) but not the clippers' names, because clipper profiles are readable only by the clipper and the agency (M11:41-44) **[INFERRED]**; the summary row `campaign_stats` (approved_views, clips_submitted, clips_approved, clippers_count, spent, reserved, remaining: M06:117-127; M11:207-210), of which Module 4 maintains only `clippers_count` and `remaining` (M15:542, :947, :970, :989, :867); the funding state for members with `view_billing` (M16:267-285).

**An existing page that Module 4 makes untrue:** the `/brand` home tells the client «طلب الحملة من داخل اللوحة يُبنى في وحدة «الحملات». حتى ذلك الحين أرسل طلبك من نموذج الموقع ويصل لمدير الحملات.» (PANEL:129) and its button leads to the public form (`platform/app/[locale]/(panel)/brand/page.tsx:29-38`). "A feature that is not built says so" (GUIDE:198) cuts both ways **[INFERRED]**.

**Later modules — not to be built now**

| Page or part | The sitemap says | Module | Source |
|---|---|---|---|
| `/brand` with real numbers | «نظرة عامة ★» (MAP:24) | 7 | NAV:44; ROADMAP:83 |
| menu `clips`, sub-page `clips` | MAP:29 | 5 | NAV:46; PANEL:102-103 |
| menu `reports`, sub-page `report` | MAP:31 | 9 | NAV:47; PANEL:106-107 «أداء كل حملة يوماً بيوم، وتقريرها الختامي.» |
| sub-page `spend` | MAP:32 | 6 / 7 | ROADMAP:76, :83 **[INFERRED]** |
| `/brand/billing` | «الفواتير والمدفوعات» (MAP:33) | 9 | NAV:48; PANEL:110-111 «فواتيرك وما مُوّل وما سُوّي. كل المبالغ محاكاة حتى اعتماد مزود الدفع.» |
| `/brand/messages` | «التواصل مع الفريق» (MAP:34) | 10 | NAV:49 |
| `/brand/notifications` | «الإشعارات» (MAP:35) | 10 | NAV:50; ROADMAP:105 |
| `/brand/settings` | «الحساب والفريق والصلاحيات» (MAP:36) | exists as `team`, already built | NAV:51; PANEL:122 |

### 3.2 Clipper dashboard (`/clipper`)

**Delivered by Module 4** (PROG:80)

| Page | The sitemap says | The panel texts say | Also |
|---|---|---|---|
| `/clipper/campaigns` | «الحملات المفتوحة (تصفية: منصة، فئة، مكافأة)» (MAP:43) | menu «الحملات المفتوحة» (PANEL:156); «الحملات المفتوحة لك بشروطها وسعرها، والانضمام إليها.» (PANEL:157) | CLP-3 (REQ:45); query `clipper.openCampaigns` (API:172); NAV:57 marks it module 4 |
| `/clipper/campaigns/:id` | «تفاصيل الحملة، الشروط، المحتوى الخام، الانضمام» (MAP:44) | — | CLP-4, CLP-5, CLP-6 (REQ:46-48); query `clipper.campaign(id)` (API:172); BR:201-202 |

**An existing page that Module 4 makes untrue:** an approved clipper's home says «الحملات وتسليم المقاطع والأرباح تُبنى في الوحدات التالية. حين تُفتح حملة لك تظهر هنا.» (PANEL:194; `platform/app/[locale]/(panel)/clipper/page.tsx:41-43`). The approval notice already links to `/clipper/campaigns` (M16:166-169).

**Later modules — not to be built now**

| Page | The sitemap says | Module | Source |
|---|---|---|---|
| `/clipper` with real numbers | «الرئيسية ★» (MAP:42) | 7 | NAV:55; ROADMAP:84 |
| `/clipper/clips`, `/clipper/clips/submit`, `/clipper/clips/:id` | «مقاطعي…»، «تسليم رابط مقطع»، «تفاصيل المقطع وسجل المشاهدات والاعتراض» (MAP:45-47) | 5 (the view history comes with 6) | NAV:58; ROADMAP:67-69 |
| `/clipper/earnings` | «الأرباح وسجل المكافآت» (MAP:48) | 6 | NAV:59 |
| `/clipper/withdrawals` | «طلبات السحب» (MAP:49) | 9 | NAV:60; ROADMAP:98 |
| `/clipper/accounts` | «حسابات التواصل المربوطة» (MAP:50) | 5 | NAV:61; ROADMAP:68 |
| `/clipper/leaderboard` | «المتصدرون (أولوية ج)» (MAP:51) | none; switched off (ROADMAP:142; BR:204) | no menu entry |
| `/clipper/referrals` | «الإحالات (إن اعتُمدت)» (MAP:52) | none; switched off | no menu entry |
| `/clipper/learn` | «مركز التدريب» (MAP:53) | 10 | NAV:62 |
| `/clipper/support` | «الدعم» (MAP:54) | 10 | NAV:63 |
| `/clipper/notifications` | «الإشعارات» (MAP:55) | 10 | NAV:64 |
| `/clipper/profile` | «الملف الشخصي وبيانات الدفع» (MAP:56) | no menu entry; payout details are 9 (ROADMAP:98 «وسائل الصرف») | **[INFERRED]** |
| `/clipper/application` | not in the sitemap | already built | NAV:56 |

On `/clipper/campaigns/:id` itself: submitting a clip is Module 5 (ROADMAP:67) and anything about earnings is Module 6. The page shows the offer, the instructions, the visible content after joining, and join/leave — nothing else.

### 3.3 Admin dashboard (`/admin`)

**Delivered by Module 4** (PROG:79)

| Page | The sitemap says | The panel texts say | Also |
|---|---|---|---|
| `/admin/clients` | «المعلنون والعلامات» (MAP:63) | menu «العملاء» (PANEL:18); «جهات المعلنين: بياناتها وفرقها وحملاتها، وإنشاء عميل وإدارة حملته نيابةً عنه.» (PANEL:19) | ADM-1 (REQ:65); query `admin.clients` (API:173); NAV:25 — module 4, role `campaign_manager` |
| `/admin/clients/:id` | «ملف العميل، حملاته، فريقه، فواتيره» (MAP:64) | PANEL:19 | «فواتيره» is Module 9 (ROADMAP:99) |
| `/admin/campaigns` | «الحملات (كل الحالات)» (MAP:65) | menu «الحملات» (PANEL:22); «كل الحملات وحالاتها: مراجعة الطلب، كتابة الشروط، الاعتماد، الفتح، الإيقاف، الإغلاق.» (PANEL:23) | query `admin.campaigns(filter)` (API:173); NAV:26 — module 4, role `campaign_manager` |
| `/admin/campaigns/new` | «إنشاء حملة (لنفسها أو نيابةً عن عميل)» (MAP:66) | «…وإنشاء عميل وإدارة حملته نيابةً عنه.» (PANEL:19) | ADM-4 (REQ:68); see X15 for «لنفسها» |
| `/admin/campaigns/:id` | «إدارة الحملة: الإعدادات، الميزانية، الأسعار، التعليمات، المرفقات» (MAP:67) | PANEL:23 | query `admin.campaign(id)` (API:173); ADM-5, ADM-7 (REQ:69, :71) |
| `/admin/clippers` — minimal | «الكليبرز وطلبات الانضمام» (MAP:68) | menu «الكليبرز» (PANEL:26); «طلبات الانضمام وقرارها، وملف كل كليبر وحساباته وحالته.» (PANEL:27) | «a minimal `/admin/clippers` (decide applications, suspend, reinstate)» (PROG:79) **[PROV-5]**; NAV:27 still says module 8 and role `community` only — X8; queries `admin.applications`, `admin.clippers` (API:173) |

**Later modules — not to be built now**

| Page | The sitemap says | Module | Source |
|---|---|---|---|
| `/admin` | «غرفة العمليات» (MAP:62) | 8 | NAV:23; ROADMAP:91 «لوحة المتابعة»; PANEL:86 |
| `/admin/requests` | not in the sitemap | already built | NAV:24 |
| `/admin/clippers/:id` | «ملف الكليبر، حساباته، مقاطعه، سجله» (MAP:69) | 8 (ROADMAP:91 «إدارة الكليبرز»); not in PROG:79 | — |
| `/admin/review` | «طابور مراجعة المقاطع» (MAP:70) | 5 | NAV:28 |
| `/admin/views` | «متابعة المشاهدات والإدخال اليدوي» (MAP:71) | 6 | NAV:29 |
| `/admin/flags` | «الحالات المشبوهة» (MAP:72) | 6 | NAV:30 |
| `/admin/appeals` | «الاعتراضات والنزاعات» (MAP:73) | 8 | NAV:31 |
| `/admin/rewards` | «المكافآت والدفعات» (MAP:74) | 6 | NAV:32 |
| `/admin/withdrawals` | «طلبات السحب» (MAP:75) | 9 | NAV:33 |
| `/admin/ledger` | «الدفتر المالي» (MAP:76) | 9 | NAV:34 |
| `/admin/reports` | «التقارير المالية والتشغيلية» (MAP:77) | 9 | NAV:35 |
| `/admin/content` | «المحتوى التعليمي» (MAP:78) | 10 | NAV:36 |
| `/admin/support` | not in the sitemap | 10 | NAV:37 |
| `/admin/notifications` | «الإشعارات والقوالب» (MAP:79) | 10 (ROADMAP:105) | no menu entry |
| `/admin/team` | «الموظفون والصلاحيات» (MAP:80) | already built | NAV:38 |
| `/admin/settings` | «إعدادات النظام» (MAP:81) | 8 | NAV:39 |
| `/admin/audit` | «سجل التدقيق» (MAP:82) | 8 | NAV:40 |

Parts of the Module 4 admin pages that are later modules: the campaign's clips and review (5); views, accrual and spending (6); invoices, refund and the final report (9). Whether the settle control appears now is X5; where finance reaches a campaign is X7.

### 3.4 What no document gives for these pages **[GAP]**

- **No approved picture of any of them.** The approved direction drew the home page, the clipper home, the advertiser home, the foundations and two mobile screens (VIS:11-18); «لوحة الإدارة وبقية الشاشات: مؤجلة حسب تعليماتك.» (VIS:81). For admin density the reference is the model at `/dev/admin-model` (M3R:16, :55; DS:178; CLAUDE:61).
- **No key number or state is named for the blue stage of any Module 4 page**, although one is required on each: «**لوح أزرق واحد في كل شاشة.** يحمل أهم رقم فيها. لا لوحان في شاشة، ولا شاشة لوحة بلا لوح.» (DS:8); "carrying the screen's key number or state" (GUIDE:177-179).
- No document lists the columns of a Module 4 list, the steps of the «متعدد الخطوات» form (MAP:26), or the order of sections on a campaign page.
- No document says which of the eight states count as «حالية» and which as «سابقة» (MAP:25).
- No document says what a member of a suspended client sees. The database closes the dashboard (M16:80) and the page guard answers "not found" when there is no active client (`platform/lib/auth/guards.ts:46-51`; M10:127-133).

---

## 4. Journeys R1 and R5, step by step

«كل رحلة اختبار قبول من طرف إلى طرف» (PRD:65); each is «سيناريو Playwright كامل بعدة مستخدمين» (TEST:102).

### 4.1 R1 — «حملة من الطلب إلى التسوية» (PRD:67-68)

| Step | The journey says (PRD:68) | Who | Where | Rule | Module |
|---|---|---|---|---|---|
| 1 | «العميل يطلب حملة ويرفع المحتوى» | Advertiser: the owner, or a member with `request_campaign` | `/brand/campaigns/new`, then `/brand/campaigns/:id` | BR-2.1 (BR:39) | **4** |
| 2 | «مدير الحملات يراجع ويحدد السعر والحدود ويعتمد» | Campaign manager | `/admin/campaigns`, `/admin/campaigns/:id` | BR-2.2, BR-2.3 (BR:40-41); BR-6.22 (BR:181) | **4** |
| 3 | «المالية تسجّل التمويل» | Finance | no page is named by any document (X6, X7) | BR-6.1, BR-6.2 (BR:149-150) | 9 by the roadmap (ROADMAP:98); built now in simulation **[PROV-3]** (PROG:116) |
| 4 | «الحملة تُفتح للكليبرز» | Campaign manager activates; approved clippers then see it | `/admin/campaigns/:id`; `/clipper/campaigns` | BR-2.4 (BR:42); BR-8.1 to 8.3 (BR:200-202) | **4 — the last step Module 4 covers** |
| 5 | «المقاطع تُراجع وتُحتسب» | Reviewer; the system | — | BR-3, BR-4, BR-5 | 5 and 6 |
| 6 | «تنتهي الحملة» | The system, or the campaign manager | — | BR-2.7 (BR:45) | the transition exists and is tested in the database (CTEST:420); as a step of the whole journey it sits in Module 9's gate (ROADMAP:101) |
| 7 | «المالية تسوّيها ويصدر التقرير الختامي» | Finance | — | BR-2.8 (BR:46) | 9 (ROADMAP:98-99, :101) |

**"The first part of R1" is defined nowhere.** The gate says only «الجزء الأول من الرحلة ر١» (ROADMAP:63) and PROGRESS.md repeats «browser journeys ر١ (first part) and ر٥» (PROG:82). Reading it as steps 1–4 is **[INFERRED]**: step 5 needs Modules 5–6, and Module 9's gate is «الرحلة ر١ كاملة حتى التسوية» (ROADMAP:101). Step 3 is inside this part only because of **[PROV-3]**.

The check for the journey: «كل حالة تظهر صحيحة في اللوحات الثلاث؛ الأرقام متطابقة بينها؛ التقرير الختامي يطابق الدفتر» (TEST:106). For the first part that means the states مسودة, قيد المراجعة, معتمدة, نشطة appear correctly wherever they may be seen; the final report is Module 9.

Steps 1–4 in detail:

| # | Action | Result | Reference |
|---|---|---|---|
| 1a | The advertiser opens the campaigns list and starts a request | — | MAP:25-26 |
| 1b | Fills the request: title, objective, audience, platforms, requested budget | A draft with its own code; state «مسودة» | API:75; REQ:27; M15:127-167 |
| 1c | Adds raw content: a file, or a link **[PROV-1]** | At least one raw item is needed to go on | REQ:28; BR:39; PROG:114 |
| 1d | Sends it for review | State «قيد المراجعة»; «إشعار لمدير الحملات» | API:78; BR:39 |
| — | From here the client can no longer edit the draft (API:76) nor remove content (M14:346); it may still add content (M14:99-102) and may cancel with a reason (BR:47) | — | — |
| 2a | The campaign manager finds it among «كل الحالات» and opens it | — | MAP:65, :67 |
| 2b | Either returns it with a written note → «مسودة» again, «إشعار للعميل بالمطلوب»; the client corrects and sends again | — | BR:40; API:79 |
| 2c | Or sets the commercial terms: pricing, limits, fee, dates, `client_can_review` | The fee amount is computed from the fee model | API:80; BR:181; M15:370 |
| 2d | Publishes the first version of the instructions | Version 1 | API:81; BR:41 |
| 2e | Approves | State «معتمدة»; «تُثبَّت الشروط التجارية»; the client and finance are notified | BR:41; M15:492-496 |
| 3a | Finance records the money received — simulated only | Labelled «محاكاة» | BR:149; BR:170; CLAUDE:22 |
| 3b | Finance confirms the allocation to the campaign | The campaign is funded; campaign managers are notified | BR:150; M16:382-383 |
| 4a | The campaign manager activates, once funding is confirmed and the start date has come | State «نشطة»; «تُفتح للكليبرز» | BR:42; API:83 |
| 4b | An approved clipper sees the campaign, opens it, sees the price, the minimum, the clip cap, the hold period and the share of the budget left, reads the current instructions, accepts them and joins | The acceptance is recorded with its version | BR:200-202; API:100. This is also a step of R2 (PRD:71), whose gate is Module 7 (ROADMAP:87) |

Who can see the campaign at each state **[DB]**: the agency, always (M11:68-71; DBS:257 «الكل»); the client's members, always, for their own campaigns (M11:68-71); a clipper, only when it is active and they are approved, or when they have taken part in it (M15:893-897).

### 4.2 R5 — «الوكالة تدير نيابةً عن العميل» (PRD:79-80)

«موظف الوكالة ينشئ الحملة ويرفع المحتوى باسم العميل، والعميل يرى كل ذلك في لوحته مع اسم من نفّذه.»

| Step | The journey says | Who | Where | What carries the name |
|---|---|---|---|---|
| 0 | (before the journey) the client exists: opened by the agency — «إنشاء عميل» (PANEL:19) — or by its own sign-up, which «ينشئ جهة ومالكها» (API:59) | Campaign manager, or the client itself | `/admin/clients` | — **[INFERRED as a precondition]** |
| 1 | «موظف الوكالة ينشئ الحملة … باسم العميل» | Campaign manager or owner (M15:151-153) | `/admin/campaigns/new` (MAP:66) | the first history row holds the person; `managed_by` is set (M15:160-163) |
| 2 | «… ويرفع المحتوى باسم العميل» | the same | `/admin/campaigns/:id` (MAP:67 «المرفقات») | each item records who added it (M14:24-29) |
| 3 | «والعميل يرى كل ذلك في لوحته مع اسم من نفّذه.» | Any member of the client (M15:1014; M14:413) | `/brand/campaigns`, `/brand/campaigns/:id` | `campaign_timeline.actor_name` and `actor_side`; `campaign_content.added_by_name` and `added_by_side` |

- **All three steps fall inside Module 4's scope** (ROADMAP:58) **[INFERRED]**; step 3 is the last. The roadmap nevertheless places R5 in Module 8's gate (ROADMAP:94), while PROGRESS.md plans its browser journey now (PROG:82) — X27.
- The check: «ر٥ إدارة نيابةً — العميل يرى ما نُفّذ ومن نفّذه» (TEST:110).
- The staff member acts as themself: «موظف الوكالة يدخل لوحة العميل بهويته هو، وكل فعل يُسجَّل باسمه. لا «تقمّص» لحساب العميل.» (SEC:56) — see X41 for the wording «يدخل لوحة العميل».
- A client opened by the agency has no members until someone is invited (M16:21-22), and the invitation link is handed over by hand (SEC:164). Step 3 cannot be performed for such a client before that.
- What step 3 cannot show with a name today is listed under 2.I.

---

## 5. Requirements that bind every screen

### 5.1 Non-functional (PRD:84-93)

| Area | Requirement | Source |
|---|---|---|
| Languages | «العربية أساسية والإنجليزية مدعومة. كل نص في ملفات ترجمة، ولا نص ثابت في المكوّنات» | PRD:86; CLAUDE:19 (D4); REQ:143 (UX-1) |
| | Texts live in `platform/lib/i18n/messages/<language>/<section>.json`; a key is added to both languages; `npm run check:conventions` fails when a key exists in one language only | GUIDE:207-225; CLAUDE:62 |
| | Test: «لا نص ثابت خارج ملفات الترجمة (فحص آلي)، ولا مفتاح ترجمة ناقص في إحدى اللغتين.» | TEST:119 |
| | Wording: direct verbs; the fixed nouns «كليبر»، «معلن»، «مقطع»، «حملة»، «مشاهدات معتمدة»، «مكافأة»; an error says what happened and how to fix it; «**لا مبالغة ولا علامات تعجب.**» | DS:164-167 |
| | English runs 20–30 % longer; no fixed widths | DS:101 |
| Direction | «RTL و LTR كاملان من شيفرة واحدة» | PRD:87; REQ:144 (UX-2) |
| | «لا خاصية `left/right` فيزيائية في الشيفرة (فحص آلي).» | TEST:118; GUIDE:190-191 |
| | Handles, links and identifiers always left-to-right; numbers left-to-right (`num`, `dir="ltr"` or `<bdi>`) | DS:100; GUIDE:192-195 |
| Widths | «من عرض 360 إلى 1920 دون تمرير أفقي» | PRD:88; REQ:145 (UX-3) |
| | Mobile below 768: one column. Tablet 768–1199: two columns. Desktop from 1200: sidebar 240 px, content up to 1280 px | DS:88-90 |
| | A table becomes cards on mobile: «على الجوال يتحول كل صف إلى بطاقة، لا تمرير أفقي» | DS:115; GUIDE:181 |
| | Tests: screenshots at 360 / 768 / 1440 in both languages; «**لا تمرير أفقي** في أي صفحة عند أي عرض من 360 فأكثر (فحص آلي: `scrollWidth ≤ clientWidth`).» | TEST:116-117 |
| Accessibility | «WCAG 2.2 مستوى AA: تباين، لوحة مفاتيح، قارئ شاشة، تقليل الحركة» | PRD:89; REQ:147 (UX-5) |
| | Visible focus; everything by keyboard; targets of at least 44×44 px; a state never by colour alone; skip link; errors tied to their fields and announced; a form is not emptied by an error | DS:154-160 |
| | Status chip: «نص دائماً، لا لون وحده»; smallest text 13 px | DS:112; DS:73 |
| | Test: «صفر مخالفات axe حرجة؛ كل رحلة تُنفَّذ بلوحة المفاتيح فقط؛ مراجعة يدوية بقارئ شاشة للرحلتين ر١ و ر٢.» | TEST:121 |
| Honesty labels | «كل رقم بمصدره ووقته؛ كل تجريبي موسوم؛ كل محاكاة موسومة» | PRD:93 |
| | «واجهة المستخدم تعرض مع كل رقم: مصدره ووقت آخر قراءة. رقم تجريبي يوسم «تجريبي»» | BR:92 (BR-4.6); REQ:108 (VW-12) |
| | Every simulated amount carries the «محاكاة» chip; the environment bar «بيئة اختبار — بيانات تجريبية» stays on outside production | DS:132-133; BR:170; ARCH:110 |
| | «كل بيانات العرض التجريبية توسم بوضوح «بيانات تجريبية».»; «لا تُعلن ميزة مكتملة قبل اختبارها فعلياً.» | CLAUDE:43; CLAUDE:42 |
| | "A feature that is not built says so — it is never drawn as if it worked."; «لا زر بلا وظيفة» | GUIDE:198-199; REQ:149 (UX-7) |
| | Test: «اختبار يثبت أن كل رقم مشاهدات يحمل مصدره، وكل مبلغ محاكى يحمل وسمه، وأن شريط البيئة ظاهر خارج الإنتاج.» | TEST:122 |
| Performance | «صفحة اللوحة في أقل من ثانيتين على اتصال جوال متوسط» | PRD:90 |
| | Targets «مقترحة، وتُراجع بعد القياس الفعلي»: heaviest dashboard page under two seconds on a phone; heaviest list query under 200 ms in the database | TEST:141-142, :146 |
| | Lists page by cursor, at most 100 a page; dashboards read the summary tables | API:23; ARCH:143-145 |
| Design system | One blue stage per screen; the page heading is the only `h1`, the stage sits under it as `h2` | DS:8; GUIDE:177-179 |
| | No colour or size written in a component; tokens only | DS:16 |
| | Button at least 44 px high, with all its states; «زر أساسي واحد في كل منطقة» | DS:111 |
| | Field: «تسمية فوق الحقل دائماً. رسالة الخطأ تحت الحقل وتقول كيف يُصلَح» | DS:113 |
| | Confirmation for what cannot be undone, naming the effect in numbers and the act on the button | DS:117 |
| | Empty state: «جملة تشرح وزر للخطوة التالية»; loading: «بشكل المحتوى القادم، لا دوّار» | DS:119-120 |
| | Budget bar: «ثلاثة أجزاء: مصروف، محجوز، متبقٍ، مع مفتاح نصي بالأرقام تحته» | DS:128 |
| | The admin panel «تتبع النظام نفسه بكثافة أعلى (جداول أكثر، لوح أصغر)» | DS:178 |
| | Look at `/dev/components` before writing a component; add a new shared one to that gallery | GUIDE:174-176 |
| | «**لا وضع داكن في الإصدار الأول.**» | DS:47 |
| Every page's states | «حالات الفراغ والخطأ والتحميل لكل شاشة»; «كل صفحة تُختبر فارغة، محمِّلة، بخطأ، وببيانات طويلة (أسماء وأرقام كبيرة).» | REQ:148 (UX-6); TEST:120 |
| Numbers, money, dates | Latin tabular digits; the amount then «ر.س»; thousands separator and two decimals; Gregorian dates such as «22 ديسمبر 2026», relative times for recent events | DS:74-75; DS:168-169; PRD:118 |
| | «**الوقت:** ISO 8601 بتوقيت UTC. العرض بتوقيت الرياض في الواجهة.»; money as whole halalas | API:21; API:20; GUIDE:170 |
| How a screen reaches data | «لا مكوّن واجهة يكتب في القاعدة مباشرة.»; a server action validates, counts the attempt where a limit applies, calls the command, and returns a stable code | ARCH:58; GUIDE:151-157 |
| | A page starts with `pageStart` and a guard; whoever may not open it gets "not found" | GUIDE:164-167; `platform/lib/auth/guards.ts:11-12` |

### 5.2 Security

**Uploads**

- The six rows of SEC:85-90, quoted in 2.B (B5–B10): private containers, allow-list checked on the content, a limit per type, large raw content straight to storage with a signed link, a generated name, files downloaded and never displayed from the application's own address, no virus scan yet.
- "The browser does not talk to Supabase. … The one exception is a file upload, which goes straight to storage with a one-time signed address the server issues." (GUIDE:144-147)
- The flow planned **[PROV-2]**: «`cmd_campaign_prepare_upload` → the server creates a signed upload URL with the user's own session → the browser sends the file straight to storage → the server reads the first bytes, recognises the real type, and calls `cmd_file_attest` → `cmd_campaign_add_asset`.» (PROG:71)
- Test: «رفع ملف بنوع غير مسموح، بامتداد مزيَّف، وبحجم زائد.» (TEST:128)
- The local storage service takes at most 50 MiB (`platform/supabase/config.jsonc:28`) while the setting allows a video of 1024 MB (M14:14-15); they are to be aligned (PROG:76).

**Downloads and files**

- A short-lived signed link, issued only after the access rules have let the person see the file (SEC:85; API:182; PROG:74).
- Never shown from the application's address (SEC:89): no inline player and no thumbnail of uploaded content. `ClipThumb` «لا تُعرض صورة المقطع الفعلية في الإصدار الأول» (DS:130), and the content policy allows images and media from this server only (`platform/proxy.ts:25-29`).
- Test: «رابط ملف موقّع منتهٍ لا يعمل، وملف عميل لا يُنزَّل بجلسة عميل آخر.» (TEST:97)
- «يُسجَّل دائماً: … كل وصول لملف خام.» (SEC:105) — nothing writes this yet (X19).
- The stored path is `<campaign id>/<random id>` (M14:161-176); the person's file name is not part of it (SEC:88).

**Rate limits**

- «رفع ملف — 20 في الساعة لكل مستخدم»; «القراءة العامة — 120 في الدقيقة لكل مستخدم»; «القيم إعدادات.» (API:200-203). The setting holds `file_upload` 20 per 60 minutes and `read` 120 per minute (M09:31).
- The action counts the attempt before calling the command (GUIDE:151-157); the bucket `file_upload` is still to be wired (PROG:75). The refusal is `RATE_LIMITED` (API:48), and a failure can carry `retryAfterSeconds` (`platform/lib/errors.ts:41`).
- Test: «حدود الطلبات تعمل.» (TEST:130)

**The secret key**

- «المتصفح لا يستلم إلا المفتاح العام.» (SEC:99) «المفتاح السري يُستخدم في ملف واحد (`lib/supabase/system.ts`) ولغرضين مسمَّيين فقط: عدّ المحاولات قبل الدخول، وحفظ طلب الزائر من الموقع العام» (SEC:100); the service role «لا يصل إلى المتصفح أبداً» (SEC:52).
- That file exports two functions today, `countAttempt` and `submitInquiry` (`platform/lib/supabase/system.ts:28`, `:50`).
- Module 4 adds named uses — `attestUpload`, `discardUpload`, later `runDueCampaigns` (PROG:72). Each is «a visible change» to be explained and listed in SECURITY-PLAN (GUIDE:148-150; PROG:83), which today says two purposes only (SEC:44, :100).

**Content-Security-Policy and headers**

- «سياسة أمان المحتوى تمنع خاصية `style` في العناصر.» Values computed from data go through `components/ui/scoped-rules.tsx` or SVG attributes (SEC:76; GUIDE:188-189).
- Today: `default-src 'self'`, `img-src 'self' data: blob:`, `connect-src 'self'`, `form-action 'self'`, `frame-ancestors 'none'` (`platform/proxy.ts:25`, `:29`, `:32`, `:35`, `:36`), with the comment "The browser talks to this server only; Supabase is called from the server." (`platform/proxy.ts:31`).
- The one change Module 4 needs: the storage origin in `connect-src`, for the direct upload (PROG:73; PROG:115) **[PROV-2]**. Nothing else is to be widened.
- Baseline headers on every path: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Strict-Transport-Security` (`platform/next.config.ts:9-12`). Test: «الترويسات الأمنية موجودة في كل رد.» (TEST:133)

**Also binding on every Module 4 screen**

- Input: a Zod schema per command (API:19); «لا `dangerouslySetInnerHTML` لمحتوى المستخدم» (SEC:74). Test: «حقن SQL و XSS على كل حقل نصي (حمولات معروفة).» (TEST:126)
- Cross-site requests: «`SameSite` مع فحص `Origin` في كل أمر.» (SEC:79). Test: «CSRF: أمر من أصل آخر يُرفض.» (TEST:127)
- Session: cookie `HttpOnly`, `Secure`, `SameSite=Lax`; it ends after 12 idle hours for agency roles and 30 days for others (SEC:33) — a long form can outlive an agency session.
- Permissions in three layers, each enough alone (SEC:50); "not found" and "not yours" are one answer (SEC:54; API:40).
- Every successful command writes to the audit log (API:207); the owner alone reads it (BR:13).
- The repository is public: «لا يُكتب هنا ولا في أي ملف آخر: أسرار، مفاتيح، بيانات عملاء، أرقام مالية داخلية، أو لقطات من مواقع المنافسين.» (CLAUDE:4)

---

## 6. What TEST-PLAN requires for this module

The rule: «**لا تُعلن ميزة مكتملة قبل اختبارها فعلياً، ولا وحدة قبل اجتياز بوابتها.** تقرير كل وحدة يذكر: ما اختُبر، بأي طريقة، ما نجح، ما فشل، وما لم يُختبر ولماذا.» (TEST:8). The levels are unit, database on a real PostgreSQL, integration «(لا محاكاة للقاعدة)», end to end in a real browser, accessibility, visual, performance (TEST:12-20).

### 6.1 Rule tests

- «كل قاعدة `BR-x` لها اختبار واحد على الأقل بالرقم نفسه.» (TEST:26). The module gate names BR-2 and BR-8 (ROADMAP:63). BR-8 has no list of its own in TEST §3; it falls under this sentence.
- BR-2, verbatim (TEST:30-35):
  - «كل انتقال مسموح ينجح من الدور الصحيح ويفشل من غيره.»
  - «كل انتقال غير مذكور في الجدول يُرفض من القاعدة مباشرة، حتى لو استُدعيت الدالة بلا واجهة.»
  - «التفعيل بلا تمويل كامل يُرفض.»
  - «التسوية وفيها مقطع قيد المراجعة أو اعتراض مفتوح تُرفض.»
  - «تغيير السعر بإصدار جديد لا يمس مقطعاً سُلّم قبله.»
  - «بلوغ نسبة الإغلاق يوقف التسليم ولا يوقف الاحتساب.»
- Database tests that exist (35 added for this module, PROG:59; 892 of 892 passing at the snapshot, PROG:96 — not re-run for this file):

| Rule | Test starts at |
|---|---|
| BR-2.1 | CTEST:150, :180 |
| BR-2.2 | CTEST:210 |
| BR-6.22 (three fee models) | CTEST:230 |
| terms only from a campaign manager, only in review, only sensible | CTEST:248 |
| BR-2.3 | CTEST:282 |
| BR-2.12 | CTEST:313 |
| BR-2.4 | CTEST:352 |
| BR-2.5, BR-2.6 | CTEST:378 |
| BR-2.11 | CTEST:394 |
| BR-2.7 | CTEST:420 |
| BR-2.13 | CTEST:459 |
| BR-2.9 | CTEST:482, :515 |
| BR-2.10 | CTEST:527 |
| BR-2.8 | CTEST:551 |
| BR-2.14 | CTEST:610, :635 |
| BR-8.1 | CTEST:669, :698 |
| BR-8.2 | CTEST:713 |
| BR-8.3 | CTEST:744 |
| BR-8.4 | CTEST:759 |
| BR-8.5 | CTEST:788 |
| leaving, returning, being removed | CTEST:799 |
| content and storage rules | CTEST:825, :866, :887, :948 |
| funding: BR-6.1, BR-6.2, BR-6.24, who reads it | CTEST:1001, :1033, :1073, :1082 |
| clients | CTEST:1093, :1120 |

- Their limit: «BR-2.12 and BR-2.13 are covered only as far as this module can: the tests insert clips and ledger movements directly, because submitting clips and accruing rewards are Modules 5 and 6.» (PROG:106)
- Still to write (PROG:82): «stack tests through the real API including a real upload; browser journeys ر١ (first part) and ر٥; accessibility and no-horizontal-scroll checks and screenshots for the new pages at 360, 768 and 1440.» Unit tests for the input rules and for the file-type helper (TEST:14; PROG:75).

### 6.2 Permission cases

- «**مصفوفة كاملة:** لكل دور × كل أمر × كل جدول، اختبار يثبت المسموح والممنوع. تُولَّد من جدول واحد في الشيفرة حتى لا يُنسى أمر جديد.» (TEST:85). That table is MATRIX; a new table or view needs a line in it and a new function a place in its callable lists (GUIDE:124-125; CLAUDE:60).
- Cases «لا بد منها» that touch Module 4, verbatim:
  - «عميل لا يقرأ حملة عميل آخر، ولا مقاطعها، ولا فواتيره، حتى بمعرّف صحيح.» (TEST:89)
  - «كليبر لا يرى رسوم الوكالة ولا مبلغ الميزانية الخام.» (TEST:91)
  - «عضو معلن بلا `view_billing` لا يرى الفواتير.» (TEST:92)
  - «سجل التدقيق للمالك فقط.» (TEST:95)
  - «**الاستدعاء المباشر للقاعدة** بمفتاح المتصفح العام يخضع للقيود نفسها.» (TEST:96)
  - «رابط ملف موقّع منتهٍ لا يعمل، وملف عميل لا يُنزَّل بجلسة عميل آخر.» (TEST:97)
- In the matrix today: `campaigns` — "Clippers are deliberately absent: the table holds the agency fee and the raw budget." (MATRIX:68-69); `clipper_campaigns` and `clipper_campaign_terms` (MATRIX:94-96); `funding_records` (MATRIX:134-138); `campaign_stats` (MATRIX:155); the Module 4 readers in the callable lists (MATRIX:208-217).
- **[DB] who may do what on the Module 4 screens** — the cases the screens and their tests must respect:

| Who | May | May not |
|---|---|---|
| Agency owner | everything below, and alone may cancel a running campaign (BR:48; M15:781-784) | — |
| Campaign manager | clients: open, edit, suspend, reactivate (M16:23-109); campaigns: create on behalf, edit the draft, add and remove content, switch visibility, send for review, return, set terms, publish instructions, approve, activate, pause, resume, dismiss a pause request, complete, cancel before running, remove a participant (M14:73-96; M15:86-96); clippers: decide applications, suspend, reinstate (M16:142, :180, :200); read the funding state (M16:267-285) | record or confirm funding (M16:299, :351); settle (M15:824-826); cancel a running campaign (M15:781-784) |
| Finance | record and confirm funding (M16:299, :342-385); settle (M15:824-826); read every campaign (M11:68-71) | any campaign command (M14:91-93) |
| Community | read and decide clipper applications (M16:113-117, :142) | suspend or reinstate (M16:180, :200); any campaign command (M14:91-93) |
| Reviewer | read campaigns (M11:68-71) | any Module 4 act |
| Client owner; member with `request_campaign` | create a draft, edit it while a draft, add content, remove content while a draft, send for review, ask for a pause while active, cancel before running (M14:88-90, :346; M15:592-598, :770-780) | terms, instructions, approval, activation, pause, resume, switching visibility |
| Client member without `request_campaign` | read the client's campaigns, their history and content (M11:68-71; M15:1014; M14:413) | any act (M14:91-93) |
| Client owner; member with `view_billing` | read the funding state (M16:267-285) | — |
| Approved clipper | list and read open campaigns, join by accepting the current version, accept a newer version, leave (M15:895, :901-975) | see the fee or a budget amount (BR:202) |
| Clipper who is applied, suspended or banned | read campaigns they already took part in (M15:896) | join (M15:917-919); read content (M14:141-150) |

- Each control is hidden from whoever may not use it, the server refuses anyway, and the database refuses a direct call (SEC:50; GUIDE:236-238).

### 6.3 Journeys

- R1 (first part) and R5 as full browser scenarios with several users (TEST:102; PROG:82), checking TEST:106 and TEST:110 (section 4).
- «تُضاف: التسجيل والدخول والاستعادة، الدعوات، التحقق بخطوتين، تبديل اللغة في منتصف الرحلة.» (TEST:112) — the language switch in mid-journey applies to the new journeys.
- «كل رحلة تُنفَّذ بلوحة المفاتيح فقط؛ مراجعة يدوية بقارئ شاشة للرحلتين ر١ و ر٢.» (TEST:121). So far, for «قارئ شاشة فعلي، وجوّال حقيقي» the Module 3 report says «لم يُجرَّبا. الفحص الآلي وقياس العرض لا يغنيان عنهما» (M3R:90).
- Journeys use `tests/e2e/fixtures.ts`, each test as a different visitor, and read their texts from the message files (GUIDE:239-243).

### 6.4 Interface checks (TEST:116-122)

- «**لقطات مرجعية** لكل صفحة: 360 / 768 / 1440 × عربي / إنجليزي. أي تغيّر غير مقصود يُفشل الاختبار.» The reference-screenshot runs «only run on request» today (PROG:99).
- «**لا تمرير أفقي** في أي صفحة عند أي عرض من 360 فأكثر (فحص آلي: `scrollWidth ≤ clientWidth`).»
- «**الاتجاه:** لا خاصية `left/right` فيزيائية في الشيفرة (فحص آلي).»
- «**النصوص:** لا نص ثابت خارج ملفات الترجمة (فحص آلي)، ولا مفتاح ترجمة ناقص في إحدى اللغتين.»
- «**الحالات:** كل صفحة تُختبر فارغة، محمِّلة، بخطأ، وببيانات طويلة (أسماء وأرقام كبيرة).»
- «**الوصول:** صفر مخالفات axe حرجة؛ كل رحلة تُنفَّذ بلوحة المفاتيح فقط؛ مراجعة يدوية بقارئ شاشة للرحلتين ر١ و ر٢.»
- «**الوسوم:** اختبار يثبت أن كل رقم مشاهدات يحمل مصدره، وكل مبلغ محاكى يحمل وسمه، وأن شريط البيئة ظاهر خارج الإنتاج.»
- "**Every new page is added to `tests/e2e/quality.spec.ts`** (accessibility rules, text direction, one `h1`, no sideways scrolling at 360/768/1440, no console or CSP errors) in both languages, and to `tests/e2e/screenshots.spec.ts`." (GUIDE:246-248)

### 6.5 Security checks (TEST:126-133)

- «حقن SQL و XSS على كل حقل نصي (حمولات معروفة).» (TEST:126) — every new text field: titles, objective, audience note, category, instructions, notes and reasons, client details, link address and title.
- «CSRF: أمر من أصل آخر يُرفض.» (TEST:127)
- «رفع ملف بنوع غير مسموح، بامتداد مزيَّف، وبحجم زائد.» (TEST:128)
- «حدود الطلبات تعمل.» (TEST:130)
- «الترويسات الأمنية موجودة في كل رد.» (TEST:133)
- TEST:129 («رابط مسلَّم لعنوان داخلي أو نطاق غير مدعوم يُرفض») is written for submitted clip links (Module 5). A content link **[PROV-1]** is only stored and shown; the database accepts any http(s) address (M14:298-324), and no document says the server ever fetches it.

### 6.6 Performance

Seed and targets are in TEST:137-146 and are «مقترحة، وتُراجع بعد القياس الفعلي». The full performance run belongs to Module 12 (ROADMAP:121). For Module 4 the binding parts are the two-second page target (PRD:90) and paging by cursor (API:23).

### 6.7 The module gate

TEST §10, quoted in 1.2, with D12's effect on its sixth item. The developer guide says the same in other words: "A module is finished when both pass in a clean run, the earlier modules' tests still pass, the screens were tried in a browser at phone and desktop widths, and its report in `docs/reports/` says what was built, what was tested and how, what was **not** tested, and what is known to be missing." (GUIDE:265-268) — "both" being `npm run verify` and `npm run verify:stack` (GUIDE:255-264). «**جرّب في المتصفح** على جوال وسطح مكتب قبل أن تقول إن الشاشة تعمل.» (MBP:77)

### 6.8 Existing tests that assume the Module 4 sections are not built

Three assert the opposite of what Module 4 delivers and must change with the screens; one keeps working and only needs additions.

- `platform/tests/e2e/site.spec.ts:227-240` — "a section that is not built yet says so, and an unknown one is not found". Lines `:230-235` open the client's `campaigns` section and expect the chip «لم يُبنَ بعد» (PANEL:200) and the section's `what` text (PANEL:99). This has to move to a section that is still planned. Line `:238` (a client owner gets "not found" on `/admin/campaigns`) stays true once the page exists, because a client is not agency staff (`platform/lib/auth/guards.ts:37-44`).
- `platform/tests/e2e/screenshots.spec.ts:81` — the shot of `/brand/campaigns` is named `'brand-section-not-built'`; it needs another planned section (the admin one already uses `/admin/review`, `:98`).
- `platform/tests/unit/panel-nav.test.ts:31` — `expect(plannedSection('admin', 'campaigns')).toBeTruthy()`. PROG:81 already says «update its unit test». The same file requires a `what` text for every section that is not built (`:23`).
- `platform/tests/e2e/quality.spec.ts:91` and `:128` — `/brand/campaigns` and `/admin/campaigns` are already in the lists of checked pages (today as "coming" pages). The checks will then run against the real pages; the other new pages still have to be added (GUIDE:246-248). No clipper list in that file contains `/clipper/campaigns` (`:102` checks `/clipper`, `/clipper/application`, `/clipper/earnings`, `/account`).

### 6.9 What stays untested, by the documents' own account

- Not tested automatically at all: «المدفوعات الحقيقية (محاكاة فقط حتى يُختار مزود)»; «الامتثال القانوني (مراجعة محاميك)» (TEST:166, :168).
- At the snapshot (PROG:102-108): no screen uses the new commands; no real upload was made — the storage rules were tested against a stand-in; the scheduled job was not seen running; notifications exist as rows only; uploads are not scanned for malware.

---

## 7. Provisional decisions and open questions in PROGRESS.md

### 7.1 Provisional decisions (PROG:110-121)

«Taken to keep the work moving; each is easy to change now and none is recorded as a decision in `CLAUDE.md`.» (PROG:112)

| Tag | Decision, restated | Ref | Does a screen depend on it? |
|---|---|---|---|
| PROV-1 | Content may be an external link, not only an uploaded file. It extends the approved schema (`campaign_assets.url`). Reason given: long raw videos exceed practical upload limits and the storage plan is not chosen | PROG:114 | **Yes.** The content section on `/brand/campaigns/new`, `/brand/campaigns/:id` and `/admin/campaigns/:id` offers "add a link" beside "upload"; the clipper page shows links as links. A raw link is enough to send for review (M15:214-216) although BR:39 says «ملف خام» — X13 |
| PROV-2 | Upload flow: the browser uploads straight to private storage with a one-time signed link, the server inspects the file before it is registered. One CSP change (`connect-src`) | PROG:115 | **Yes.** The upload control on the same three pages: progress, failure, and the refusals for type, size and count. The existing `FileField` is a plain file input (`platform/components/ui/field.tsx:186-209`); an uploader does not exist |
| PROV-3 | Simulated funding (record and confirm) is built now instead of Module 9, because activation depends on it. Invoices, refunds and withdrawals stay in Module 9 | PROG:116 | **Yes.** A funding block where finance records and confirms, and where the campaign manager and the client's billing people read the state. No page is named for it — X6, X7 |
| PROV-4 | VAT while the base is undecided: not computed in simulation and labelled as such; refused in live mode. Both bases are implemented; the base itself stays the accountant's decision | PROG:117 | **Yes.** The funding block shows the VAT line as undecided — not as zero, and not as an amount (M16:239-263) |
| PROV-5 | Deciding clipper applications and suspending or reinstating a clipper are built now (minimal) instead of Module 8, because BR-8.1 and BR-8.4 are in this module's gate. Campaign managers may read applications | PROG:118 | **Yes.** The minimal `/admin/clippers`, and the menu opening it to campaign managers (PROG:81) — X8 |
| PROV-6 | A campaign is funded and settled exactly once, keyed by the campaign itself rather than by a caller-supplied key. Recording a payment keeps a caller-supplied key | PROG:119 | **Partly.** The record-payment form must create one key per attempt and keep it across a retry, so a double send is not a second payment (M16:300-309: the key is 8 to 120 characters; the same key with the same campaign and amount returns the first record, with a different one it is refused as `IDEMPOTENCY_KEY_REUSED`). Confirming and settling need none. It differs from API:88, :135, :140 — X35 |
| PROV-7 | Cancelling a running campaign (agency owner only): fees stay with the agency, what clippers earned stays theirs, the remainder is returned to the client by a later settlement; the status stays `cancelled` | PROG:120 | **Yes.** The owner's cancel confirmation on `/admin/campaigns/:id` has to state these effects (DS:117). A cancelled campaign that was funded still waits for settlement (M15:831-834) |
| PROV-8 | Campaign dates are stored with a time zone; the screens are planned to treat a chosen day as a day in Riyadh time. Not built yet | PROG:121 | **Yes.** The start and end fields of the terms form and every date shown (API:21). Today there is only a date formatter (`platform/lib/format.ts:4-9`) — X34 |

### 7.2 Questions still open from earlier reports (PROG:123-132)

| Question, restated | Ref | Does a screen depend on it? |
|---|---|---|
| A staging Supabase project and a mail provider, or continue locally for now | PROG:125 | No screen. Without mail, an invitation link is copied by hand (SEC:164) — felt when the agency opens a client and invites its people |
| Making the repository private | PROG:126 | No screen. It limits what test data and screenshots may contain (CLAUDE:4) |
| May one person be both a member of a client and a clipper (currently allowed) | PROG:127; M3R:131 | No Module 4 screen depends on it. It decides which dashboard such a person lands in |
| Minimum clipper age (setting defaults to 18) and the legal review of the terms and privacy texts | PROG:128; OQ:48 | No Module 4 screen; the application form is already built |
| Approval of the site copy, contact details and commercial registration number | PROG:129 | No |
| Logo colour and which digits to display | PROG:130 | Digits: every screen — default Latin (ROADMAP:135). Logo: the shell only |
| Whether the «Cloudflare Pages» check that deploys a public preview of the repository is intended | PROG:131 | No screen. It bears on «لا نشر للنظام … دون موافقة» (CLAUDE:36) |
| Prices, commissions, payment provider, launch platforms, referral programme | PROG:132; CLAUDE:29 | Prices and commissions: the terms form takes them per campaign with no default. Payment provider: funding stays simulated. Launch platforms: all five are offered (ROADMAP:138). Referral: nothing |

---

## 8. Conflicts, gaps and ambiguities

Kinds: **conflict** — two sources say different things; **lag** — a document trails the database layer; **gap** — no document says; **wording** — the same thing named differently. Nothing here is resolved by this file. Per MBP:27 a conflict goes to the owner; under D12 what is chosen meanwhile is recorded in PROGRESS.md as provisional (CLAUDE:26).

### 8.1 The list

| # | Kind | What disagrees or is missing | References |
|---|---|---|---|
| X1 | conflict | PROGRESS.md is a snapshot from before D12: it calls the module «paused», says «A module does not start before the previous one is approved», and ends with «**stop for the owner's approval of Module 4**». D12 says the modules continue without waiting | PROG:3-4, :23-24, :84, :142 against CLAUDE:26, :79 |
| X2 | conflict | The module gate's sixth item «اعتمدتها أنت», the roadmap's «واعتمادك» and the build prompt's «ثم توقّف.» against D12, which removes the wait but keeps the test gate and the report. Module 4 can pass its gate without being "approved" | TEST:161; ROADMAP:9; MBP:72, :78 against CLAUDE:26 |
| X3 | lag | PROGRESS.md's next step names `messages/ar.json` and `en.json`; texts now live in one file per section in each language | PROG:138 against GUIDE:207-210; CLAUDE:62 |
| X4 | lag | The guide lists `detail` on `ActionFailure`; the type has no such field. Three codes carry a list the screen must show (`CAMPAIGN_INCOMPLETE`, `TERMS_INCOMPLETE`, `SETTLE_BLOCKED`) | GUIDE:155 against `platform/lib/errors.ts:36-44`; PROG:68 |
| X5 | conflict | Settlement. Module 4's scope is «دورة الحياة كاملة (BR-2)», which includes BR-2.8; Module 9 lists «التسوية» and owns «الرحلة ر١ كاملة حتى التسوية». The command exists and is tested. PROGRESS.md's screen list does not say whether a settle control is drawn now. «يصدر التقرير الختامي» is Module 9 | ROADMAP:59 against ROADMAP:98, :101; BR:46; M15:810-872; CTEST:551; PROG:78-80; ROADMAP:99 |
| X6 | conflict | Funding. The roadmap puts «التمويل (محاكاة)» in Module 9; BR-2.4 makes it a condition of activation in Module 4; PROGRESS.md builds it now. The sitemap has no funding page; the product document lists «التمويل والسحب والتسوية» under the admin dashboard. `funding.confirm` takes a `funding_id`; the command takes the campaign. «الفاتورة تُصدر عند التمويل» while invoices are Module 9 | ROADMAP:98 against BR:42 and PROG:116; MAP:62-82; PRD:45; API:140 against M16:342; BR:183 against ROADMAP:99 |
| X7 | conflict | Finance and the campaign page. Funding and settlement are `finance` acts and the approval notice sends finance to `/admin/campaigns/<id>`, but the menu gives `campaigns` to `campaign_manager` only. Finance may read campaigns and may run no campaign command | BR:149-150, BR:46; M15:494-496 against NAV:26; M11:68-71; M14:91-93 |
| X8 | conflict | The clippers section. The menu says module 8, role `community`; the roadmap puts «طلبات الكليبرز، إدارة الكليبرز» in Module 8; the Module 3 report says approval is built in the admin module. Module 4's gate needs BR-8.1 and BR-8.4, and PROGRESS.md builds a minimal page now and opens it to campaign managers. Within it `community` decides applications but may not suspend. The state `banned` and its texts exist, no command sets it. ADM-2 names «قبول، تعليق، إيقاف»; the commands are approve/reject, suspend, reinstate. `/admin/clippers/:id` is not in PROGRESS.md's list | NAV:27; ROADMAP:91; M3R:22, :95 against ROADMAP:63; PROG:118, :79, :81; API:95 against API:99; M16:142 against M16:180, :200; M01:21; PANEL:140, :146; REQ:66; MAP:69 |
| X9 | conflict | Who approves and activates. BR-2.3 says «`campaign_manager` أو المالك», the API table says `campaign_manager`. Activation names `campaign_manager` only in both, while pause and resume name the owner too. In the database the owner holds every role | BR:41 against API:82; BR:42, API:83 against BR:43-44; M10:120-124 |
| X10 | conflict | `team.invite` is for «`brand_owner`، `agency_owner`» in the API table; in the database the campaign manager manages a client's team — needed for «فريقه» on the client page and for clients the agency opens | API:63 against M12:227, :253-255; MAP:64; M16:21-22 |
| X11 | lag | The API document has no client-management command (only the query `admin.clients`) and none of: adding a link, switching content visibility, dismissing a pause request, removing a participant, nor the five readers. Whether the admin campaign page lists participants and offers removal is stated nowhere | API:173 against M16:23, :48, :81; M14:298, :360; M15:609, :978, :1002, :1019; M14:397; M16:215, :267; PROG:83 |
| X12 | conflict | The fields of a request. ADV-3 says «الأهداف، الجمهور، المنصات، الميزانية، متطلبات المقاطع»; the API says «العنوان، الهدف، المنصات، الميزانية المطلوبة»; the command takes title (two languages), objective, audience note, category, platforms, requested budget. «متطلبات المقاطع» has no field for the client — requirements exist only in the agency's instruction versions (hashtags, disclosure). `category` is free text with no list | REQ:27 against API:75 against M15:127-136; M15:412-420 |
| X13 | conflict | BR-2.1 asks for «ملف خام واحد على الأقل» and `addAsset` takes a `file_id`; under PROV-1 a raw link satisfies the check | BR:39; API:77 against PROG:114; M15:214-216 |
| X14 | lag | DATABASE-SCHEMA lacks `requested_budget`, `completion_reason`, the pause-request columns, `campaign_assets.url` and `added_by`, the `terms` snapshot and `funding_records.idempotency_key`; and it says `rewards_budget` and `fee_amount` are `not null` where the migration allows them empty until terms are set. The schema document itself says the migrations win | DBS:71 against M03:48-50, :63, :109; M14:24-29, :43-46; M16:232; DBS:8; PROG:83 |
| X15 | conflict | The sitemap's «إنشاء حملة (لنفسها أو نيابةً عن عميل)» against the database, where a campaign's organisation must be a client. A campaign "for the agency itself" cannot be created | MAP:66 against M15:146-150 |
| X16 | wording | Names differ: `/brand/settings` «الحساب والفريق والصلاحيات» vs menu `team` «الحساب والفريق»; `/admin/clients` «المعلنون والعلامات» vs «العملاء»; `/admin` «غرفة العمليات» vs the roadmap's «لوحة المتابعة»; `/admin/rewards` «المكافآت والدفعات» vs «المكافآت»; `/admin/team` «الموظفون والصلاحيات» vs «الفريق». The sitemap nests clips, report and spend under the campaign; the menu has top-level `clips` and `reports`. `/admin/notifications`, `/clipper/profile`, `/clipper/leaderboard`, `/clipper/referrals` have no menu entry; `requests`, `support` and `application` are not in the sitemap. The design system fixes the noun «معلن» with «لا مرادفات في مواضع مختلفة», while the rules and the menus also say «العميل» / «العملاء» | MAP:36 vs NAV:51, PANEL:122; MAP:63 vs PANEL:18; MAP:62, PANEL:12 vs ROADMAP:91; MAP:74 vs PANEL:46; MAP:80 vs PANEL:70; MAP:28-32 vs NAV:46-47; MAP:79, :56, :51, :52; NAV:24, :37, :56; DS:165 vs BR:50, PANEL:18 |
| X17 | conflict | CMP-1 lists «مكتملة / مستنفدة الميزانية» among the states; in BR-2.7 running out of budget is a reason for completion, not a state | REQ:86 against BR:45; M03:63 |
| X18 | conflict | Two promises of the Module 3 report that nothing else carries. For «تحويل الطلب الوارد إلى عميل وحملة» it says «وحدة الحملات. المتابعة الآن يدوية»: this is not in PROGRESS.md's plan, and the schema says «لا يتحول الطلب إلى عميل أو حملة آلياً؛ المتابعة يدوية (D1)». For «صفحات تفاصيل الحملات العامة ومركز التعلّم» it says «الأولى مع وحدة الحملات»: the sitemap has no public campaign page — only «نتائج الحملات (تظهر عند توفر نتائج حقيقية)» — and a visitor reads nothing from the database | M3R:96 against PROG:66-84, DBS:234; M3R:97 against MAP:8-18 (MAP:12), GUIDE:35-37 |
| X19 | gap | «يُسجَّل دائماً: … كل وصول لملف خام.» No command or audit write exists for a download, and the upload/download plan does not mention one | SEC:105 against M14 (no such write), PROG:70-76 |
| X20 | gap | The instructions are to be kept as «نصاً منسّقاً بصيغة محدودة ويُنقّى عند العرض». The format is defined nowhere; the database stores plain text | SEC:74 against M15:412 |
| X21 | gap | `audience_rule` is shown to clippers by the view but no command sets it (decision due before Module 6). `review_reserve_pct` can be set, yet BUSINESS-RULES explains reserving only as BR-5.4 and never by that name | M15:877-897; M03:57; ROADMAP:139; M15:283-285; BR:118 |
| X22 | gap | Status tones and labels. The design system assigns tones to «نشطة», «قيد المراجعة», «ملغاة», «مسودة», «مسوّاة» and to none of «معتمدة», «متوقفة مؤقتاً», «مكتملة». The shared labels have no «مكتملة», no «ملغاة», no feminine «معتمدة», and nothing for participant states, a client's status, content kinds, pricing models, fee models, completion reasons or funding states | DS:39-43; `platform/lib/i18n/messages/ar/status.json:2-14`; BR:29-34 |
| X23 | conflict | The budget bar prints amounts («مع مفتاح نصي بالأرقام تحته»), but a clipper may see only «نسبة المتبقي من الميزانية» and never the amount. As built, the bar cannot be used on clipper pages **[INFERRED]**. For the client and the agency its three parts stay at zero, zero and the whole budget until Modules 5–6 | DS:128; `platform/components/ui/budget-bar.tsx` against BR:202; M15:877-897 |
| X24 | gap | BR-8.3 lists five things a clipper sees before joining. The view also carries the clipper cap, the earning window, the audience rule, the dates, the client's name, the objective, the audience note, the category and the platforms. Only the fee and the budget amount are forbidden in words. Whether the five are a minimum or the whole list is not said | BR:202 against M15:877-897 |
| X25 | wording | Suspension «يمنع التسليم والسحب» in the rule; the panel text says no joining of new campaigns; the database blocks joining too and hides content | BR:203 against PANEL:145; M15:917-919; M14:141-150 |
| X26 | conflict | BR-2.9 names «صاحب الطلب»; in the database any member of the client with `request_campaign`, or its owner, may cancel. `campaign.requestPause` is for «معلن»; the database limits it to the owner and members with `request_campaign` | BR:47 against M15:770-780, M14:88-90; API:85 against M15:592-594 |
| X27 | conflict and gap | R5 is in Module 8's gate while its whole content is in Module 4's scope and PROGRESS.md plans to automate it now. And «يرى كل ذلك … مع اسم من نفّذه» is met only in part: edits of the draft, the commercial terms and the publisher of each version have no name the client can read | ROADMAP:94 against ROADMAP:58, PROG:82; PRD:80 against M15:197, :365, :454; M03:111; M11:16-18 |
| X28 | gap | "The first part of R1" is defined nowhere. Joining is in Module 4's scope but belongs to R2, whose gate is Module 7 | ROADMAP:63; PROG:82; ROADMAP:61 against PRD:71, ROADMAP:87 |
| X29 | gap | Two limits on content that no single document puts together: 20 uploads an hour per user, and 50 items per campaign. The screen needs a message for each | API:200; M14:220-221 |
| X30 | gap | The clipper's view at the edges, described by no document: a campaign cancelled while running disappears for its participants; a clipper who left or was removed still sees it; a suspended clipper still sees campaigns they took part in, without their content, and cannot join; a paused campaign is not offered to newcomers; every version of the instructions is readable, not only the current one | M15:893-897; M14:141-150; M15:917-919; M11:118-123 |
| X31 | gap | Filters «منصة، فئة، مكافأة»: there is no category list (X12), and "by reward" is not defined — which figure, which ranges | MAP:43; REQ:45 against M15:877-897 |
| X32 | gap | Content before joining. The sitemap lists «المحتوى الخام» on the clipper's campaign page and CLP-5 says «المحتوى الخام المصرّح به»; the access table and the database show it only after joining. Nothing says what the page shows about content to someone who has not joined | MAP:44; REQ:47 against DBS:258; M14:187-191 |
| X33 | gap | No inline preview of uploaded content is possible: files are downloaded, never displayed, the thumbnail component shows no real picture, and the content policy admits no outside media. No document says how a file is represented on screen beyond that | SEC:89; DS:130; `platform/proxy.ts:25-29` |
| X34 | gap | Dates and time. Stored in UTC, shown in Riyadh time; PROV-8 is not built; the commands want ISO 8601 with a zone; the only formatter gives a date — no time of day, no relative time, though the design system asks for «الأوقات النسبية للقريب». Activation is refused before the start and never happens by itself, so a funded campaign waits for a person on its start day; nothing says who is reminded | API:21; PROG:121; M15:325-328, :536-538; `platform/lib/format.ts:4-9`; DS:169 |
| X35 | wording and lag | Error codes and keys. `OPEN_BLOCKERS` in the API, `SETTLE_BLOCKED` in the database; `INVALID_TRANSITION` in the API while commands answer `INVALID_STATE` and only the table guard raises `INVALID_TRANSITION`; `SUBMISSIONS_CLOSED` against `CAMPAIGN_CLOSED` on joining. The API asks for an `idempotency_key` on every command that changes money or state; state commands, funding confirmation and settlement take none. None of the 24 new codes is in the application's list or has a sentence, so today each would surface as `INTERNAL` | API:46 against M15:852; API:41 against M15:210, :31; API:43 against M15:931-933; API:22, :88, :135 against M15:810, M16:342, PROG:119; PROG:68 against `platform/lib/errors.ts:5-27`, `:31-34` |
| X36 | gap | Design coverage. No approved picture of any Module 4 page; the design-system document says of itself «تفاصيلها بانتظار الاعتماد»; the design-review skills are listed for Modules 3, 7 and 8 and were not used in Module 3 | VIS:11-18, :81; DS:3; ROADMAP:160; M3R:100 |
| X37 | lag | Nine of the ten specifications still open with «**الحالة: مقترح بانتظار الاعتماد.**» although D11 approved them; the tenth, the design system, says its direction is approved and «تفاصيلها بانتظار الاعتماد» | line 3 of API, BR, DBS, ROADMAP, MBP, PRD, SEC, ARCH, TEST; DS:3 against CLAUDE:25 |
| X38 | gap | Whether one person may be both a client member and a clipper was asked «قبل أن أبدأ الوحدة ٤» and is still open; currently allowed | M3R:131; PROG:127 |
| X39 | gap | What a client member without permissions sees. Every member reads the campaign row — including `rewards_budget` and `fee_amount` — its history and its content; acting needs `request_campaign`; funding needs `view_billing`. No document says whether the fee and budget amounts are shown to a member without `view_billing`; the test case speaks of invoices only | M11:68-71; M15:1014; M14:413; M14:88-93; M16:267-285; TEST:92 |
| X40 | gap | Notifications before Module 10. The rules rely on a notice («إشعار لمدير الحملات», «إشعار للعميل بالمطلوب», «يظهر لمدير الحملات»); rows are written, but the notification pages are Module 10 and the admin menu has no notifications entry at all. Until then the only way these reach a person is the campaign lists and pages **[INFERRED]**. The 70 % and 90 % budget notices are not produced | BR:39, :40, :50, :208; PROG:49; NAV:50, :64, :22-41; ROADMAP:105 |
| X41 | wording | «موظف الوكالة يدخل لوحة العميل بهويته هو» against the sitemap and the code: on-behalf work is done from `/admin/campaigns/new` and `/admin/campaigns/:id`, and `/brand` pages require membership of a client. Whether agency staff are ever meant to open a client's `/brand` pages is not settled by the wording | SEC:56 against MAP:66-67; `platform/lib/auth/guards.ts:46-51` |
| X42 | gap | The client's own details. The command lets the client's owner edit them and the sitemap has «الحساب والفريق والصلاحيات», but no client-side page for it is in PROGRESS.md's list | M16:64; MAP:36 against PROG:78 |
| X43 | gap | A suspended client. The database closes the dashboard to all its members and the guard answers "not found"; no document says what such a member is told | M16:80; M12:124-129 (the session lists active clients only); M10:127-133; `platform/lib/auth/guards.ts:46-51` |
| X44 | conflict | «النسخة الإنجليزية الكاملة» is listed after the first release, while both languages are required on every page, tested, and enforced key by key | PRD:50 against PRD:86; TEST:116, :119; GUIDE:217-219; PROG:77 |
| X45 | lag | The API document places commands in `lib/services/commands` and the file points under `/api/v1/files/…`; the code uses `lib/<area>/actions.ts`, `validation`, `data.ts`, and PROGRESS.md suggests `app/api/files/[id]/route.ts` | API:13, :181-182 against GUIDE:151-163; PROG:69, :74 |
| X46 | wording | «المتصفح لا يحمل أي مفتاح ولا يكلّم Supabase؛ كل الاستدعاءات من الخادم.» against «المتصفح لا يستلم إلا المفتاح العام.» in the same document, and against the upload exception. After Module 4 the first sentence is no longer true as written | SEC:42 against SEC:99; GUIDE:146-147; PROG:115, :83 |
| X47 | gap | A rejected applicant on the clipper home. The home treats anything but a pending application as "not sent" and shows the complete-your-application texts, while the application page shows the rejection and the team's note. Rejecting becomes possible from the interface for the first time in Module 4 | `platform/app/[locale]/(panel)/clipper/page.tsx:19`, `:27`, `:31`, `:36` against `platform/app/[locale]/(panel)/clipper/application/page.tsx:39-61` |
| X48 | gap | A person in two clients. The guard takes the first client only, while the session lists every active client; there is no way to switch, and no document describes the case | `platform/lib/auth/guards.ts:48` against M12:124-129 |
| X49 | gap | The blue stage and the lists. No document names the key number or state of any Module 4 page, the columns of any list, the steps of the request form, or which states are «حالية» and which «سابقة» | DS:8; GUIDE:177-179; MAP:25-26 (section 3.4) |

### 8.2 Pieces the application layer needs that do not exist yet

All verified by reading the files named; none was run.

- **Error codes and sentences** for the 24 codes of PROG:68, in `platform/lib/errors.ts` (today 21 codes, `:5-27`) and in `errors.json` of both languages (today 21 sentences); a `detail` on `ActionFailure` (X4).
- **`lib/validation/campaigns.ts`, `lib/campaigns/actions.ts`, `lib/campaigns/data.ts`** (PROG:69) — `platform/lib/` has `auth`, `i18n`, `panel`, `site`, `supabase`, `validation` and no `campaigns`.
- **Upload and download**: the named functions `attestUpload` and `discardUpload` in `platform/lib/supabase/system.ts` (today `countAttempt` and `submitInquiry` only); the route that issues an upload address and the one that issues a download link (`platform/app/api/` holds only `session/expired/route.ts`); the `connect-src` change in `platform/proxy.ts:32`; counting the `file_upload` limit; a file-type helper with unit tests; an uploader component with progress; the storage limit of `platform/supabase/config.jsonc:28` (PROG:70-76).
- **`runDueCampaigns`** for the scheduled completion (PROG:72): the database schedules it itself only «where `pg_cron` exists» (PROG:46), and «The scheduled job has not been observed running» (PROG:105).
- **Pages**: none of the eleven of PROG:78-80 exists. `platform/lib/panel/nav.ts` still marks `clients`, `campaigns` (three menus) as unbuilt and `clippers` as module 8 for `community` only (NAV:25-27, :45, :57).
- **Texts**: no `campaigns`, `clients` or `clippers` section file exists in `platform/lib/i18n/messages/ar/`; the labels of X22; the home texts of 3.1 and 3.2 that become untrue.
- **Formatting**: a date-and-time and a relative-time formatter (X34).
- **Tests**: the existing tests of 6.8 (three to change, one list to extend); stack tests through the real API with a real upload; the two browser journeys; the new pages in `quality.spec.ts` and `screenshots.spec.ts` (PROG:82).
- **Documents**: `docs/reports/MODULE-04-REPORT.md`; updates to DATABASE-SCHEMA, API-SPECIFICATION, SECURITY-PLAN (upload flow, the CSP change, the new uses of the secret key, no virus scan) and `platform/README.md` (PROG:83).

---

## 9. Checklist — Module 4 is done when …

Each line is something a document requires; the reference says where. Items marked **[PROV]** stand on a provisional decision.

**The flows work, and a test proves each**

1. A client owner, and a member with `request_campaign`, can create a draft, edit it while it is a draft, add raw content, and send it for review; a member without the permission cannot; sending names what is missing (BR:39; API:75-78; TEST:30).
2. Content can be uploaded as a file — and added as a link **[PROV-1]** — by the client and by the agency; the agency decides what clippers see (REQ:28; REQ:69; SEC:85-90).
3. The campaign manager can return a request with a written note, set the commercial terms with any of the three fee models, publish the first version of the instructions, and approve; after approval the terms are fixed and a price or limit changes only through a new version with a written reason (BR:40-41, :51; BR:181; TEST:34).
4. Finance can record and confirm simulated funding **[PROV-3]**; activation is refused without full funding or before the start date (BR:42; BR:149-150; TEST:32).
5. The campaign manager can activate, pause with a written reason, and resume; the client can ask for a pause, and that request «يظهر لمدير الحملات», who acts on it or declines (BR:42-44, :50).
6. A campaign can be completed by hand and is completed automatically at its end; it can be cancelled with a reason before it runs by the requester's side or the campaign manager, and while running by the owner only (BR:45, :47-48). Settlement: per the answer to X5 (BR:46; TEST:33).
7. Every transition appears in the campaign's history with who made it; an arrow not in BR-2 is refused even when called without the interface (BR:53; TEST:31).
8. The agency can open a client, edit it, suspend and reactivate it, see its campaigns and its team, and invite its people (ROADMAP:60; MAP:63-64; PANEL:19).
9. Agency staff can create a campaign and add its content on a client's behalf under their own identity, and the client sees what was done and who did it (PRD:80; SEC:56; TEST:110).
10. A clipper application can be accepted, or rejected with a note; a clipper can be suspended with a reason and reinstated **[PROV-5]** (BR:200, :203; API:95, :99).
11. An approved clipper can list the open campaigns, see the price, the minimum, the clip cap, the hold period and the share of the budget left — and never the agency fee or the budget amount — accept the current version of the instructions, join, and leave; nobody joins before approval or with an outdated version (BR:200-202; API:100-101; TEST:91).

**The screens**

12. The pages of 3.1–3.3 exist in Arabic and English, the menus mark them built, and no page still says they are coming (PROG:77-81; GUIDE:202-203; PRD:86).
13. Every page has one blue stage and one `h1`, and has been checked empty, loading, with an error and with long names and large numbers (DS:8; GUIDE:177-179; TEST:120; REQ:148).
14. No page scrolls sideways from 360 px up; tables become cards on a phone; nothing uses a physical left or right (PRD:88; DS:115; TEST:117-118).
15. Zero critical accessibility findings; every journey can be done by keyboard alone (PRD:89; TEST:121).
16. Every amount carries «محاكاة», the environment bar is on, sample data carries its label, VAT is shown as undecided **[PROV-4]**, and nothing unbuilt is drawn as if it worked (BR:170; DS:132-133; PRD:93; TEST:122; GUIDE:198-199; REQ:149).
17. Every act that cannot be undone goes through a confirmation that states its effect and names the act on its button; every act that needs a reason asks for it; an error never empties the form (DS:117; DS:160; BR:40, :43, :47-48).
18. Each control is hidden from whoever may not use it, the server refuses anyway, and a page someone may not open answers "not found" (SEC:50, :54; GUIDE:164-167).
19. No price, fee, cap or duration is written in the code or suggested by the interface (MBP:58; BR:239; CLAUDE:21).

**Security**

20. A file is accepted only if its content is of an allowed type and within the limit for its type; it goes straight to private storage under a generated name; it is downloaded through a short-lived signed link and never displayed from the application's address (SEC:85-89; TEST:128).
21. An expired link does not work and one client's file cannot be downloaded with another client's session (TEST:97); access to raw files is logged, or the absence is recorded as a known gap (SEC:105; X19).
22. The upload limit is counted (API:200; TEST:130); the content policy changed in `connect-src` only **[PROV-2]** (PROG:73); the security headers are on every response (TEST:133).
23. The secret key is used only through named functions in `lib/supabase/system.ts`, each explained there and listed in SECURITY-PLAN (SEC:100; GUIDE:148-150).
24. Injection and cross-site-request tests pass on every new field and command (TEST:126-127).

**Tests and the gate**

25. The BR-2 and BR-8 tests pass in the database and through the real API, including one real upload (ROADMAP:63; TEST:26, :30-35; PROG:82).
26. R1's first part and R5 run as browser journeys with several users, including a language switch in the middle (ROADMAP:63; TEST:102, :106, :110, :112; PROG:82).
27. Every new page is in `quality.spec.ts` and `screenshots.spec.ts` in both languages, and the four older assertions of 6.8 are updated (GUIDE:246-248; TEST:116).
28. `npm run verify` and `npm run verify:stack` pass in a clean run, the earlier modules' tests still pass, and types and lint are clean (TEST:156-158; GUIDE:255-268).
29. The screens were tried by hand in a browser at phone and desktop widths (TEST:159; MBP:77).
30. `docs/reports/MODULE-04-REPORT.md` says what was built, what was tested and how, what was not tested, and what is known to be missing; DATABASE-SCHEMA, API-SPECIFICATION, SECURITY-PLAN and `platform/README.md` are brought up to date (TEST:160; ROADMAP:10; PROG:83).
31. PROGRESS.md carries every provisional decision taken on the way, including whatever was chosen for the conflicts of section 8 (CLAUDE:26; CLAUDE:64).
32. Nothing was deployed, no real payment was enabled, no paid tool or credit was used, no real platform or provider was connected (CLAUDE:26; CLAUDE:34-45).
33. The owner's approval (TEST:161) is not waited for under D12, and the module is reported as passing its gate — not as approved (CLAUDE:26, :79).

