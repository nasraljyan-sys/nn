import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { changesOf, operationsOf, settingOf } from '@/lib/administration/narrow';
import { auditActions, auditGroups, auditHref, fixedSettings, limitNames, settingGroups, settingKeys } from '@/lib/administration/vocabulary';
import { reasonSaveInput, settingInput, settingValue } from '@/lib/validation/administration';

const migrations = join(process.cwd(), 'supabase/migrations');
const sql = readdirSync(migrations).map((name) => readFileSync(join(migrations, name), 'utf8')).join('\n');

describe('the words shared with the database', () => {
  it('every action written to the audit log has its words and its group', () => {
    const written = new Set([...sql.matchAll(/audit_write\(\s*'([a-z_]+\.[a-z_]+)'/g)].map((match) => match[1]!).filter((action) => !action.endsWith('_')));
    expect(written.size).toBeGreaterThan(50);
    expect([...written].filter((action) => !(auditActions as readonly string[]).includes(action))).toEqual([]);
    expect(auditActions.filter((action) => !(auditGroups as readonly string[]).includes(action.split('.')[0]!))).toEqual([]);
  });

  it('every setting is offered once, or said to be fixed', () => {
    const offered = Object.values(settingGroups).flat() as string[];
    expect([...offered].sort()).toEqual([...settingKeys].sort());
    const rules = sql.slice(sql.lastIndexOf('function internal.setting_rules()'));
    const editable = [...rules.slice(0, rules.indexOf('$$;')).matchAll(/\('([a-z_]+)',/g)].map((match) => match[1]!);
    expect(editable.sort()).toEqual([...settingKeys].sort());
    expect(Object.keys(fixedSettings).filter((key) => offered.includes(key))).toEqual([]);
    expect(new Set(limitNames).size).toBe(limitNames.length);
  });

  it('links an entry only to a record that has a page', () => {
    expect(auditHref('campaigns', 'x')).toBe('/admin/campaigns/x');
    expect(auditHref('settings', 'x')).toBeNull();
    expect(auditHref('clips', null)).toBeNull();
  });
});

describe('reading a setting from its form', () => {
  const read = (key: Parameters<typeof settingValue>[0], value: string, part = '', max = '', window = '') => settingValue(key, part, { value, max, window });

  it('takes each kind as the database keeps it, and Arabic digits too', () => {
    expect(read('hold_days', '٥')).toBe(5);
    expect(read('hold_days', '5.5')).toBeUndefined();
    expect(read('hold_days', '')).toBeUndefined();
    expect(read('hold_days', '-1')).toBeUndefined();
    expect(read('vat_rate', '15.25')).toBe(15.25);
    expect(read('vat_rate', '15.255')).toBeUndefined();
    expect(read('require_dual_control', 'false')).toBe(false);
    expect(read('require_dual_control', 'no')).toBeUndefined();
    expect(read('vat_base', '')).toBeNull();
    expect(read('fraud_thresholds', '', 'view_jump_pct')).toEqual({ view_jump_pct: null });
    expect(read('upload_limits_mb', '50', 'image')).toEqual({ image: 50 });
    expect(read('upload_limits_mb', '50')).toBeUndefined();
    expect(read('rate_limits', '', 'sign_in', '5', '15')).toEqual({ sign_in: { max: 5, window_minutes: 15 } });
    expect(read('rate_limits', '', 'sign_in', '5', '')).toBeUndefined();
  });

  it('refuses a key that is not offered, and says which field was wrong', () => {
    expect(settingInput.safeParse({ key: 'ledger_mode', value: 'real' }).success).toBe(false);
    const wrong = settingInput.safeParse({ key: 'hold_days', value: 'soon' });
    expect(wrong.error?.issues.map((issue) => issue.path)).toEqual([['value']]);
  });

  it('reads a decision reason', () => {
    expect(reasonSaveInput.parse({ code: 'r8', kind: 'reject', label_ar: 'سبب جديد', label_en: 'A new reason', active: 'on', sort: '120' })).toMatchObject({ code: 'R8', active: true, sort: 120 });
    expect(reasonSaveInput.safeParse({ code: 'RR8', kind: 'reject', label_ar: 'سبب', label_en: 'ok', sort: '1' }).error?.issues.map((issue) => issue.path[0])).toEqual(['code', 'label_en']);
  });
});

describe('what the readers answer', () => {
  it('leaves out a queue it does not know, and keeps the parts not meant for the role apart from empty ones', () => {
    const answer = operationsOf({ queues: [{ queue: 'clips', count: 2, since: null }, { queue: 'other', count: 1, since: null }], daily: null, running: [] });
    expect(answer).toEqual({ queues: [{ queue: 'clips', count: 2, since: null }], daily: null, running: [] });
  });

  it('shows of an entry what changed, and everything of one without a before', () => {
    expect(changesOf({ before: { status: 'approved', a: 1 }, after: { status: 'banned', a: 1, reason: 'x' } })).toEqual([
      { name: 'status', before: 'approved', after: 'banned' },
      { name: 'reason', before: null, after: 'x' },
    ]);
    expect(changesOf({ before: null, after: { a: 1, b: null } })).toEqual([{ name: 'a', before: null, after: '1' }]);
    // The setting's name stays although it is the same on both sides.
    expect(changesOf({ before: { key: 'hold_days', value: 3 }, after: { key: 'hold_days', value: 5 } })).toHaveLength(2);
  });

  it('reads a setting with its limits, or none where it cannot be changed', () => {
    expect(settingOf({ key: 'hold_days', value: 3, rule: { min: 0, max: 90 }, updated_at: null, updated_by_name: null })).toEqual({ key: 'hold_days', value: 3, rule: { min: 0, max: 90 }, updated_at: null, updated_by_name: null });
    expect(settingOf({ key: 'ledger_mode', value: 'simulated', rule: null })?.rule).toBeNull();
    expect(settingOf('x')).toBeNull();
  });
});
