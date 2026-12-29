# DATABASE-SCHEMA — مخطط قاعدة البيانات

**الحالة: مقترح بانتظار الاعتماد.**
مرتبط بـ: [SYSTEM-ARCHITECTURE](SYSTEM-ARCHITECTURE.md) · [BUSINESS-RULES](BUSINESS-RULES.md) · [SECURITY-PLAN](SECURITY-PLAN.md)

PostgreSQL. الترحيلات ملفات SQL مرقّمة في `platform/supabase/migrations/`.

**الترحيلات هي المرجع النهائي.** هذه الوثيقة تشرح المخطط؛ عند أي اختلاف في تفصيل عمود، الترحيل هو الصحيح. التعديلات التي أُدخلت أثناء تنفيذ الوحدة ١ مذكورة في [تقريرها](../reports/MODULE-01-REPORT.md).

## 1. اصطلاحات

- المفاتيح `uuid` تُولَّد في القاعدة. كل جدول فيه `created_at timestamptz` و`updated_at` حيث يلزم.
- **المال عدد صحيح بالهللة** (`bigint`)، والعملة `SAR`. لا أرقام عشرية للمال في أي مكان.
- المشاهدات `bigint`.
- الحالات أنواع `enum`، وانتقالها يتم بدوال SQL فقط ([BUSINESS-RULES §2–3](BUSINESS-RULES.md)).
- لا حذف فعلي للسجلات المالية والتدقيقية. بقية الجداول تُؤرشف بـ `archived_at`.
- RLS مفعّل على **كل** جدول. الجدول بلا سياسة مغلق افتراضياً.
- كل جدول يحمل `is_demo boolean default false` حيث يمكن أن تُعرض بياناته، لتمييز التجريبي.

## 2. الهوية والأدوار

```sql
profiles            -- صف لكل مستخدم في auth.users
  id uuid pk → auth.users, full_name text, phone text, locale text check in ('ar','en') default 'ar',
  avatar_file_id uuid, status user_status ('active','suspended','deactivated')

organizations
  id, type org_type ('agency','brand'), name_ar text, name_en text,
  commercial_reg text, vat_number text, billing_email text, status ('active','suspended')
  -- صف واحد فقط من النوع agency (قيد فريد جزئي)

memberships         -- من ينتمي لأي جهة وبأي دور
  id, user_id → profiles, org_id → organizations, roles member_role[], permissions jsonb,   -- عدة أدوار للشخص (BR-1.1)
  unique (user_id, org_id)
  -- member_role: agency_owner, campaign_manager, reviewer, finance, community,
  --              brand_owner, brand_member

invitations
  id, org_id, email citext, role member_role, token_hash text, expires_at, accepted_at, invited_by

clipper_profiles
  user_id pk → profiles, display_name text, country text, city text, bio text,
  status clipper_status ('applied','approved','suspended','banned'),
  tier text, approved_by, approved_at, suspension_reason text

clipper_applications
  id, user_id, answers jsonb, sample_links text[], status ('pending','approved','rejected'),
  decided_by, decided_at, decision_note text

social_accounts
  id, clipper_id → clipper_profiles, platform platform_t, handle text, platform_user_id text,
  verification verification_t ('unverified','manual','oauth'), verified_by, verified_at,
  verification_code text, oauth_token_ref text,   -- مرجع لسر مشفّر، لا الرمز نفسه
  unique (platform, lower(handle))                 -- الحساب الواحد لكليبر واحد
  -- platform_t: tiktok, instagram, youtube, snapchat, x
```

`permissions` في عضوية المعلن مفاتيح منطقية: `request_campaign`, `review_clips`, `view_billing`, `manage_team`.

## 3. الحملات

```sql
campaigns
  id, org_id → organizations (brand), code text unique,  -- مثل CM-0001
  title_ar, title_en, objective text, audience_note text, category text,
  status campaign_status, status_reason text,
  platforms platform_t[] not null,
  pricing_model pricing_t ('cpm','fixed','hybrid'),
  rate_per_1000 bigint, fixed_reward bigint,              -- هللة
  min_views bigint default 0, min_views_mode text /* تُثبَّت عند الاعتماد */, clip_cap bigint, clipper_cap bigint,
  rewards_budget bigint not null, fee_amount bigint not null, fee_model jsonb,
  review_reserve_pct numeric(5,2) default 0, close_submissions_pct numeric(5,2),
  earning_window_days int, hold_days int,
  client_can_review boolean default false,
  audience_rule jsonb,                                    -- شرط الجمهور إن وُجد
  starts_at, ends_at, submissions_closed_at, completed_at, settled_at,
  managed_by → profiles, created_by, current_terms_version int,
  cover_file_id → files, cover_allowed_by text            -- الغلاف ومن سمح به: كلاهما أو لا شيء (BR-8.6)
  -- campaign_status: draft, in_review, approved, active, paused, completed, cancelled, settled
  check (rewards_budget > 0), check (rate_per_1000 is not null or fixed_reward is not null)

campaign_terms_versions     -- تعليمات الحملة بإصدارات لا تُعدَّل
  id, campaign_id, version int, body_ar text, body_en text, requirements jsonb,
  change_note text, published_by, published_at, unique (campaign_id, version)

campaign_assets             -- المحتوى الخام والمرفقات
  id, campaign_id, file_id → files أو url text (واحد منهما فقط), kind ('raw','brief','brand','other'), title,
  visible_to_clippers boolean, added_by → profiles

campaign_participants       -- انضمام الكليبر
  id, campaign_id, clipper_id, status ('joined','left','removed'),
  accepted_terms_version int not null, joined_at, unique (campaign_id, clipper_id)

campaign_state_events       -- تاريخ الحالات
  id, campaign_id, from_status, to_status, actor_id, reason text, at
```

## 4. المقاطع والمراجعة والمشاهدات

```sql
clips
  id, campaign_id, clipper_id, social_account_id, platform platform_t,
  url text, platform_video_id text not null, terms_version int not null,
  status clip_status, submitted_at, published_at, decided_at,
  approved_views bigint default 0, last_snapshot_at,
  unique (platform, platform_video_id)           -- يمنع تسليم الرابط نفسه مرتين
  -- clip_status: submitted, in_review, needs_changes, approved, rejected, suspended, reversed

rejection_reasons           -- رموز قابلة للإعداد
  code text pk, kind ('fixable','reject','fraud'), label_ar, label_en, active boolean

clip_reviews                -- كل قرار، لا يُعدَّل
  id, clip_id, reviewer_id, reviewer_side ('agency','brand'),
  decision ('approve','request_changes','reject','suspend','reinstate'),
  reason_code → rejection_reasons, note text not null when decision <> 'approve', at

view_snapshots              -- السجل التاريخي للمشاهدات، لا يُعدَّل
  id, clip_id, views bigint check (views >= 0),
  source snapshot_source ('api','manual'), captured_at, recorded_by,
  evidence_file_id → files,                       -- إلزامي عند manual
  status ('recorded','approved','rejected'), approved_by, approved_at, note text,
  counted boolean                                 -- هل وقعت القراءة داخل نافذة الاحتساب (BR-4.5)
  check (source = 'api' or evidence_file_id is not null)

fraud_flags
  id, clip_id, clipper_id, signal text, details jsonb, severity ('low','medium','high'),
  status ('open','cleared','confirmed'), raised_by, resolved_by, resolved_at, resolution_note

appeals
  id, clip_id, clipper_id, body text, evidence_file_id,
  review_id,                                      -- القرار المعترَض عليه (الوحدة ٧)
  owed bigint,                                    -- ما لم تغطه الحملة ويبقى على الوكالة
  owed_paid bigint, owed_txn_id, owed_paid_at,    -- ما دفعته الوكالة منه، مرة واحدة (0027)
  status ('open','upheld','overturned','withdrawn'),
  decided_by, decided_at, decision_note text,
  check (decided_by is distinct from <المراجِع الأصلي>)   -- يُفرض داخل الدالة
```

## 5. المال

```sql
ledger_accounts
  id, kind account_kind, org_id, campaign_id, clipper_id, currency default 'SAR',
  allow_negative boolean default false,
  unique (kind, coalesce(org_id), coalesce(campaign_id), coalesce(clipper_id))
  -- account_kind: client_funding, campaign_budget, campaign_reserved,
  --   clipper_pending, clipper_available, clipper_withdrawing,
  --   agency_fees, vat_payable, client_refundable, payout_clearing,
  --   external (allow_negative), adjustments (allow_negative)

ledger_transactions         -- لا تُعدَّل ولا تُحذف
  id, kind txn_kind, idempotency_key text unique not null,
  campaign_id, clip_id, withdrawal_id, reverses_txn_id → ledger_transactions,
  memo text, actor_id, is_simulated boolean not null, created_at
  -- txn_kind: campaign_funded, reward_reserved, reserve_released, reward_accrued,
  --   reward_released, reward_reversed, withdrawal_requested, withdrawal_paid,
  --   withdrawal_rejected, campaign_settled, refund_paid, manual_adjustment

ledger_entries              -- لا تُعدَّل ولا تُحذف
  id, txn_id → ledger_transactions, account_id → ledger_accounts,
  direction ('debit','credit'), amount bigint check (amount > 0)
  -- قيد مؤجَّل: مجموع المدين = مجموع الدائن لكل txn_id

ledger_balances             -- رصيد كل حساب، يُحدَّث في معاملة القيد نفسها
  account_id pk, balance bigint not null, updated_at
  -- check: balance >= 0 ما لم يكن allow_negative

reward_accruals             -- ما احتُسب لكل مقطع
  clip_id pk, reserved bigint default 0, accrued bigint default 0, released bigint default 0,
  reversed bigint default 0, uncovered bigint default 0, last_snapshot_id

reward_holds                -- كل احتساب ينتظر مدته ثم يُتاح أو يُعكس، ولا يُعاد كتابته
  id, clip_id, campaign_id, clipper_id, snapshot_id, accrual_txn_id, amount bigint check (amount > 0),
  status ('held','released','reversed'), release_at, released_at, release_txn_id, reversal_id, is_simulated

reward_reversals            -- عكس مكافأة مقطع، لا يُعدَّل
  id, clip_id, campaign_id, clipper_id, flag_id unique, idempotency_key unique, reason_code, note,
  from_pending, from_available, shortfall, txn_id, swept_txn_id, reversed_by, is_simulated, at

funding_records             -- تمويل الحملة من العميل
  id, campaign_id, amount bigint, method ('simulated','bank_transfer','provider'),
  provider_ref text, status ('pending','confirmed','failed'), confirmed_by, confirmed_at,
  voided_by, voided_at, void_reason               -- دفعة سُجّلت خطأ (0027)

payout_methods
  id, clipper_id, kind ('iban','simulated'), holder_name, iban_encrypted bytea, iban_last4, verified boolean,
  usable_from, decided_by, decided_at, decision_note, archived_at   -- وسيلة واحدة مستعملة لكل كليبر (0026)

withdrawals
  id, clipper_id, amount bigint check (amount > 0), payout_method_id,
  status ('requested','approved','paid','rejected','cancelled'),
  prepared_by, approved_by, paid_by, paid_at, provider_ref, rejection_note, is_simulated boolean,
  idempotency_key unique

refunds                     -- رد المتبقي للعميل أو ترحيله، بشخصين (0027)
  id, org_id, kind ('refund','carry_over'), amount, status ('requested','completed','cancelled'), reason, reference,
  prepared_by, completed_by, completed_at, cancelled_by, cancelled_at, cancel_note, txn_id, idempotency_key unique, is_simulated
  -- طلب مفتوح واحد لكل عميل

reconciliation_runs         -- نتيجة كل فحص مطابقة (0027)
  id, at, problems jsonb, ok, run_by

invoices
  id, org_id, campaign_id, number text unique, kind ('campaign','credit_note'),
  subtotal bigint, vat bigint, vat_base text, total bigint, status ('draft','issued','paid','void'),
  issued_at, pdf_file_id, vat_rate, is_simulated boolean      -- لا تُعدَّل بعد إصدارها
invoice_lines
  id, invoice_id, description_ar, description_en, amount bigint
```

**ثوابت يفرضها المخطط نفسه:**
1. قيد لا يتوازن لا يُحفظ.
2. رصيد حساب لا يهبط تحت الصفر.
3. مفتاح عدم التكرار فريد، فالعملية المعادة لا تُنفَّذ مرتين.
4. لا صلاحية `UPDATE` أو `DELETE` على جداول الدفتر لأي دور، ومشغّل (trigger) يرفضها احتياطاً.

## 6. التشغيل

```sql
files
  id, bucket text, path text, owner_user_id, org_id, campaign_id, mime, size_bytes,
  sha256 text, purpose text, scan_status ('pending','clean','blocked'), delete_after

notifications
  id, user_id, kind text, title_ar, title_en, body_ar, body_en, link text, read_at, created_at
notification_templates
  key text, channel ('in_app','email'), subject_ar, subject_en, body_ar, body_en, active
  -- pk (key, channel). صف غير موجود أو غير نشط = النص الجاهز (0028)
email_deliveries            -- مغلق: لا يقرؤه أحد مسجَّل (0028)
platform_reads              -- مغلق: موعد القراءة الآلية التالية لكل مقطع وآخر تعذّر (0029)
  notification_id pk, status ('queued','sending','sent','failed'), attempts, claimed_at, sent_at, last_error

support_tickets
  id, opened_by, org_id, campaign_id, clip_id, category, status ('open','pending','resolved','closed'),
  assigned_to, first_response_at, waiting_since
ticket_messages
  id, ticket_id, author_id, body text, file_id, internal boolean, at

learning_articles
  id, slug unique, title_ar, title_en, body_ar, body_en, audience ('clipper','brand'), published boolean, sort int

settings                    -- إعدادات النظام القابلة للضبط
  key text pk, value jsonb, updated_by, updated_at

audit_log                   -- لا يُعدَّل ولا يُحذف
  id bigserial, at timestamptz, actor_id, actor_role, action text,
  entity text, entity_id uuid, before jsonb, after jsonb, ip inet, user_agent text, request_id text

jobs
  id, kind text, payload jsonb, run_at, status ('queued','running','done','failed'),
  attempts int, last_error text, idempotency_key text unique

referrals                   -- يُنشأ فقط إن اعتُمد البرنامج
  id, referrer_clipper_id, referred_clipper_id unique, status, created_at

inquiries                   -- أُضيف في الوحدة ٣: طلبات الحملات ورسائل التواصل من الموقع العام
  id, kind ('campaign','contact'), full_name, email citext, phone, org_name,
  details jsonb,            -- مفاتيح معروفة فقط: goal, platforms, budget_range, content_url, subject, message
  locale ('ar','en'), status ('new','in_progress','closed'),
  handled_by, handled_at, note text, created_at, updated_at
```

**`inquiries`** (إضافة الوحدة ٣، لم تكن في المواصفات المعتمدة): الزائر بلا حساب، فطلبه لا يُنسب لمستخدم. يكتبه الخادم وحده عبر `cmd_submit_inquiry` (لدور الخدمة فقط)، ويقرؤه ويتابعه `agency_owner` و`campaign_manager` و`community` عبر `cmd_update_inquiry`. لا يتحول الطلب إلى عميل أو حملة آلياً؛ المتابعة يدوية (D1).

**إعدادات أُضيفت في الوحدة ٣:** `clipper_min_age` (18، قيمة مبدئية بانتظار قرارك) يظهر في إقرار طلب الانضمام ويُحفظ معه؛ و`rate_limits.inquiry` (5 في الساعة لكل عنوان).

## 7. جداول ملخّصة للقراءة السريعة

`campaign_stats (campaign_id, approved_views, clips_submitted, clips_approved, clippers_count, spent, reserved, remaining)` و`clipper_stats (clipper_id, available, pending, paid_total, approved_views, clips_approved)`.
تُحدَّث داخل دوال الأوامر نفسها. المصدر الوحيد للحقيقة يبقى الدفتر، وفحص دوري يقارن الملخص به.

لوحة المتصدرين عرض (`view`) فوق `clipper_stats`، لا جدول مستقل.

## 8. الفهارس الأساسية

`campaigns(org_id, status)` · `campaigns(status, ends_at)` · `clips(campaign_id, status)` · `clips(clipper_id, submitted_at desc)` · `view_snapshots(clip_id, captured_at desc)` · `ledger_entries(account_id, id)` · `ledger_transactions(campaign_id)` · `withdrawals(status, created_at)` · `notifications(user_id, read_at)` · `audit_log(entity, entity_id, at desc)` · `jobs(status, run_at)`.

## 9. سياسات الوصول (RLS) — القاعدة العامة

الدوال المساعدة في مخطط `authz` غير المكشوف للواجهة: `uid()` (المستدعي إن كان حسابه نشطاً، وجلسته غير خاملة، وأتمّ الخطوة الثانية إن كانت مفعّلة)، `is_agency()`، `has_agency_role(...)`، `is_owner()`، `brand_orgs()`، `brand_orgs_with(permission)`، `clipper_id()`، وغيرها. كل السياسات تمر بـ `uid()`.

المرجع الدقيق لمن يرى ماذا هو `platform/supabase/tests/access-matrix.ts`: سطر لكل جدول وعرض، يُختبر لـ 17 شخصية.

| الجدول | الوكالة | المعلن | الكليبر |
|---|---|---|---|
| `campaigns` | الكل | حملات جهته فقط | النشطة المفتوحة له + ما انضم إليه، **دون** `fee_amount` و`rewards_budget` الخام |
| `campaign_assets` | الكل | جهته | ما وُسم مرئياً، بعد الانضمام |
| `clips`, `clip_reviews`, `view_snapshots` | حسب الدور | مقاطع حملات جهته | مقاطعه فقط |
| `ledger_*` | مالية ومالك فقط | لا شيء (يقرأ ملخص حملته) | لا شيء (يقرأ ملخصه) |
| `withdrawals`, `payout_methods` | مالية ومالك | لا شيء | سجلاته فقط |
| `invoices` | مالية ومالك | جهته مع `view_billing` | لا شيء |
| `audit_log` | مالك فقط | لا شيء | لا شيء |
| `social_accounts` | حسب الدور | المعرّف الظاهر فقط لمقاطع حملاته | حساباته |

الأعمدة الحساسة تُحجب بعروض (`views`) مخصصة لكل جمهور بدل كشف الجدول كاملاً: الكليبر يقرأ `clipper_campaigns` و`clipper_campaign_terms` ولا يقرأ جدول `campaigns`. الزائر بلا حساب لا يقرأ أي جدول أو عرض؛ الحملات المفتوحة تصله من الدالة `open_campaigns()` وحدها، بأعمدة BR-8.3 دون ميزانية ولا اسم عميل. ثلاثة أعمدة لا تُمنح لأحد: `invitations.token_hash`، `social_accounts.oauth_token_ref`، `payout_methods.iban_encrypted`. جدول `profiles` لا يقرؤه إلا صاحبه وفريق الوكالة؛ أعضاء الفريق يظهرون عبر الدالة `team_members(org)`.

**جدولان أضافتهما الوحدة ٢** بلا أي صلاحية قراءة: `session_activity` (آخر نشاط لكل جلسة، لفرض مهلة الخمول) و`rate_limit_events` (عدّ المحاولات؛ الموضوع مجزَّأ).

**إعدادات أضافتها:** `rate_limits`، `invite_ttl_days`، `reauth_window_minutes`، `session_idle_minutes_agency`، `session_idle_minutes_other`، `clipper_signup`. الكتابة كلها عبر دوال الأوامر، فلا سياسة `INSERT/UPDATE` مباشرة للمستخدمين على الجداول الحرجة.

## 10. البيانات الأولية

رموز الرفض الافتراضية، قوالب الإشعارات، إعدادات النظام بقيمها المقترحة (كلها قابلة للتعديل)، وجهة الوكالة الوحيدة. بيانات العرض التجريبية في ملف بذر منفصل لا يُشغَّل في الإنتاج.
