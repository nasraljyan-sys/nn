import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { coverPath } from '@/lib/campaigns/cover';
import { serverEnv } from '@/lib/env.server';
import { messages } from '@/lib/i18n/messages';
import type { Locale } from '@/lib/i18n/routing';
import type { Database } from '@/lib/supabase/database.types';
import { plainText, type MarketField, type OpenCard } from './market';

/**
 * The platform's open campaigns, as anybody may read them. `open_campaigns()` (migration 0032) answers
 * what a visitor may know and nothing more: no budget, no fee and no client's name (BR-8.3). It is
 * asked with the public key and without a session, so it is the same for everyone.
 *
 * The list is kept for half a minute in each server process, so that a page many people open does not
 * ask the database each time. When the database does not answer, the site stands without them.
 */
type Row = Database['public']['Functions']['open_campaigns']['Returns'][number];
const KEEP = 30_000;
const PATIENCE = 4000;

async function ask(code?: string): Promise<Row[]> {
  const env = serverEnv();
  const visitor = createClient<Database>(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await visitor.rpc('open_campaigns', code === undefined ? {} : { p_code: code }).abortSignal(AbortSignal.timeout(PATIENCE));
  if (error) throw new Error(error.message);
  return data;
}

let kept: { until: number; rows: Row[] } = { until: 0, rows: [] };
let asking: Promise<Row[]> | null = null;

/** All of them, the newest first. Two pages that ask together share one answer. */
async function openRows(): Promise<Row[]> {
  if (Date.now() < kept.until) return kept.rows;
  asking ??= ask()
    .catch((error: unknown) => {
      console.error('open campaigns not read', error instanceof Error ? error.message : 'unknown');
      return kept.rows; // the last ones known, rather than none
    })
    .then((rows) => {
      kept = { until: Date.now() + KEEP, rows };
      asking = null;
      return rows;
    });
  return asking;
}

/** The fields by their names in both languages: the agency writes a campaign's field in its own words. */
const fieldNames = new Map<string, MarketField>(
  (['ar', 'en'] as const).flatMap((lang) => Object.entries(messages[lang].home.fields).map(([field, name]) => [plainText(name), field as MarketField] as const)),
);

/** Exported for the test. A row as a page shows it, in one language. */
export function openCardOf(row: Row, locale: Locale): OpenCard {
  // The generated types call every column of a function non-null; these may be null.
  const titleEn = row.title_en as string | null;
  const category = (row.category as string | null)?.trim() || null;
  const field = category === null ? null : (fieldNames.get(plainText(category)) ?? null);
  const pays = { views: row.pricing_model !== 'fixed', clip: row.pricing_model !== 'cpm' };
  const cover = row.cover_file_id as string | null;
  return {
    kind: 'open',
    isDemo: row.is_demo,
    id: row.id,
    slug: row.code.toLowerCase(),
    title: (locale === 'en' && titleEn?.trim()) || row.title_ar,
    field,
    category: field === null ? category : null,
    platforms: row.platforms,
    rate: pays.views ? ((row.rate_per_1000 as number | null) ?? 0) : 0,
    fixed: pays.clip ? ((row.fixed_reward as number | null) ?? 0) : 0,
    minViews: row.min_views,
    excessOnly: row.min_views_mode === 'excess',
    left: row.budget_remaining_pct as number | null,
    cover: cover === null ? null : coverPath(cover),
    find: plainText([row.title_ar, titleEn ?? '', category ?? '', ...(field === null ? [] : [messages.ar.home.fields[field], messages.en.home.fields[field]])].join(' ')),
  };
}

export const openCampaigns = async (locale: Locale): Promise<OpenCard[]> => (await openRows()).map((row) => openCardOf(row, locale));

/** One of them by the end of its address, as it stands now. Null when it is not open, or never was. */
export async function openCampaign(slug: string, locale: Locale): Promise<OpenCard | null> {
  if (!/^cm-\d{4,12}$/.test(slug)) return null;
  const [row] = await ask(slug);
  return row ? openCardOf(row, locale) : null;
}

let checked: { until: number; ok: boolean } = { until: 0, ok: false };

/**
 * Whether the database answers a visitor now, for the health check. It asks for a campaign that cannot
 * exist, the shortest question there is, and at most every ten seconds: the address is open to anybody.
 */
export async function databaseAnswers(): Promise<boolean> {
  if (Date.now() < checked.until) return checked.ok;
  const ok = await ask('none').then(
    () => true,
    (error: unknown) => {
      console.error('the database does not answer', error instanceof Error ? error.message : 'unknown');
      return false;
    },
  );
  checked = { until: Date.now() + 10_000, ok };
  return ok;
}
