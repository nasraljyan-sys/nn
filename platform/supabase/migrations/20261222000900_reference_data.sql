-- Clip Mode · 0009 · Reference data needed in every environment.
--
-- Every value below is a starting proposal, not a business decision (D6). All of them are
-- editable from the admin settings screen; none is hard-coded anywhere in the application.

-- The one agency (D1).
insert into public.organizations (type, name_ar, name_en)
values ('agency', 'Clip Mode', 'Clip Mode');

insert into public.settings (key, value) values
  -- D7: the ledger refuses non-simulated transactions until this is 'live'.
  ('ledger_mode',                      '"simulated"'),
  ('payment_provider',                 '"simulated"'),
  ('payouts_frozen',                   'false'),
  ('require_dual_control',             'true'),
  ('close_submissions_pct',            '90'),
  ('fix_window_hours',                 '72'),
  ('earning_window_days',              '30'),
  ('min_views_mode',                   '"threshold"'),
  ('hold_days',                        '3'),
  ('min_withdrawal',                   '5000'),          -- halalas
  ('vat_rate',                         '15'),
  ('vat_base',                         'null'),          -- undecided: fee_only | full (accountant)
  ('appeal_window_days',               '7'),
  ('clipper_signup',                   '"application"'),
  ('leaderboard_enabled',              'false'),
  ('referrals_enabled',                'false'),
  ('evidence_retention_months',        '6'),
  ('payout_method_change_delay_hours', '48'),
  ('fraud_thresholds',                 '{}'),
  ('rate_limits',                      '{"sign_in":{"max":5,"window_minutes":15},"clip_submit":{"max":30,"window_minutes":60},"withdrawal_request":{"max":3,"window_minutes":1440},"file_upload":{"max":20,"window_minutes":60},"read":{"max":120,"window_minutes":1}}');

insert into public.rejection_reasons (code, kind, label_ar, label_en, sort) values
  ('F1', 'fixable', 'وصف أو وسم ناقص',                 'Missing caption or hashtag',            10),
  ('F2', 'fixable', 'إفصاح الإعلان ناقص',              'Missing ad disclosure',                 20),
  ('F3', 'fixable', 'إثبات الجمهور غير واضح',           'Audience proof is unclear',             30),
  ('R1', 'reject',  'ليس من المصادر المعتمدة',          'Not from the approved sources',         40),
  ('R2', 'reject',  'تغيير المعنى أو عنوان مضلل',       'Changed meaning or misleading title',   50),
  ('R3', 'reject',  'جودة دون الحد',                    'Quality below the minimum',             60),
  ('R4', 'reject',  'نسخة من مقطع كليبر آخر',           'Copy of another clipper''s clip',       70),
  ('R5', 'reject',  'نسبة الجمهور دون الشرط',           'Audience share below the requirement',  80),
  ('R6', 'reject',  'انتهت مهلة التعديل',               'Fix window expired',                    90),
  ('X1', 'fraud',   'تفاعل أو مشاهدات مصطنعة',          'Artificial engagement or views',       100),
  ('X2', 'fraud',   'تحايل في الموقع أو الإثبات',        'Location or evidence manipulation',    110);
