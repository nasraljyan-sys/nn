# API-SPECIFICATION — واجهات الخادم

**الحالة: مقترح بانتظار الاعتماد.**
مرتبط بـ: [BUSINESS-RULES](BUSINESS-RULES.md) · [DATABASE-SCHEMA](DATABASE-SCHEMA.md) · [SECURITY-PLAN](SECURITY-PLAN.md)

## 1. الطبقتان

| الطبقة | من يستخدمها | الشكل |
|---|---|---|
| **أوامر واستعلامات داخلية** | واجهات النظام نفسها | دوال خادم (Server Actions) تستدعي طبقة الخدمات |
| **`/api/v1`** | الاستدعاءات الواردة (webhooks)، المهام المجدولة، وتكاملات مستقبلية | HTTP + JSON |

الطبقتان تستدعيان **الأوامر نفسها** في `lib/services/commands`. لا منطق عمل في طبقة النقل.

## 2. الاصطلاحات

- **الهوية:** جلسة Supabase في ملف تعريف ارتباط `HttpOnly`. لا رمز في `localStorage`.
- **الصلاحية:** تُفحص في الخادم لكل أمر، ثم تُفرض ثانيةً في القاعدة بـ RLS.
- **المدخلات:** مخطط Zod لكل أمر. ما لا يطابق يُرفض قبل أي عمل.
- **المال:** عدد صحيح بالهللة في كل طلب ورد. الحقل ينتهي بـ`_halalas`.
- **الوقت:** ISO 8601 بتوقيت UTC. العرض بتوقيت الرياض في الواجهة.
- **عدم التكرار:** كل أمر يغيّر مالاً أو حالة يقبل `idempotency_key`. إعادة الطلب بالمفتاح نفسه تعيد النتيجة الأولى ولا تنفّذ ثانية.
- **الترقيم:** بالمؤشر: `?cursor=…&limit=…` (الحد الأقصى 100).
- **اللغة:** رسائل الخطأ تُعاد برمز ثابت، والواجهة تترجمه.

### 2.1 شكل الرد

```json
{ "ok": true,  "data": { … } }
{ "ok": false, "error": { "code": "CLIP_DUPLICATE", "fields": { "url": "DUPLICATE" }, "request_id": "…" } }
```

### 2.2 رموز الخطأ

| HTTP | الرمز | المعنى |
|---|---|---|
| 400 | `VALIDATION_FAILED` | مدخلات لا تطابق المخطط |
| 401 | `UNAUTHENTICATED` | لا جلسة |
| 403 | `FORBIDDEN` | الدور لا يملك هذا الفعل |
| 404 | `NOT_FOUND` | غير موجود **أو لا تملك رؤيته** (لا تمييز بينهما) |
| 409 | `INVALID_STATE` | الحالة الحالية لا تسمح بهذا الأمر (`INVALID_TRANSITION` من حارس الجدول نفسه، إن وصل إليه انتقال غير مسموح) |
| 409 | `CLIP_DUPLICATE` | الرابط مسلَّم من قبل |
| 409 | `SUBMISSIONS_CLOSED` | التسليم مغلق |
| 409 | `INSUFFICIENT_BUDGET` / `INSUFFICIENT_BALANCE` | لا رصيد كافٍ |
| 409 | `DUAL_CONTROL_REQUIRED` | يلزم معتمِد آخر |
| 409 | `SETTLE_BLOCKED` | لا تسوية وفيها مراجعات أو اعتراضات مفتوحة |
| 422 | `EVIDENCE_REQUIRED` / `REASON_REQUIRED` | ينقص إثبات أو سبب |
| 429 | `RATE_LIMITED` | تجاوز حد الطلبات |
| 500 | `INTERNAL` | خطأ داخلي؛ لا تفاصيل للمستخدم، والمعرّف `request_id` للتتبع |

## 3. الأوامر

العمود «من» يستخدم رموز الأدوار في [BUSINESS-RULES §1](BUSINESS-RULES.md). «وكالة» تعني أي دور وكالة مناسب مذكور في القاعدة المرجعية.

### 3.1 الهوية والحساب

| الأمر | من | المدخلات | القاعدة |
|---|---|---|---|
| `auth.signUpBrand` | عام | الاسم، البريد، اسم الجهة | ينشئ جهة ومالكها |
| `auth.signUpClipper` | عام | الاسم، البريد | ينشئ ملف كليبر بحالة `applied` |
| `auth.signIn` / `signOut` / `requestPasswordReset` | عام | — | Supabase Auth |
| `auth.enrollMfa` / `verifyMfa` | مسجَّل | — | إلزامي لأدوار الوكالة |
| `team.invite` | `brand_owner`، `agency_owner` | البريد، الدور، الصلاحيات | — |
| `team.acceptInvite` | حامل الرمز | الرمز | الرمز لمرة واحدة وينتهي |
| `team.updateMember` / `removeMember` | المالك | — | لا يزيل المالك نفسه إن كان الوحيد |
| `profile.update` | صاحبه | الاسم، اللغة، الهاتف | — |
| `site.requestCampaign` / `site.contact` | عام (زائر) | الاسم، البريد، الجهة، الهدف أو الرسالة | أُضيفا في الوحدة ٣. يُحفظان في `inquiries` عبر الخادم فقط. حقل مصيدة للمرسلات الآلية، وحد للطلبات، ولا يُحفظ الطلب المكرر خلال 10 دقائق |
| `inquiry.update` | `agency_owner`، `campaign_manager`، `community` | الحالة، ملاحظة | يُسجَّل في سجل التدقيق |
| `clipper.submitApplication` | `clipper` بحالة `applied` | الاسم الظاهر، حساب إلى ثلاثة، رابط إلى ثلاثة، إقرار العمر، قبول الشروط | يعدّل الطلب القائم ما دام بانتظار القرار. لا يغيّر حالة الكليبر |

### 3.2 الحملات

| الأمر | من | المدخلات | القاعدة |
|---|---|---|---|
| `campaign.createDraft` | معلن بصلاحية `request_campaign`، أو وكالة نيابةً (`org_id`) | العنوان، الهدف، المنصات، الميزانية المطلوبة | — |
| `campaign.updateDraft` | صاحبها أو وكالة | — | في «مسودة» فقط |
| `campaign.addAsset` / `addLink` / `removeAsset` | صاحبها أو وكالة | مسار ملف رُفع وفحصه الخادم، أو رابط؛ النوع، العنوان | — |
| `campaign.submitForReview` | صاحبها أو وكالة | — | BR-2.1 |
| `campaign.returnToDraft` | `campaign_manager` | ملاحظة | BR-2.2 |
| `campaign.setCommercialTerms` | `campaign_manager` | التسعير، الحدود، الرسوم، التواريخ، `client_can_review` | في «قيد المراجعة» فقط |
| `campaign.publishTerms` | `campaign_manager` | نص التعليمات، المتطلبات، سبب التغيير | ينشئ إصداراً جديداً؛ BR-2.12 |
| `campaign.approve` | `campaign_manager` | — | BR-2.3 |
| `campaign.activate` | `campaign_manager` | — | BR-2.4 |
| `campaign.pause` / `resume` | `campaign_manager`، المالك | سبب | BR-2.5، BR-2.6 |
| `campaign.requestPause` | معلن | سبب | BR-2.11؛ ينشئ إشعاراً لا انتقالاً |
| `campaign.complete` | `campaign_manager` أو مهمة مجدولة | — | BR-2.7 |
| `campaign.cancel` | حسب الحالة | سبب | BR-2.9، BR-2.10 |
| `campaign.settle` | `finance` | `campaign_id` (الحملة نفسها مفتاح عدم التكرار) | BR-2.8 |

### 3.3 الكليبرز

| الأمر | من | المدخلات | القاعدة |
|---|---|---|---|
| `clipper.submitApplication` | كليبر `applied` | الإجابات، روابط نماذج | — |
| `clipper.decideApplication` | `community`، `campaign_manager` | قبول/رفض، ملاحظة | BR-8.1 |
| `clipper.addSocialAccount` | كليبر | المنصة، المعرّف | يعيد رمز توثيق؛ فريد على مستوى النظام |
| `clipper.verifySocialAccount` | `reviewer`، `community` | النتيجة | المسار اليدوي |
| `clipper.connectOAuth` | كليبر | المنصة | المسار الرسمي حين يُفعَّل |
| `clipper.suspend` / `reinstate` | `campaign_manager`، المالك | سبب | BR-8.4 |
| `clipper.joinCampaign` | كليبر معتمد | `campaign_id`، `terms_version` | BR-8.2؛ يُرفض إن لم يطابق الإصدار الحالي |
| `clipper.leaveCampaign` | كليبر | — | مقاطعه المسلَّمة تبقى |

### 3.4 المقاطع والمراجعة

| الأمر | من | المدخلات | القاعدة |
|---|---|---|---|
| `clip.submit` | كليبر | `campaign_id`، `url`، `social_account_id` | BR-3.1 إلى 3.4 |
| `clip.resubmit` | كليبر | `clip_id`، ملاحظة | BR-3.6 |
| `clip.review` | `reviewer`، `campaign_manager` | القرار، رمز السبب، ملاحظة | BR-3.5 |
| `clip.clientReview` | معلن بصلاحية `review_clips` | القرار، السبب | BR-3.7 |
| `clip.suspend` / `reinstate` | `campaign_manager` | سبب | BR-3.9 |
| `clip.reverse` | `campaign_manager` | سبب، `idempotency_key` | BR-5.6 |

### 3.5 المشاهدات

| الأمر | من | المدخلات | القاعدة |
|---|---|---|---|
| `views.recordManual` | `reviewer` | `clip_id`، العدد، `evidence_file_id`، وقت القراءة | BR-4.2 |
| `views.approveSnapshot` / `rejectSnapshot` | `reviewer` | `snapshot_id`، ملاحظة | BR-4.3؛ الاعتماد يشغّل الاحتساب |
| `views.syncFromPlatform` | مهمة دورية (`syncPlatforms`) | المنصات المربوطة | عبر `PlatformAdapter`: `cmd_platform_reads_claim` ثم `cmd_platform_read_done`، كلاهما للخادم فقط. لا أثر ما دامت المنصة متوقفة |
| `audience.submitProof` | كليبر | `clip_id`، ملف | BR-4.7 |
| `audience.reviewProof` | `reviewer` | النتيجة | — |

**كما نُفِّذت (الوحدة ٦):** `cmd_view_proof_prepare` ثم `cmd_view_reading_record` (تأخذ مسار الإثبات لا معرّف ملف)، و`cmd_view_reading_approve` و`cmd_view_reading_reject`. إثبات الجمهور لم يُبنَ.

### 3.6 الاحتيال والاعتراضات

| الأمر | من | المدخلات | القاعدة |
|---|---|---|---|
| `fraud.raise` | وكالة أو النظام | `clip_id`، الإشارة، الشدة | BR-7.1 |
| `fraud.resolve` | `campaign_manager` | `cleared`/`confirmed`، ملاحظة | BR-7.3، 7.4 |
| `appeal.open` | كليبر | `clip_id`، النص، إثبات | BR-7.5 |
| `appeal.decide` | `campaign_manager`، المالك | النتيجة، التوضيح | BR-7.6، 7.7 |

**كما نُفِّذت (الوحدة ٦):** `cmd_fraud_flag_raise` و`cmd_fraud_flag_escalate` و`cmd_fraud_flag_resolve`، و`cmd_clip_suspend` و`cmd_clip_reinstate`، و`cmd_clip_reverse` (تأخذ البلاغ المؤكَّد ومفتاح عدم التكرار).

**الوحدة ٧:** `cmd_appeal_open` (نص بلا إثبات) و`cmd_appeal_withdraw` و`cmd_appeal_decide`. القراءة: `clipper_overview` و`clipper_rewards` و`clipper_clip_results` و`clip_figures` و`brand_performance` و`appeals_queue`.

### 3.7 المال

كل أمر هنا يلزمه `idempotency_key`، إلا `funding.confirm`: مفتاحه الحملة نفسها، فلا تُموَّل مرتين.

| الأمر | من | المدخلات | القاعدة |
|---|---|---|---|
| `funding.record` | `finance` | `campaign_id`، المبلغ، الطريقة، المرجع | BR-6.1 |
| `funding.confirm` | `finance` | `campaign_id` | BR-6.2 |
| `reward.releaseDue` | مهمة مجدولة | — | BR-5.5، BR-6.6 |
| `payoutMethod.add` | كليبر | الاسم، IBAN | يُشفَّر؛ يُعرض آخر 4 فقط |
| `withdrawal.request` | كليبر | المبلغ، الوسيلة | BR-6.8، 6.18 إلى 6.20 |
| `withdrawal.cancel` | كليبر | — | قبل الاعتماد فقط |
| `withdrawal.approve` | `finance` | — | BR-1.2 |
| `withdrawal.markPaid` | `finance` (غير المجهِّز) | المرجع | BR-6.9، 6.21 |
| `withdrawal.reject` | `finance` | سبب | BR-6.10 |
| `invoice.issue` / `void` | `finance` | — | BR-6.24 |
| `refund.record` | `finance` + معتمِد | المبلغ، المرجع | BR-6.12 |
| `ledger.adjust` | المالك فقط | الحسابان، المبلغ، السبب | يُسجَّل `manual_adjustment` |

**كما نُفِّذت (الوحدة ٩):** `cmd_payout_method_add` (الاسم فقط؛ لا يُطلب IBAN ما دامت الوسيلة محاكاة) و`cmd_payout_method_decide`، و`cmd_withdrawal_request` و`cancel` و`approve` و`pay` و`reject`، و`cmd_funding_void`، و`cmd_refund_request` ثم `cmd_refund_complete` (شخص ثانٍ) أو `cmd_refund_cancel`، و`cmd_appeal_pay_owed` و`cmd_ledger_adjust` (المالك)، و`cmd_reconcile`. الفاتورة تصدر وحدها عند التمويل، والإشعار الدائن عند التسوية: لا أمر لإصدارهما ولا لإلغائهما. مفتاح عدم التكرار يُطلب في طلب السحب وطلب الرد والتصحيح؛ غيرها تحميه حالة السجل.

القراءة: `clipper_withdrawals` و`withdrawals_queue` و`payout_methods_queue` و`refunds_queue` و`clients_refundable` و`client_billing` و`invoice_detail` و`campaign_report` و`campaign_reports_list` و`finance_summary` و`ledger_overview` و`ledger_list` و`adjustable_accounts`.

### 3.8 الدعم والمحتوى والإعدادات

| الأمر | من |
|---|---|
| `ticket.open` / `reply` | أي مسجَّل، على تذاكره |
| `ticket.assign` / `close` / `addInternalNote` | `community` |
| `notification.markRead` | صاحبه |
| `article.save` / `publish` | `community` |
| `settings.update` → `cmd_setting_update` | المالك، بتأكيد هوية حديث. إعدادات الدفتر والمزود والسحب مغلقة: `SETTING_LOCKED` |
| `clipper.ban` / `clipper.unban` | `campaign_manager` / المالك وحده (يعود موقوفاً مؤقتاً) |
| `campaign.assignManager` | `campaign_manager` |
| `rejectionReason.save` | `campaign_manager`، المالك |
| `template.save` / `template.reset` | المالك |

**كما نُفِّذت (الوحدة ١٠):** `cmd_ticket_open` و`cmd_ticket_reply` (وملاحظة الفريق خيار فيه) و`cmd_ticket_assign` و`cmd_ticket_set_status`، ويجيب عن رسائل العملاء مدير الحملات أيضاً، والمغلقة لا يغلقها إلا الوكالة. `cmd_notifications_read` لإشعار أو لكل إشعارات لوحة. `cmd_template_save` و`cmd_template_reset`: لا تقبل بين قوسين معقوفين إلا `{code}`. `cmd_article_save` و`cmd_article_publish`. القراءة: `my_notifications` و`my_unread` و`my_tickets` و`tickets_queue` و`ticket_detail` و`support_staff` و`notification_templates_list`. البريد: `cmd_emails_claim` و`cmd_email_done` للخادم وحده، ولا يُرسَل شيء ما دام `email_provider` هو `none`.

## 4. الاستعلامات

تُقرأ بهوية المستخدم، فلا يعود إلا ما تسمح به RLS.

| المجموعة | الاستعلامات |
|---|---|
| عامة | `public.faq`, `public.learningArticles` |
| المعلن | `brand.overview`, `brand.campaigns`, `brand.campaign(id)`, `brand.clips(filter)`, `brand.performance(campaign_id)`, `brand.invoices`, `brand.reports`, `brand.team` |
| الكليبر | `clipper.home`, `clipper.openCampaigns`, `clipper.campaign(id)`, `clipper.clips(filter)`, `clipper.clip(id)`, `clipper.earnings`, `clipper.withdrawals`, `clipper.accounts` |
| الإدارة | `admin.dashboard`, `admin.clients`, `admin.campaigns(filter)`, `admin.campaign(id)`, `admin.reviewQueue`, `admin.snapshotQueue`, `admin.applications`, `admin.clippers`, `admin.fraudFlags`, `admin.appeals`, `admin.withdrawals`, `admin.ledger(filter)`, `admin.reconciliation`, `admin.audit(filter)`, `admin.settings` |

**قاعدة عرض:** أي استعلام يعيد رقم مشاهدات يعيد معه `source` و`captured_at`. وأي استعلام يعيد مبلغاً يعيد معه `is_simulated`.

قراءات الإدارة المنفّذة (0024): `operations_overview`، `clipper_file`، `settings_list`، `audit_entries`، `campaign_managers`.

## 5. نقاط HTTP في `/api/v1`

| المسار | الطريقة | الغرض | الحماية |
|---|---|---|---|
| `/reports/{campaign_id}.pdf` | GET | التقرير الختامي. **لم تُبنَ (الوحدة ٩):** صفحة التقرير نفسها تُطبع أو تُحفظ PDF من المتصفح | جلسة + صلاحية |
| `/exports/ledger.csv?from=&to=` | GET | تصدير الدفتر بين يومين (400 يوم على الأكثر)، بالريال، ويُسجَّل في سجل التدقيق | `finance`، المالك؛ غيرهما 404 |
| `/oauth/{platform}/callback` | GET | عودة ربط الحساب | حالة موقّعة (`state`) |
| `/webhooks/payments/{provider}` | POST | إشعارات مزود الدفع | توقيع المزود + عدم تكرار |
| `/cron/upkeep` | POST (أو GET) | كل العمل الدوري، كل خمس دقائق. 200 حين يكتمل، و500 ومعه أسماء ما فشل | سر في الترويسة (`Authorization: Bearer <CRON_SECRET>`)، من المجدول فقط؛ غيره 404 |
| `/health` | GET | فحص الجاهزية: 200، أو 503 حين لا تستجيب القاعدة | عام، بلا بيانات ولا سبب |

**الملفات (كما نُفِّذت في الوحدة ٤، خارج `/api/v1`):** رابط الرفع الموقّع يطلبه أمر داخلي (Server Action) لا نقطة HTTP. التنزيل من `GET /api/files/{id}`: جلسة وصلاحية على الملف، والرد تحويل (303) إلى رابط يعمل 60 ثانية، أو 404 لمن لا يملك رؤيته. التفصيل في [SECURITY-PLAN §3.5](SECURITY-PLAN.md).

## 6. حدود الطلبات

| الفعل | الحد المقترح |
|---|---|
| الدخول وطلب الاستعادة | 5 في 15 دقيقة لكل بريد وعنوان |
| رمز التحقق بخطوتين | 5 في 15 دقيقة لكل حساب |
| إنشاء حساب | 10 في الساعة لكل عنوان |
| طلب حملة أو رسالة من الموقع | 5 في الساعة لكل عنوان |
| تسليم مقطع | 30 في الساعة لكل كليبر |
| طلب سحب | 3 في اليوم لكل كليبر |
| رفع ملف | 20 في الساعة لكل مستخدم |
| القراءة العامة | 120 في الدقيقة لكل مستخدم |

القيم إعدادات.

## 7. الأحداث والإشعارات

كل أمر ناجح يكتب حدثاً في `audit_log`، وما يلزمه إشعار يضيف مهمة للطابور. الإرسال لا يعطّل الأمر ولا يُفشله.

## 8. الإصدارات

`/api/v1` ثابت. أي تغيير كاسر يذهب إلى `/api/v2` مع إبقاء الأول فترة انتقال.
