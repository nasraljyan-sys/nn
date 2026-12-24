/**
 * What this advertiser's screens share: their campaigns, their opinions and an unfinished request.
 * Kept in memory only, so moving between screens feels continuous and a reload starts clean.
 */
import { useSyncExternalStore } from 'react';
import { campaigns, clips, duhaDaily, duhaMore, LAST_READ, type Campaign, type Category, type Clip, type MediaKey, type Pair, type Platform } from '@/data/demo';

/* ── Campaigns ───────────────────────────────────────────────────────────── */
export interface Mine extends Omit<Campaign, 'media'> {
  /** null while the request has no source footage yet. */
  media: MediaKey | null;
  dates: 'set' | 'asked' | 'none';
  settledAt?: string;
  sentAt?: string;
  savedAt?: string;
  /** What this person wrote, for a draft or a request. It stays with the campaign so it can be reopened. */
  form?: Form;
}
export const TODAY = '2026-12-24';
const shared = (id: string): Mine => ({ ...campaigns.find((x) => x.id === id)!, dates: 'set' });
const more = (id: string): Campaign => duhaMore.find((x) => x.id === id)!;
const blank = { ...more('eid'), views: 0 };
export const DUHA = shared('duha');
export const SUMMER = shared('summer');
const own: Mine[] = [
  DUHA, SUMMER,
  { ...more('eid'), dates: 'asked', sentAt: '2026-12-22' },
  { ...more('khobar'), dates: 'set', settledAt: '2026-11-12' },
];
const winter: Mine = { ...more('winter'), media: null, dates: 'none', savedAt: '2026-12-20' };
/** The latest approved reading in a campaign. A settled one stopped being read before its settlement. */
export const lastRead = (x: Mine): string => (x.settledAt ? '2026-11-10T06:00' : LAST_READ);

export const myClips: Clip[] = clips.filter((x) => x.campaign === 'duha' || x.campaign === 'summer');
export const waiting: Clip[] = myClips.filter((x) => x.status === 'review');

export interface Day { day: string; tiktok: number; instagram: number; youtube: number }
const series = (shape: number[], total: number, from: [number, number, number], tiktok: number): Day[] => {
  const sum = shape.reduce((a, b) => a + b, 0);
  let left = total;
  return shape.map((s, i) => {
    const v = i === shape.length - 1 ? left : Math.round((total * s) / sum / 100) * 100;
    left -= v;
    const tk = Math.round((v * (tiktok + 0.05 * Math.sin(i / 2))) / 100) * 100;
    return { day: new Date(Date.UTC(from[0], from[1], from[2] + i)).toISOString().slice(0, 10), tiktok: tk, instagram: v - tk, youtube: 0 };
  });
};
export const daily: Record<string, Day[]> = {
  duha: duhaDaily,
  summer: series([0, 0, 3, 6, 9, 14, 13, 18, 22, 27, 24, 21, 29, 37, 34, 30, 28, 24, 25, 25, 21, 19, 16, 11], SUMMER.views, [2026, 11, 1], 0.44),
  khobar: series([4, 9, 15, 24, 31, 38, 42, 39, 35, 40, 44, 37, 31, 28, 33, 29, 24, 20, 17, 14, 12, 9, 7, 5, 3], 496000, [2026, 9, 1], 0.62),
};
export const PLATFORMS: Platform[] = ['tiktok', 'instagram', 'youtube'];
export const byPlatform = (id: string): Record<Platform, number> => (daily[id] ?? []).reduce((a, d) => ({ tiktok: a.tiktok + d.tiktok, instagram: a.instagram + d.instagram, youtube: a.youtube + d.youtube }), { tiktok: 0, instagram: 0, youtube: 0 });

/* ── New request ─────────────────────────────────────────────────────────── */
export interface Form {
  name: string; sourceKind: 'link' | 'file'; link: string; file: string; category: Category | ''; goal: string;
  region: 'sa' | 'gulf' | 'any'; audience: string; platforms: Platform[]; length: 'short' | 'mid' | 'long'; must: string;
  budget: string; rate: number; start: 'soon' | 'twoWeeks' | 'month';
}
export const emptyForm: Form = { name: '', sourceKind: 'link', link: '', file: '', category: '', goal: '', region: 'sa', audience: '', platforms: [], length: 'mid', must: '', budget: '', rate: 500, start: 'soon' };
const winterForm = (en: boolean): Form => ({
  ...emptyForm, name: en ? 'Winter menu' : 'قائمة الشتاء', category: 'food', platforms: ['instagram'], budget: '3,000', length: 'short',
  goal: en ? 'Know the four winter drinks and come in to try one.' : 'أن يعرف المشاهد مشروبات الشتاء الأربعة ويزور الفرع ليجرّب واحداً منها.',
});
const eidForm = (en: boolean): Form => ({
  ...emptyForm, name: en ? 'Eid gifts' : 'هدايا العيد', category: 'food', platforms: ['instagram', 'tiktok'], budget: '4,000', link: 'https://example.com/duha/eid-gifts',
  goal: en ? 'Know that the gift boxes can be ordered before Eid.' : 'أن يعرف المشاهد أن علب الهدايا تُطلب قبل العيد.',
  audience: en ? 'people who buy gifts for family' : 'من يشتري الهدايا لأهله',
});
/** What was written for a campaign: kept with it, or the demo's own text for the two that were there at the start. */
export const formOf = (x: Mine, en: boolean): Form | undefined => x.form ?? (x.id === 'winter' ? winterForm(en) : x.id === 'eid' ? eidForm(en) : undefined);
export const sourceOf = (f: Form) => (f.sourceKind === 'link' ? f.link : f.file).trim();
/** A draft can wait for its footage or only for sending. */
export const lacksSource = (x: Mine) => !(x.form && sourceOf(x.form));
export const CATEGORY_MEDIA: Record<Category, MediaKey> = { podcast: 'p01', food: 'coffee', sport: 'football', travel: 'desert', tech: 'phone' };

/* ── The store ───────────────────────────────────────────────────────────── */
export interface Opinion { v: 'like' | 'dislike'; reason?: string }
interface State {
  campaign: 'duha' | 'summer';
  opinions: Record<string, Opinion | undefined>;
  pauseAsked: string[];
  sent: Mine[];
  drafts: Mine[];
  /** Clip filter carried over from another screen. */
  clipCampaign: 'all' | 'duha' | 'summer';
  report: string;
  form: Form; step: number; reached: number; draftOf: string | null; submitted: string | null;
}
let state: State = {
  campaign: 'duha',
  opinions: Object.fromEntries(myClips.filter((x) => x.opinion).map((x) => [x.id, { v: x.opinion! }])),
  pauseAsked: [], sent: [], drafts: [winter], clipCampaign: 'all', report: 'duha',
  form: emptyForm, step: 0, reached: 0, draftOf: null, submitted: null,
};
const subs = new Set<() => void>();
export const set = (patch: Partial<State>) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
export const get = () => state;
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, get);

export const setOpinion = (id: string, o: Opinion | undefined) => set({ opinions: { ...state.opinions, [id]: o } });
export const startNew = () => { if (state.submitted || state.draftOf) set({ form: emptyForm, step: 0, reached: 0, draftOf: null, submitted: null }); };
/** Opening the draft that is already open keeps what was typed since the last save. */
export function openDraft(id: string, en: boolean) {
  if (state.draftOf === id && !state.submitted) return;
  const x = state.drafts.find((d) => d.id === id);
  if (x) set({ form: formOf(x, en) ?? emptyForm, step: 0, reached: 0, draftOf: id, submitted: null });
}
/** What a form says about its campaign, whether it is kept as a draft or sent. */
const rowOf = (f: Form, budget: number, old?: Mine): Mine => {
  const typed = f.name.trim();
  const name: Pair = old && (typed === old.name.ar || typed === old.name.en) ? old.name : typed ? { ar: typed, en: typed } : { ar: 'حملة بلا اسم', en: 'Unnamed campaign' };
  return { ...(old ?? blank), id: old?.id ?? '', name, category: f.category || (old ?? blank).category, media: f.category && sourceOf(f) ? CATEGORY_MEDIA[f.category] : null, budget, rate: f.rate, platforms: f.platforms, dates: 'none', form: f };
};
/** False when nothing was written yet, so an empty draft never appears in the list. */
export function saveDraft(budget: number): boolean {
  const { form: f, drafts, draftOf } = state;
  if (!draftOf && !(f.name.trim() || sourceOf(f) || f.category || f.goal.trim() || f.audience.trim() || f.must.trim() || f.platforms.length || f.budget.trim())) return false;
  const old = drafts.find((x) => x.id === draftOf);
  const id = old?.id ?? `draft-${drafts.reduce((n, x) => Math.max(n, Number(x.id.split('-')[1]) || 0), 0) + 1}`;
  const made: Mine = { ...rowOf(f, budget, old), id, status: 'draft', savedAt: TODAY };
  set({ drafts: old ? drafts.map((x) => (x === old ? made : x)) : [made, ...drafts], draftOf: id });
  return true;
}
/** A draft leaves the list once it has been sent. */
export function submitForm(budget: number) {
  const { form: f, drafts, draftOf, sent } = state;
  const made: Mine = { ...rowOf(f, budget, drafts.find((x) => x.id === draftOf)), id: `req-${sent.length + 1}`, status: 'review', startsAt: '2027-01-15', endsAt: '2027-02-15', sentAt: TODAY };
  set({ sent: [made, ...sent], drafts: drafts.filter((x) => x.id !== draftOf), submitted: made.id });
}
export const mine = (s: State): Mine[] => [...s.sent, ...s.drafts, ...own];
export const find = (id: string): Mine => own.find((x) => x.id === id) ?? DUHA;
