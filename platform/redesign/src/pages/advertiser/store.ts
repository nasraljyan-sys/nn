/**
 * What this advertiser's screens share: their campaigns, their opinions and an unfinished request.
 * Kept in memory only, so moving between screens feels continuous and a reload starts clean.
 */
import { useSyncExternalStore } from 'react';
import { campaigns, clips, duhaDaily, type Campaign, type Category, type Clip, type MediaKey, type Pair, type Platform } from '@/data/demo';

/* ── Campaigns ───────────────────────────────────────────────────────────── */
export interface Mine extends Omit<Campaign, 'media'> {
  /** null while the request has no source footage yet. */
  media: MediaKey | null;
  dates: 'set' | 'asked' | 'none';
  settledAt?: string;
  sentAt?: string;
}
const shared = (id: string): Mine => ({ ...campaigns.find((x) => x.id === id)!, dates: 'set' });
const blank = { client: { ar: 'قهوة الضحى', en: 'Duha Coffee' }, model: 'cpm', rate: 500, fixed: 0, minViews: 5000, clipCap: 100000, spent: 0, reserved: 0, views: 0, accepted: 0, submitted: 0, clippers: 0, brief: { ar: '', en: '' }, must: [], never: [], clipLength: { ar: '', en: '' } } as const;
export const DUHA = shared('duha');
export const SUMMER = shared('summer');
const own: Mine[] = [
  DUHA, SUMMER,
  { ...blank, must: [], never: [], id: 'eid', name: { ar: 'هدايا العيد', en: 'Eid gifts' }, category: 'food', media: 'p05', status: 'review', budget: 400000, platforms: ['instagram', 'tiktok'], startsAt: '2027-02-20', endsAt: '2027-03-15', dates: 'asked', sentAt: '2026-12-22' },
  { ...blank, must: [], never: [], id: 'winter', name: { ar: 'قائمة الشتاء', en: 'Winter menu' }, category: 'food', media: null, status: 'draft', budget: 300000, platforms: ['instagram'], startsAt: '2027-01-10', endsAt: '2027-02-10', dates: 'none' },
  { ...blank, must: [], never: [], id: 'khobar', name: { ar: 'افتتاح فرع الخبر', en: 'Khobar branch opening' }, category: 'food', media: 'p06', status: 'settled', budget: 250000, spent: 248000, views: 496000, accepted: 14, submitted: 19, clippers: 9, platforms: ['tiktok', 'instagram'], startsAt: '2026-10-01', endsAt: '2026-10-25', dates: 'set', settledAt: '2026-11-12' },
];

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
  summer: series([0, 0, 3, 6, 9, 14, 13, 18, 22, 26, 24, 21, 27, 31, 29, 25, 22, 28, 30, 26, 21, 19, 16, 11], SUMMER.views, [2026, 11, 1], 0.44),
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
export const CATEGORY_MEDIA: Record<Category, MediaKey> = { podcast: 'p01', food: 'coffee', sport: 'football', travel: 'desert', tech: 'phone' };

/* ── The store ───────────────────────────────────────────────────────────── */
export interface Opinion { v: 'like' | 'dislike'; reason?: string }
interface State {
  campaign: 'duha' | 'summer';
  opinions: Record<string, Opinion | undefined>;
  pauseAsked: string[];
  sent: Mine[];
  /** Clip filter carried over from another screen. */
  clipCampaign: 'all' | 'duha' | 'summer';
  report: string;
  form: Form; step: number; reached: number; draftOf: string | null; submitted: string | null;
}
let state: State = {
  campaign: 'duha',
  opinions: Object.fromEntries(myClips.filter((x) => x.opinion).map((x) => [x.id, { v: x.opinion! }])),
  pauseAsked: [], sent: [], clipCampaign: 'all', report: 'duha',
  form: emptyForm, step: 0, reached: 0, draftOf: null, submitted: null,
};
const subs = new Set<() => void>();
export const set = (patch: Partial<State>) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
export const get = () => state;
export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, get);

export const setOpinion = (id: string, o: Opinion | undefined) => set({ opinions: { ...state.opinions, [id]: o } });
export const startNew = () => { if (state.submitted || state.draftOf) set({ form: emptyForm, step: 0, reached: 0, draftOf: null, submitted: null }); };
export const openDraft = (en: boolean) => set({ form: winterForm(en), step: 0, reached: 0, draftOf: 'winter', submitted: null });
export function submitForm(budget: number, category: Category) {
  const f = state.form;
  const name: Pair = { ar: f.name.trim(), en: f.name.trim() };
  const made: Mine = { ...blank, must: [], never: [], id: `req-${state.sent.length + 1}`, name, category, media: CATEGORY_MEDIA[category], status: 'review', budget, rate: f.rate, platforms: f.platforms, startsAt: '2027-01-15', endsAt: '2027-02-15', dates: 'none', sentAt: '2026-12-24' };
  set({ sent: [made, ...state.sent], submitted: made.id });
}
/** Newest activity first. A finished draft leaves the list once it has been sent. */
export function mine(s: State): Mine[] {
  const draftSent = s.draftOf === 'winter' && s.submitted;
  return [...s.sent, ...own.filter((x) => !(draftSent && x.id === 'winter'))];
}
export const find = (id: string): Mine => own.find((x) => x.id === id) ?? DUHA;
