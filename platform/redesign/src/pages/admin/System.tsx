import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, formatDay, title, type MediaKey, type Pair } from '@/data/demo';
import { formatAmount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon, type IconName } from '@/ui/icons';
import { Badge, Button, buttonClass, cx, Empty, Field, Input, Select, useDemoAction } from '@/ui/kit';
import { Poster } from '@/video/viewer';
import { counted, FilterBar, useMedia, type Forms } from './shared';

/* ── People and time: used by the money, appeal and homepage screens too ──────────────────── */
export type PersonId = 'abdullah' | 'hind' | 'faisal' | 'sara' | 'system';
export const PEOPLE: Record<PersonId, { name: Pair; role: Pair }> = {
  abdullah: { name: { ar: 'عبدالله', en: 'Abdullah' }, role: { ar: 'مالك الوكالة', en: 'Agency owner' } },
  hind: { name: { ar: 'هند', en: 'Hind' }, role: { ar: 'مالية', en: 'Finance' } },
  faisal: { name: { ar: 'فيصل', en: 'Faisal' }, role: { ar: 'مدير حملات', en: 'Campaign manager' } },
  sara: { name: { ar: 'سارة', en: 'Sara' }, role: { ar: 'مراجِعة', en: 'Reviewer' } },
  system: { name: { ar: 'النظام', en: 'System' }, role: { ar: 'تلقائي', en: 'Automatic' } },
};
/** The signed-in person of the admin preview. */
export const ME: PersonId = 'abdullah';
/** The moment this demo is frozen at. */
export const NOW = '2026-12-24T14:30';

export const useTable = () => useMedia('(min-width: 760px)');

export function Avatar({ id, className = '' }: { id: PersonId; className?: string }) {
  const { p } = useApp();
  return (
    <span aria-hidden="true" className={cx('grid size-6 shrink-0 place-items-center rounded-full text-[11px] leading-none font-bold', id === 'system' ? 'bg-line-soft text-muted' : id === ME ? 'bg-blue-600 text-surface' : 'bg-ink text-surface', className)}>
      {id === 'system' ? <Icon name="sliders" size={13} /> : p(PEOPLE[id].name).slice(0, 1)}
    </span>
  );
}
/** «24 ديسمبر · 14:20». Times keep their own direction inside Arabic text. */
export function When({ at, className = '' }: { at: string; className?: string }) {
  const { lang } = useApp();
  return <time dateTime={at} className={cx('whitespace-nowrap', className)}>{formatDay(at.slice(0, 10), lang)} <span className="fig font-medium">{at.slice(11)}</span></time>;
}

/* ── The audit log: one list the other screens write into while the preview is open ─────── */
export type AuditKind = 'clip' | 'reading' | 'withdrawal' | 'ledger' | 'campaign' | 'appeal' | 'setting' | 'content' | 'team';
export interface AuditRow { id: string; at: string; who: PersonId; kind: AuditKind; what: Pair; target?: Pair; media?: MediaKey; before?: Pair | string; after?: Pair | string; reason?: Pair | string; confirmed?: boolean; fresh?: boolean }

const KINDS: Record<AuditKind, Pair> = {
  clip: { ar: 'المقاطع', en: 'Clips' }, reading: { ar: 'قراءات المشاهدات', en: 'View readings' }, withdrawal: { ar: 'السحب', en: 'Withdrawals' }, ledger: { ar: 'الدفتر المالي', en: 'Ledger' },
  campaign: { ar: 'الحملات', en: 'Campaigns' }, appeal: { ar: 'الاعتراضات', en: 'Appeals' }, setting: { ar: 'الإعدادات', en: 'Settings' }, content: { ar: 'واجهة الموقع', en: 'Homepage' }, team: { ar: 'الفرق والدعوات', en: 'Teams' },
};
const clipName = (m: MediaKey, handle: string): Pair => ({ ar: `${title(m).ar} · ${handle}`, en: `${title(m).en} · ${handle}` });
let audit: AuditRow[] = [
  { id: 'A-3120', at: '2026-12-24T14:05', who: 'sara', kind: 'clip', what: { ar: 'طُلب تعديل المقطع', en: 'Clip sent back for an edit' }, target: clipName('p02', '@rayan.demo'), media: 'p02', before: { ar: 'قيد المراجعة', en: 'Under review' }, after: { ar: 'بحاجة لتعديل', en: 'Needs an edit' }, reason: { ar: 'F1 · أضف وسم البودكاست في الوصف ثم أعد التسليم.', en: 'F1 · Add the podcast tag to the caption, then resubmit.' } },
  { id: 'A-3118', at: '2026-12-24T12:41', who: 'abdullah', kind: 'withdrawal', what: { ar: 'اعتُمد طلب سحب', en: 'Withdrawal approved' }, target: { ar: 'W-115 · @layan.demo', en: 'W-115 · @layan.demo' }, before: { ar: 'بانتظار الاعتماد', en: 'Waiting for approval' }, after: { ar: 'بانتظار الدفع', en: 'Waiting for payment' }, confirmed: true },
  { id: 'A-3117', at: '2026-12-24T11:30', who: 'faisal', kind: 'reading', what: { ar: 'اعتُمدت قراءة مشاهدات', en: 'View reading approved' }, target: clipName('phone', '@majed.demo'), media: 'phone', before: '52,000', after: '71,000' },
  { id: 'A-3115', at: '2026-12-24T09:12', who: 'hind', kind: 'withdrawal', what: { ar: 'اعتُمد طلب سحب', en: 'Withdrawal approved' }, target: { ar: 'W-114 · @rayan.demo', en: 'W-114 · @rayan.demo' }, before: { ar: 'بانتظار الاعتماد', en: 'Waiting for approval' }, after: { ar: 'بانتظار الدفع', en: 'Waiting for payment' }, confirmed: true },
  { id: 'A-3112', at: '2026-12-23T17:48', who: 'hind', kind: 'ledger', what: { ar: 'أُلغيت دفعة سُجّلت بالخطأ', en: 'Mistaken payment voided' }, target: { ar: 'مسار للرحلات · L-2036', en: 'Masar Trips · L-2036' }, before: '6,000.00', after: '3,000.00', reason: { ar: 'سُجّلت الدفعة نفسها مرتين.', en: 'The same payment was recorded twice.' }, confirmed: true },
  { id: 'A-3110', at: '2026-12-23T15:20', who: 'abdullah', kind: 'withdrawal', what: { ar: 'سُجّل دفع سحب', en: 'Withdrawal payment recorded' }, target: { ar: 'W-113 · @majed.demo', en: 'W-113 · @majed.demo' }, before: { ar: 'بانتظار الدفع', en: 'Waiting for payment' }, after: { ar: 'مدفوع (محاكاة)', en: 'Paid (simulated)' }, confirmed: true },
  { id: 'A-3108', at: '2026-12-23T13:02', who: 'system', kind: 'campaign', what: { ar: 'نُبّه مدير الحملة: صُرف 78% من الميزانية', en: 'Campaign manager told: 78% of the budget spent' }, target: campaign('corner').name, media: 'burger' },
  { id: 'A-3104', at: '2026-12-22T18:10', who: 'faisal', kind: 'setting', what: { ar: 'تغيّر إعداد', en: 'Setting changed' }, target: { ar: 'مهلة تعديل المقطع', en: 'Time to fix a clip' }, before: '48', after: '72', reason: { ar: 'يومان لا يكفيان من يسلّم نهاية الأسبوع.', en: 'Two days are not enough for weekend submissions.' }, confirmed: true },
  { id: 'A-3101', at: '2026-12-22T10:05', who: 'abdullah', kind: 'setting', what: { ar: 'تغيّر إعداد', en: 'Setting changed' }, target: { ar: 'مدة حجز المكافأة', en: 'Reward hold' }, before: '5', after: '3', reason: { ar: 'ليصل الرصيد إلى الكليبر أسرع.', en: 'So clippers reach their balance sooner.' }, confirmed: true },
  { id: 'A-3099', at: '2026-12-22T10:02', who: 'abdullah', kind: 'setting', what: { ar: 'تغيّر إعداد', en: 'Setting changed' }, target: { ar: 'أدنى مبلغ للسحب', en: 'Least amount to withdraw' }, before: '100.00', after: '50.00', reason: { ar: 'أغلب المكافآت الأولى دون المئة.', en: 'Most first rewards are below one hundred.' }, confirmed: true },
  { id: 'A-3094', at: '2026-12-21T16:34', who: 'sara', kind: 'clip', what: { ar: 'رُفض المقطع', en: 'Clip rejected' }, target: clipName('p06', '@sami.demo'), media: 'p06', before: { ar: 'قيد المراجعة', en: 'Under review' }, after: { ar: 'مرفوض', en: 'Rejected' }, reason: { ar: 'R2 · القصّ حذف جواب الضيف، فصار المعنى عكس ما قاله.', en: 'R2 · The cut drops the guest’s answer, so it now says the opposite.' } },
  { id: 'A-3090', at: '2026-12-21T11:18', who: 'faisal', kind: 'team', what: { ar: 'أُرسلت دعوة', en: 'Invitation sent' }, target: { ar: 'عضو جديد لعميل ركن التقنية', en: 'New member for Tech Corner' } },
  { id: 'A-3086', at: '2026-12-20T19:25', who: 'abdullah', kind: 'appeal', what: { ar: 'قُبل الاعتراض', en: 'Appeal accepted' }, target: clipName('desert', '@majed.demo'), media: 'desert', before: { ar: 'مرفوض', en: 'Rejected' }, after: { ar: 'مقبول', en: 'Accepted' }, reason: { ar: 'موقع الرحلة مذكور في الوصف من أول نشر.', en: 'The location was in the caption from the first post.' } },
  { id: 'A-3081', at: '2026-12-20T10:40', who: 'faisal', kind: 'campaign', what: { ar: 'فُتحت الحملة', en: 'Campaign opened' }, target: campaign('orbit').name, media: 'phone', before: { ar: 'معتمدة', en: 'Approved' }, after: { ar: 'نشطة', en: 'Active' } },
];
const subs = new Set<() => void>();
let nextId = 3121;
export function logAudit(row: Omit<AuditRow, 'id' | 'at' | 'fresh'>) {
  audit = [{ ...row, id: `A-${nextId++}`, at: NOW, fresh: true }, ...audit];
  subs.forEach((f) => f());
}
const useAudit = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => audit);

/* ── Settings ──────────────────────────────────────────────────────────────────────────── */
type Scope = 'terms' | 'requests' | 'now' | 'past' | 'unfunded' | 'invites';
type Unit = 'days' | 'hours' | 'minutes' | 'months' | 'pct' | 'sar';
interface Setting { key: string; group: string; label: Pair; hint: Pair; unit?: Unit; min?: number; max?: number; choices?: { v: string; label: Pair }[]; value: string; scope: Scope; sensitive?: boolean; by?: PersonId; on?: string; proposed?: boolean }

const GROUPS: { id: string; title: Pair }[] = [
  { id: 'rewards', title: { ar: 'المكافآت', en: 'Rewards' } },
  { id: 'payouts', title: { ar: 'السحب', en: 'Withdrawals' } },
  { id: 'review', title: { ar: 'المراجعة والاعتراض', en: 'Review and appeals' } },
  { id: 'tax', title: { ar: 'الضريبة', en: 'Tax' } },
  { id: 'access', title: { ar: 'الدخول والجلسات', en: 'Sign-in and sessions' } },
];
const SCOPES: Record<Scope, Pair> = {
  terms: { ar: 'شروط الحملات الجديدة فقط', en: 'New campaign terms only' },
  requests: { ar: 'الطلبات الجديدة', en: 'New requests' },
  now: { ar: 'الجميع فوراً', en: 'Everyone, at once' },
  past: { ar: 'القرارات السابقة أيضاً', en: 'Past decisions too' },
  unfunded: { ar: 'ما لم يُموَّل بعد', en: 'What is not funded yet' },
  invites: { ar: 'الدعوات الجديدة', en: 'New invitations' },
};
const onOff = (on: Pair, off: Pair) => [{ v: 'true', label: on }, { v: 'false', label: off }];
const SETTINGS: Setting[] = [
  { key: 'hold_days', group: 'rewards', label: { ar: 'مدة حجز المكافأة', en: 'Reward hold' }, hint: { ar: 'من اعتماد القراءة إلى أن يصير المبلغ متاحاً للكليبر.', en: 'From approving a reading until the amount is available to the clipper.' }, unit: 'days', min: 0, max: 30, value: '3', scope: 'terms', sensitive: true, by: 'abdullah', on: '2026-12-22' },
  { key: 'close_submissions_pct', group: 'rewards', label: { ar: 'إقفال التسليم عند صرف', en: 'Submissions close at' }, hint: { ar: 'نسبة المصروف والمحجوز من ميزانية المكافآت.', en: 'Share of the rewards budget spent or held.' }, unit: 'pct', min: 50, max: 100, value: '90', scope: 'terms', sensitive: true, by: 'abdullah', on: '2026-12-22' },
  { key: 'earning_window_days', group: 'rewards', label: { ar: 'نافذة احتساب مشاهدات المقطع', en: 'Days a clip’s views keep counting' }, hint: { ar: 'تبدأ من يوم تسليم المقطع.', en: 'Starts the day the clip is submitted.' }, unit: 'days', min: 1, max: 180, value: '30', scope: 'terms', sensitive: true, proposed: true },
  { key: 'min_withdrawal', group: 'payouts', label: { ar: 'أدنى مبلغ للسحب', en: 'Least amount to withdraw' }, hint: { ar: 'طلب واحد مفتوح لكل كليبر.', en: 'One open request for each clipper.' }, unit: 'sar', min: 1, max: 1000, value: '50.00', scope: 'requests', by: 'abdullah', on: '2026-12-22' },
  { key: 'require_dual_control', group: 'payouts', label: { ar: 'فصل المهام', en: 'Separation of duties' }, hint: { ar: 'من يعتمد السحب لا يدفعه.', en: 'Whoever approves a withdrawal does not pay it.' }, choices: onOff({ ar: 'مفعّل', en: 'On' }, { ar: 'معطّل', en: 'Off' }), value: 'true', scope: 'now', proposed: true },
  { key: 'payout_method_change_delay_hours', group: 'payouts', label: { ar: 'الانتظار بعد تغيير وسيلة الصرف', en: 'Wait after changing the payout method' }, hint: { ar: 'يحمي الكليبر إن غيّر الوسيلة غيره.', en: 'Protects the clipper if somebody else changed it.' }, unit: 'hours', min: 0, max: 336, value: '48', scope: 'requests', proposed: true },
  { key: 'payouts_frozen', group: 'payouts', label: { ar: 'الإيقاف الطارئ للسحب', en: 'Emergency stop' }, hint: { ar: 'يمنع الطلب والاعتماد والدفع. لا يمس الأرصدة.', en: 'Stops requests, approvals and payments. Balances are untouched.' }, choices: onOff({ ar: 'السحب موقوف', en: 'Withdrawals stopped' }, { ar: 'السحب مفتوح', en: 'Withdrawals open' }), value: 'false', scope: 'now', proposed: true },
  { key: 'fix_window_hours', group: 'review', label: { ar: 'مهلة تعديل المقطع', en: 'Time to fix a clip' }, hint: { ar: 'تبدأ من طلب التعديل. المهل التي بدأت لا تتغيّر.', en: 'Starts when an edit is requested. Time already running does not change.' }, unit: 'hours', min: 1, max: 720, value: '72', scope: 'requests', by: 'faisal', on: '2026-12-22' },
  { key: 'appeal_window_days', group: 'review', label: { ar: 'مهلة الاعتراض', en: 'Time to appeal' }, hint: { ar: 'من يوم القرار.', en: 'From the day of the decision.' }, unit: 'days', min: 1, max: 60, value: '7', scope: 'past', proposed: true },
  { key: 'evidence_retention_months', group: 'review', label: { ar: 'حفظ الإثباتات بعد التسوية', en: 'Proofs kept after settlement' }, hint: { ar: 'بعدها تُحذف نهائياً ولا تُستعاد.', en: 'After that they are deleted for good.' }, unit: 'months', min: 1, max: 60, value: '6', scope: 'now', proposed: true },
  { key: 'vat_base', group: 'tax', label: { ar: 'ما تُحسب عليه الضريبة', en: 'What the tax is charged on' }, hint: { ar: 'يُحدَّد مع محاسبك. لا تُموَّل حملة حقيقية قبله.', en: 'Decide it with your accountant. No real campaign is funded before it.' }, choices: [{ v: 'none', label: { ar: 'لم يُحدَّد بعد', en: 'Not decided yet' } }, { v: 'fee_only', label: { ar: 'رسوم الوكالة فقط', en: 'The agency’s fee only' } }, { v: 'full', label: { ar: 'الميزانية والرسوم معاً', en: 'The budget and the fee' } }], value: 'none', scope: 'unfunded', proposed: true },
  { key: 'vat_rate', group: 'tax', label: { ar: 'نسبة الضريبة', en: 'Tax rate' }, hint: { ar: 'تدخل في احتساب المستحق على العميل.', en: 'Used to work out what a client owes.' }, unit: 'pct', min: 0, max: 100, value: '15', scope: 'unfunded', proposed: true },
  { key: 'reauth_window_minutes', group: 'access', label: { ar: 'مدة تأكيد الهوية', en: 'Identity check lasts' }, hint: { ar: 'بعدها يُطلب رمز التحقق من جديد قبل خطوات المال.', en: 'After that a new code is asked for before any money step.' }, unit: 'minutes', min: 1, max: 60, value: '15', scope: 'now', proposed: true },
  { key: 'invite_ttl_days', group: 'access', label: { ar: 'صلاحية الدعوة', en: 'Invitation lasts' }, hint: { ar: 'تنتهي الدعوة إن لم تُقبل خلالها.', en: 'An invitation ends if it is not accepted in time.' }, unit: 'days', min: 1, max: 30, value: '7', scope: 'invites', proposed: true },
];

const SETTINGS_N: Forms = { one: 'إعداد واحد', two: 'إعدادان', few: 'إعدادات', many: 'إعداداً', en: ['setting', 'settings'] };
const ACTIONS_N: Forms = { one: 'عملية واحدة', two: 'عمليتان', few: 'عمليات', many: 'عملية', en: ['action', 'actions'] };
function useUnit() {
  const { t } = useApp();
  return (u: Unit | undefined, n: number): string => {
    const few = n >= 3 && n <= 10;
    switch (u) {
      case 'days': return t(few ? 'أيام' : n === 1 || n === 2 ? 'يوم' : 'يوماً', n === 1 ? 'day' : 'days');
      case 'hours': return t(few ? 'ساعات' : 'ساعة', n === 1 ? 'hour' : 'hours');
      case 'minutes': return t(few ? 'دقائق' : 'دقيقة', n === 1 ? 'minute' : 'minutes');
      case 'months': return t(few ? 'أشهر' : 'شهراً', n === 1 ? 'month' : 'months');
      case 'pct': return '%';
      case 'sar': return t('ر.س', 'SAR');
      default: return '';
    }
  };
}
function SettingValue({ x, v, className = '' }: { x: Setting; v: string; className?: string }) {
  const { p } = useApp();
  const unit = useUnit();
  if (x.choices) {
    const c = x.choices.find((o) => o.v === v);
    return <span className={cx('text-small font-semibold', v === 'none' && 'text-wait-fg', className)}>{c ? p(c.label) : v}</span>;
  }
  if (x.unit === 'pct') return <span className={cx('fig text-[17px]', className)}>{v}%</span>;
  return <span className={cx('inline-flex items-baseline gap-1.5 whitespace-nowrap', className)}><span className="fig text-[17px]">{v}</span><span className="text-micro text-muted">{unit(x.unit, Number(v))}</span></span>;
}

function SettingsScreen() {
  const { t, p, lang, motion } = useApp();
  const act = useDemoAction();
  const table = useTable();
  const [rows, setRows] = useState(SETTINGS);
  const [q, setQ] = useState('');
  const [only, setOnly] = useState('all');
  const [open, setOpen] = useState<string | null>(null);
  const norm = (s: string) => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[\u064b-\u0652]/g, '').trim();
  const hit = rows.filter((x) => { const k = norm(q); if (only !== 'all' && x.group !== only) return false; return !k || [x.label.ar, x.label.en, x.hint.ar, x.hint.en, GROUPS.find((g) => g.id === x.group)!.title.ar, GROUPS.find((g) => g.id === x.group)!.title.en].some((s) => norm(s).includes(k)); });
  const groups = GROUPS.map((g) => ({ ...g, items: hit.filter((x) => x.group === g.id) })).filter((g) => g.items.length);

  const save = (x: Setting, v: string, reason: string) => {
    logAudit({ who: ME, kind: 'setting', what: { ar: 'تغيّر إعداد', en: 'Setting changed' }, target: x.label, before: x.choices ? x.choices.find((c) => c.v === x.value)?.label : x.value, after: x.choices ? x.choices.find((c) => c.v === v)?.label : v, reason, confirmed: true });
    setRows((all) => all.map((r) => (r.key === x.key ? { ...r, value: v, by: ME, on: NOW.slice(0, 10), proposed: false } : r)));
    setOpen(null);
    act('حُفظ الإعداد وكُتب في سجل التدقيق', 'Setting saved and written in the audit log');
  };
  const last = (x: Setting) => (x.proposed || !x.by
    ? <span className="text-muted">{t('قيمة مقترحة، لم تتغيّر', 'Proposed, never changed')}</span>
    : <span className="inline-flex items-center gap-2"><Avatar id={x.by} /><span><span className="font-medium">{p(PEOPLE[x.by].name)}</span> <span className="text-muted whitespace-nowrap">{formatDay(x.on!, lang)}</span></span></span>);
  const scope = (x: Setting) => <span className={cx('inline-flex items-center gap-1.5', x.sensitive ? 'font-semibold text-blue-700' : x.scope === 'now' ? 'font-semibold text-wait-fg' : 'text-muted')}>{x.sensitive && <Icon name="shield" size={15} />}{x.scope === 'now' && <Icon name="alert" size={15} />}{p(SCOPES[x.scope])}</span>;

  const cell = (x: Setting, i: number) => cx(i > 0 && 'border-t border-line-soft', open === x.key && 'bg-blue-100/50');

  return (
    <>
      <ScreenHead title={t('الإعدادات', 'Settings')} lead={t('السعر والعمولة ليسا هنا: يُكتبان في شروط كل حملة.', 'Rates and fees are not here: they are written in each campaign’s terms.')} />
      <FilterBar className="mb-3" label={t('أقسام الإعدادات', 'Sections of the settings')} value={only} onChange={(v) => { setOnly(v); setOpen(null); }}
        options={[{ v: 'all', label: t('الكل', 'All') }, ...GROUPS.map((g) => ({ v: g.id, label: p(g.title) }))]}
        search={{ value: q, onChange: setQ, placeholder: t('ابحث في الإعدادات', 'Search the settings') }} />
      <p role="status" className="sr-only">{q ? counted(hit.length, SETTINGS_N, lang) : ''}</p>
      {groups.length === 0 ? <div className="rounded-card bg-surface ring-1 ring-line"><Empty icon="search" title={t('لا إعداد بهذا الاسم', 'No setting by that name')} body={t('جرّب كلمة أقصر، أو امسح البحث.', 'Try a shorter word, or clear the search.')} action={<Button v="secondary" s="sm" onClick={() => { setQ(''); setOnly('all'); }}>{t('امسح البحث', 'Clear the search')}</Button>} /></div>
        : table ? (
          <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
            <table className="w-full table-fixed text-small leading-snug">
              <caption className="sr-only">{t('إعدادات الوكالة بحسب القسم', 'Agency settings by group')}</caption>
              <colgroup><col className="w-[15%]" /><col /><col className="w-[14%]" /><col className="w-[20%]" /><col className="w-[17%]" /><col className="w-[76px]" /></colgroup>
              <thead className="border-b border-line text-micro text-muted"><tr><Th className="ps-5">{t('القسم', 'Group')}</Th><Th>{t('الإعداد', 'Setting')}</Th><Th>{t('القيمة الحالية', 'Current value')}</Th><Th>{t('يسري على', 'Applies to')}</Th><Th>{t('آخر تغيير', 'Last change')}</Th><Th><span className="sr-only">{t('إجراء', 'Action')}</span></Th></tr></thead>
              {groups.map((g) => {
                const inside = g.items.some((x) => x.key === open);
                return (
                  <tbody key={g.id} className="border-b border-line last:border-b-0">
                    {g.items.map((x, i) => (
                      <Fragment key={x.key}>
                        <tr>
                          {i === 0 && <th scope="rowgroup" rowSpan={g.items.length + (inside ? 1 : 0)} className="ps-5 pt-2.5 pe-3 text-start align-top"><span className="d-4 !text-[16px]">{p(g.title)}</span></th>}
                          <th scope="row" className={cx('px-3 py-2 text-start font-normal', cell(x, i))}><span className="block font-semibold">{p(x.label)}</span><span className="block truncate text-micro text-muted" title={p(x.hint)}>{p(x.hint)}</span></th>
                          <td className={cx('px-3', cell(x, i))}><SettingValue x={x} v={x.value} /></td>
                          <td className={cx('px-3 text-micro', cell(x, i))}>{scope(x)}</td>
                          <td className={cx('px-3 text-micro', cell(x, i))}>{last(x)}</td>
                          <td className={cx('pe-3 text-end', cell(x, i))}><button type="button" aria-expanded={open === x.key} aria-label={t(`عدّل: ${x.label.ar}`, `Edit: ${x.label.en}`)} onClick={() => setOpen(open === x.key ? null : x.key)} className={buttonClass('ghost', 'sm')}>{open === x.key ? t('أغلق', 'Close') : t('عدّل', 'Edit')}</button></td>
                        </tr>
                        {open === x.key && <tr><td colSpan={5} className="bg-blue-100/50 p-0"><div className={cx('px-3 pt-1 pb-4 pe-5', motion === 'full' && 'animate-fade')}><SettingForm x={x} onCancel={() => setOpen(null)} onSave={(v, r) => save(x, v, r)} /></div></td></tr>}
                      </Fragment>
                    ))}
                  </tbody>
                );
              })}
            </table>
          </div>
        ) : (
          <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
            {groups.map((g) => (
              <section key={g.id} aria-label={p(g.title)}>
                <h2 className="d-4 border-b border-line-soft bg-paper px-4 py-2 !text-[15px]">{p(g.title)}</h2>
                <ul>{g.items.map((x) => (
                  <li key={x.key} className={cx('border-b border-line-soft', open === x.key && 'bg-blue-100/50')}>
                    <button type="button" aria-expanded={open === x.key} onClick={() => setOpen(open === x.key ? null : x.key)} className="flex w-full items-start gap-3 px-4 py-3 text-start leading-snug">
                      <span className="min-w-0 flex-1"><span className="block text-small font-semibold">{p(x.label)}</span><span className="mt-1 block text-micro">{scope(x)}</span><span className="mt-1 block text-micro">{last(x)}</span></span>
                      <SettingValue x={x} v={x.value} className="text-end" /><Icon name="down" size={16} className={cx('mt-1 text-muted transition-transform', open === x.key && 'rotate-180')} />
                    </button>
                    {open === x.key && <div className="px-4 pb-4"><p className="mb-3 text-micro text-muted">{p(x.hint)}</p><SettingForm x={x} onCancel={() => setOpen(null)} onSave={(v, r) => save(x, v, r)} /></div>}
                  </li>
                ))}</ul>
              </section>
            ))}
          </div>
        )}
    </>
  );
}
export function Th({ children, className = '' }: { children: ReactNode; className?: string }) { return <th scope="col" className={cx('px-3 py-2 text-start font-semibold whitespace-nowrap', className)}>{children}</th>; }

function SettingForm({ x, onSave, onCancel }: { x: Setting; onSave: (v: string, reason: string) => void; onCancel: () => void }) {
  const { t, p } = useApp();
  const unit = useUnit();
  const [v, setV] = useState(x.value);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { form.current?.querySelector<HTMLElement>('input,select')?.focus({ preventScroll: true }); }, []);
  const n = Number(v);
  const money = x.unit === 'sar';
  const bad = x.choices ? '' : !v.trim() || Number.isNaN(n) || (money ? !/^\d+(\.\d{1,2})?$/.test(v) : !/^\d+$/.test(v)) || n < x.min! || n > x.max! ? t(`اكتب رقماً من ${x.min} إلى ${x.max}.`, `Enter a number from ${x.min} to ${x.max}.`) : '';
  const clean = money && !bad ? formatAmount(Math.round(n * 100)) : v;
  const same = clean === x.value;
  const err = bad || (same ? t('القيمة لم تتغيّر.', 'The value has not changed.') : '');
  const why = reason.trim().length < 5 ? t('اكتب سبب التغيير.', 'Write why it changes.') : '';
  const submit = () => { setTried(true); if (!err && !why) onSave(clean, reason.trim()); };
  return (
    <form ref={form} onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[210px_minmax(0,1fr)]">
        <Field label={t('القيمة الجديدة', 'New value')} hint={x.choices ? undefined : t(`من ${x.min} إلى ${x.max}`, `From ${x.min} to ${x.max}`)} error={tried || bad ? err || undefined : undefined}>
          {(ids) => x.choices
            ? <Select {...ids} value={v} onChange={(e) => setV(e.target.value)}>{x.choices.map((c) => <option key={c.v} value={c.v}>{p(c.label)}</option>)}</Select>
            : <span className="relative block"><Input {...ids} inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} className="!pe-16 font-display !text-[17px] font-extrabold tabular-nums" /><span className="pointer-events-none absolute inset-y-0 end-3 grid place-items-center text-micro text-muted">{unit(x.unit, n || 0)}</span></span>}
        </Field>
        <Field label={t('سبب التغيير', 'Reason for the change')} hint={t('يُكتب في سجل التدقيق مع القيمة السابقة.', 'Written in the audit log with the previous value.')} error={tried ? why || undefined : undefined}>
          {(ids) => <Input {...ids} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} />}
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p className="flex min-w-0 flex-1 basis-64 items-center gap-2 text-micro text-muted"><Icon name={x.scope === 'now' ? 'alert' : 'info'} size={15} />{x.sensitive ? t('تسري على شروط الحملات الجديدة فقط. الحملات القائمة تبقى على شروطها المكتوبة.', 'Applies to new campaign terms only. Running campaigns keep their written terms.') : `${t('يسري على:', 'Applies to:')} ${p(SCOPES[x.scope])}`}</p>
        <div className="flex gap-2"><Button v="secondary" s="sm" className="max-md:!h-11" onClick={onCancel}>{t('إلغاء', 'Cancel')}</Button><Button s="sm" type="submit" className="max-md:!h-11">{t('احفظ القيمة', 'Save the value')}</Button></div>
      </div>
    </form>
  );
}

/* ── Audit log ─────────────────────────────────────────────────────────────────────────── */
const KIND_ICON: Record<AuditKind, IconName> = { clip: 'clip', reading: 'eye', withdrawal: 'wallet', ledger: 'book', campaign: 'megaphone', appeal: 'scale', setting: 'sliders', content: 'home', team: 'users' };

type Span = 'all' | 'today' | 'two' | 'custom';
function AuditScreen() {
  const { t, p, lang, motion } = useApp();
  const rows = useAudit();
  const table = useTable();
  const [who, setWho] = useState<'all' | PersonId>('all');
  const [kind, setKind] = useState<'all' | AuditKind>('all');
  const [span, setSpan] = useState<Span>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const pick = (v: Span) => { setSpan(v); setFrom(v === 'today' ? NOW.slice(0, 10) : v === 'two' ? '2026-12-23' : v === 'custom' ? from || '2026-12-20' : ''); setTo(v === 'custom' ? to || NOW.slice(0, 10) : ''); };
  const [open, setOpen] = useState<string | null>(null);
  const say = (v: Pair | string) => (typeof v === 'string' ? v : p(v));
  const list = rows.filter((r) => (who === 'all' || r.who === who) && (kind === 'all' || r.kind === kind) && (!from || r.at.slice(0, 10) >= from) && (!to || r.at.slice(0, 10) <= to));
  const days = useMemo(() => { const m = new Map<string, AuditRow[]>(); list.forEach((r) => { const d = r.at.slice(0, 10); m.set(d, [...(m.get(d) ?? []), r]); }); return [...m]; }, [list]);
  const filtered = who !== 'all' || kind !== 'all' || !!from || !!to;
  const clear = () => { setWho('all'); setKind('all'); pick('all'); };
  const dayName = (d: string) => (d === '2026-12-24' ? t('اليوم', 'Today') : d === '2026-12-23' ? t('أمس', 'Yesterday') : '');
  const change = (r: AuditRow) => {
    if (r.before === undefined && r.after === undefined) return null;
    const num = (v: Pair | string) => (typeof v === 'string' && /^[\d.,]+$/.test(v) ? 'fig' : '');
    return <span className="inline-flex max-w-full items-center gap-2">{r.before !== undefined && <span className={cx('text-muted', num(r.before))}>{say(r.before)}</span>}<Icon name="arrow" size={14} className="text-muted" />{r.after !== undefined && <span className={cx('font-semibold', num(r.after))}>{say(r.after)}</span>}</span>;
  };
  const thumb = (r: AuditRow) => (r.media ? <span className="relative block h-9 w-[21px] shrink-0 overflow-hidden rounded-[4px] bg-ink"><Poster media={r.media} /></span> : <span className="grid h-9 w-[21px] shrink-0 place-items-center text-muted"><Icon name={KIND_ICON[r.kind]} size={17} /></span>);
  const details = (r: AuditRow) => (
    <div className={cx('grid gap-2 text-small leading-snug', motion === 'full' && 'animate-fade')}>
      {r.reason && <p><span className="me-2 text-muted">{t('السبب', 'Reason')}</span><span className="font-medium">{say(r.reason)}</span></p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-micro text-muted">
        <span>{p(PEOPLE[r.who].role)}</span><span className="fig font-medium">{r.id}</span>
        {r.confirmed && <span className="inline-flex items-center gap-1.5 text-ok-fg"><Icon name="shield" size={15} />{t('الهوية مؤكّدة بالخطوة الثانية', 'Identity confirmed with the second step')}</span>}
        <span className="ms-auto flex flex-wrap gap-1"><Button v="ghost" s="sm" onClick={() => { clear(); setWho(r.who); setOpen(null); }}>{t(`كل ما نفّذه ${PEOPLE[r.who].name.ar}`, `Everything by ${PEOPLE[r.who].name.en}`)}</Button><Button v="ghost" s="sm" onClick={() => { clear(); setKind(r.kind); setOpen(null); }}>{t(`كل ${KINDS[r.kind].ar}`, `All ${KINDS[r.kind].en.toLowerCase()}`)}</Button></span>
      </div>
    </div>
  );
  const sel = '!h-10 !text-small';
  return (
    <>
      <ScreenHead title={t('سجل التدقيق', 'Audit log')} lead={t('يكتبه النظام مع كل عملية. لا يُعدَّل ولا يُحذف.', 'Written by the system with every action. Never edited, never deleted.')} />
      <div className="mb-3 grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-end" role="group" aria-label={t('تصفية السجل', 'Filter the log')}>
        <label className="grid gap-1 text-micro text-muted md:w-44">{t('الشخص', 'Person')}<Select className={sel} value={who} onChange={(e) => setWho(e.target.value as typeof who)}><option value="all">{t('الكل', 'Everyone')}</option>{(Object.keys(PEOPLE) as PersonId[]).map((k) => <option key={k} value={k}>{p(PEOPLE[k].name)}</option>)}</Select></label>
        <label className="grid gap-1 text-micro text-muted md:w-48">{t('النوع', 'Kind')}<Select className={sel} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="all">{t('كل الأنواع', 'All kinds')}</option>{(Object.keys(KINDS) as AuditKind[]).map((k) => <option key={k} value={k}>{p(KINDS[k])}</option>)}</Select></label>
        <label className="col-span-2 grid gap-1 text-micro text-muted md:w-44">{t('المدة', 'Period')}<Select className={sel} value={span} onChange={(e) => pick(e.target.value as Span)}><option value="all">{t('السجل كله', 'The whole log')}</option><option value="today">{t('اليوم', 'Today')}</option><option value="two">{t('اليوم وأمس', 'Today and yesterday')}</option><option value="custom">{t('بين يومين', 'Between two days')}</option></Select></label>
        {span === 'custom' && <><label className="grid gap-1 text-micro text-muted md:w-40">{t('من يوم', 'From')}<Input type="date" className={sel} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="grid gap-1 text-micro text-muted md:w-40">{t('إلى يوم', 'To')}<Input type="date" className={sel} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label></>}
        <div className="col-span-2 flex items-center gap-3 md:h-10"><p role="status" className="text-micro text-muted">{counted(list.length, ACTIONS_N, lang)}</p>{filtered && <Button v="ghost" s="sm" onClick={clear}>{t('اعرض السجل كله', 'Show the whole log')}</Button>}</div>
      </div>
      <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
        {list.length === 0 ? <Empty icon="shield" title={t('لا عمليات هنا', 'Nothing here')} body={t('غيّر الشخص أو النوع أو الأيام.', 'Change the person, the kind or the days.')} />
          : table ? (
            <table className="w-full table-fixed text-small leading-snug">
              <caption className="sr-only">{t('سجل التدقيق، الأحدث أولاً', 'Audit log, newest first')}</caption>
              <colgroup><col className="w-[78px]" /><col className="w-[15%]" /><col /><col className="w-[31%]" /><col className="w-[52px]" /></colgroup>
              <thead className="border-b border-line text-micro text-muted"><tr><Th className="ps-5">{t('الوقت', 'Time')}</Th><Th>{t('من', 'Who')}</Th><Th>{t('ماذا', 'What')}</Th><Th>{t('قبل، ثم بعد', 'Before, then after')}</Th><Th><span className="sr-only">{t('التفاصيل', 'Details')}</span></Th></tr></thead>
              {days.map(([d, items]) => (
                <tbody key={d}>
                  <tr className="bg-paper"><th scope="colgroup" colSpan={5} className="border-y border-line-soft px-5 py-1.5 text-start text-micro font-semibold text-muted">{dayName(d) && <span className="me-2 text-ink">{dayName(d)}</span>}{formatDay(d, lang)}</th></tr>
                  {items.map((r) => (
                    <Fragment key={r.id}>
                      <tr onClick={() => setOpen(open === r.id ? null : r.id)} className={cx('cursor-pointer border-b border-line-soft', open === r.id ? 'bg-blue-100/50' : r.fresh ? 'bg-ok-bg/40' : 'hover:bg-paper')}>
                        <td className="py-1.5 ps-5"><span className="fig font-medium text-muted">{r.at.slice(11)}</span></td>
                        <td className="px-3 py-1.5"><span className="inline-flex items-center gap-2"><Avatar id={r.who} /><span className="font-medium">{p(PEOPLE[r.who].name)}</span></span></td>
                        <td className="px-3 py-1.5"><span className="flex items-center gap-3">{thumb(r)}<span className="min-w-0"><span className="flex items-center gap-2 font-semibold">{p(r.what)}{r.fresh && <Badge tone="ok">{t('الآن', 'Now')}</Badge>}</span>{r.target && <span className="block truncate text-micro text-muted">{p(r.target)}</span>}</span></span></td>
                        <td className="px-3 py-1.5">{change(r) ?? <span className="text-muted">{t('بلا تغيير قيمة', 'No value changed')}</span>}</td>
                        <td className="pe-2"><button type="button" aria-expanded={open === r.id} aria-label={t(`تفاصيل ${r.id}`, `Details of ${r.id}`)} onClick={(e) => { e.stopPropagation(); setOpen(open === r.id ? null : r.id); }} className="grid size-9 place-items-center rounded-control text-muted hover:bg-line-soft"><Icon name="down" size={16} className={cx('transition-transform', open === r.id && 'rotate-180')} /></button></td>
                      </tr>
                      {open === r.id && <tr className="border-b border-line bg-blue-100/50"><td colSpan={5} className="py-3 ps-[calc(78px+15%+12px)] pe-5">{details(r)}</td></tr>}
                    </Fragment>
                  ))}
                </tbody>
              ))}
            </table>
          ) : days.map(([d, items]) => (
            <section key={d}>
              <h2 className="border-b border-line-soft bg-paper px-4 py-1.5 text-micro font-semibold text-muted">{dayName(d) && <span className="me-2 text-ink">{dayName(d)}</span>}{formatDay(d, lang)}</h2>
              <ul>{items.map((r) => (
                <li key={r.id} className={cx('border-b border-line-soft', open === r.id ? 'bg-blue-100/50' : r.fresh && 'bg-ok-bg/40')}>
                  <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full items-start gap-3 px-4 py-2.5 text-start text-small leading-snug">
                    {thumb(r)}
                    <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className="font-semibold">{p(r.what)}</span><span className="fig text-micro font-medium text-muted">{r.at.slice(11)}</span></span>
                      <span className="block truncate text-micro text-muted">{p(PEOPLE[r.who].name)}{r.target && <> · {p(r.target)}</>}</span>
                      {change(r) && <span className="mt-1 block text-micro">{change(r)}</span>}</span>
                  </button>
                  {open === r.id && <div className="px-4 pt-1 pb-4 ps-[49px]">{details(r)}</div>}
                </li>
              ))}</ul>
            </section>
          ))}
      </div>
    </>
  );
}

export function System({ view }: { view: 'settings' | 'audit' }) { return view === 'settings' ? <SettingsScreen /> : <AuditScreen />; }
