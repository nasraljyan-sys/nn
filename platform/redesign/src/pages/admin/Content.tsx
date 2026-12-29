import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { BRAND, useApp, type Lang } from '@/app/state';
import { campaign, CATEGORY, clip, PLATFORM, title, type Category, type MediaKey, type Pair } from '@/data/demo';
import { actualCpm, formatAmount, formatCount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon, Mark, PlatformIcon } from '@/ui/icons';
import { Button, cx, Dialog, Field, IconButton, Input, Segmented, Select, Tag, toast } from '@/ui/kit';
import { ClipPlayer } from '@/video/player';
import { EmbedPlayer, parseClipUrl, type ExternalClip } from '@/video/sources';
import { Poster } from '@/video/viewer';
import { counted, FilterBar, Thumb, useMedia, type Forms } from './shared';
import { decide, useAdmin, type LiveCampaign, type World } from './store';
import { useFlip } from './Withdrawals';

/* ── What the public homepage would read. Proposed: none of these tables exist yet. ─────── */
interface LocalFile { url: string; name: string; size: number }
interface Item { id: string; media?: MediaKey; ext?: ExternalClip; file?: LocalFile; title: Pair; credit: string; category: Category; on: boolean }
interface Site { items: Item[]; head: Pair; cta: Pair; cta2: Pair; feat: string[]; stats: StatKey[] }
type StatKey = 'views' | 'accepted' | 'campaigns' | 'clippers' | 'cpm';

const fromClip = (id: string, on = true): Item => { const x = clip(id); return { id, media: x.media, title: title(x.media), credit: x.handle, category: campaign(x.campaign).category, on }; };
const PUBLISHED: Site = {
  items: [fromClip('c19'), fromClip('c17'), fromClip('c01'), fromClip('c21'), fromClip('c02'), fromClip('c22'), fromClip('c24'), fromClip('c03', false)],
  head: { ar: 'من حلقة واحدة إلى كل شاشة', en: 'One episode. Every screen.' },
  cta: { ar: 'ابدأ حملتك', en: 'Start a campaign' },
  cta2: { ar: 'انضم ككليبر', en: 'Join as a clipper' },
  feat: ['duha', 'league', 'dunes'],
  stats: ['views', 'accepted', 'campaigns'],
};
/** Kept outside the screen, so the published page and the draft survive moving between sections. */
let kept = { published: PUBLISHED, draft: PUBLISHED };
const sum = (w: World, f: (x: LiveCampaign) => number) => w.liveCampaigns.reduce((s, x) => s + f(x), 0);
/** Figures the system itself computes. An administrator picks from these; there is nowhere to type one. */
const STATS: Record<StatKey, { label: Pair; from: Pair; value: (w: World) => string; money?: boolean }> = {
  views: { label: { ar: 'مشاهدات معتمدة', en: 'Approved views' }, from: { ar: 'القراءات المعتمدة', en: 'Approved readings' }, value: (w) => formatCount(sum(w, (x) => x.views)) },
  accepted: { label: { ar: 'مقاطع مقبولة', en: 'Accepted clips' }, from: { ar: 'قرارات المراجعة', en: 'Review decisions' }, value: (w) => formatCount(sum(w, (x) => x.accepted)) },
  campaigns: { label: { ar: 'حملات نشطة', en: 'Active campaigns' }, from: { ar: 'حالات الحملات', en: 'Campaign states' }, value: (w) => formatCount(sum(w, (x) => Number(x.status === 'active'))) },
  clippers: { label: { ar: 'كليبرز معتمدون', en: 'Approved clippers' }, from: { ar: 'حسابات الكليبرز', en: 'Clipper accounts' }, value: (w) => formatCount(w.livePeople.filter((x) => x.status === 'approved').length) },
  cpm: { label: { ar: 'تكلفة الألف الفعلية', en: 'Actual cost per 1,000' }, from: { ar: 'الدفتر المالي، محاكاة', en: 'The ledger, simulated' }, value: (w) => formatAmount(actualCpm(sum(w, (x) => x.spent), sum(w, (x) => x.views))), money: true },
};
const MAX = 3;

/* ── What changed between the published page and the draft ───────────────────────────────── */
interface Change { key: string; what: Pair; before?: string; after?: string; media?: MediaKey }
function changes(a: Site, b: Site, lang: Lang): Change[] {
  const out: Change[] = [];
  const was = new Map(a.items.map((x) => [x.id, x]));
  const name = (x: Item) => x.title[lang];
  const common = (l: Item[], o: Item[]) => l.filter((x) => o.some((y) => y.id === x.id)).map((x) => x.id).join();
  if (common(a.items, b.items) !== common(b.items, a.items)) {
    const top = b.items.find((x, i) => a.items[i]?.id !== x.id)!;
    out.push({ key: 'order', what: { ar: 'تغيّر ترتيب المقاطع', en: 'Clips reordered' }, after: lang === 'ar' ? `في الموضع ${b.items.indexOf(top) + 1}: ${name(top)}` : `Position ${b.items.indexOf(top) + 1}: ${name(top)}`, media: top.media });
  }
  b.items.forEach((x) => {
    const o = was.get(x.id);
    if (!o) { out.push({ key: `${x.id}+`, what: { ar: 'أُضيف مقطع', en: 'Clip added' }, after: name(x), media: x.media }); return; }
    if (o.on !== x.on) out.push({ key: `${x.id}on`, what: x.on ? { ar: 'ظهر مقطع', en: 'Clip shown' } : { ar: 'أُخفي مقطع', en: 'Clip hidden' }, after: name(x), media: x.media });
    (['ar', 'en'] as const).forEach((l) => { if (o.title[l] !== x.title[l]) out.push({ key: `${x.id}${l}`, what: l === 'ar' ? { ar: 'العنوان بالعربية', en: 'Title in Arabic' } : { ar: 'العنوان بالإنجليزية', en: 'Title in English' }, before: o.title[l], after: x.title[l], media: x.media }); });
    if (o.credit !== x.credit) out.push({ key: `${x.id}c`, what: { ar: 'مصدر المقطع', en: 'Source credit' }, before: o.credit, after: x.credit, media: x.media });
    if (o.category !== x.category) out.push({ key: `${x.id}k`, what: { ar: 'تصنيف المقطع', en: 'Clip category' }, before: CATEGORY[o.category][lang], after: CATEGORY[x.category][lang], media: x.media });
  });
  a.items.forEach((x) => { if (!b.items.some((y) => y.id === x.id)) out.push({ key: `${x.id}-`, what: { ar: 'أُزيل مقطع', en: 'Clip removed' }, before: name(x), media: x.media }); });
  const words: [keyof Pick<Site, 'head' | 'cta' | 'cta2'>, Pair][] = [['head', { ar: 'العنوان الرئيسي', en: 'Headline' }], ['cta', { ar: 'الزر الأول', en: 'First button' }], ['cta2', { ar: 'الزر الثاني', en: 'Second button' }]];
  words.forEach(([k, w]) => (['ar', 'en'] as const).forEach((l) => { if (a[k][l] !== b[k][l]) out.push({ key: k + l, what: { ar: `${w.ar} (${l === 'ar' ? 'عربي' : 'إنجليزي'})`, en: `${w.en} (${l === 'ar' ? 'Arabic' : 'English'})` }, before: a[k][l], after: b[k][l] }); }));
  const sep = lang === 'ar' ? '، ' : ', ';
  if (a.feat.join() !== b.feat.join()) out.push({ key: 'feat', what: { ar: 'الحملات المميزة', en: 'Featured campaigns' }, before: a.feat.map((x) => campaign(x).name[lang]).join(sep), after: b.feat.map((x) => campaign(x).name[lang]).join(sep) || '—' });
  if (a.stats.join() !== b.stats.join()) out.push({ key: 'stats', what: { ar: 'أرقام الموقع', en: 'Homepage figures' }, before: a.stats.map((x) => STATS[x].label[lang]).join(sep), after: b.stats.map((x) => STATS[x].label[lang]).join(sep) || '—' });
  return out;
}
const CHANGES_N: Forms = { one: 'تغيير واحد لم يُنشر', two: 'تغييران لم يُنشرا', few: 'تغييرات لم تُنشر', many: 'تغييراً لم يُنشر', other: 'تغيير لم يُنشر', en: ['unpublished change', 'unpublished changes'] };

type Part = 'clips' | 'words' | 'campaigns' | 'figures';
export function Content() {
  const { t, lang } = useApp();
  const wide = useMedia('(min-width: 1024px)');
  const two = useMedia('(min-width: 768px)');
  const [published, setPublished] = useState(kept.published);
  const [draft, setDraft] = useState(kept.draft);
  useEffect(() => { kept = { published, draft }; }, [published, draft]);
  const [part, setPart] = useState<Part>('clips');
  const [focus, setFocus] = useState('c01');
  const [view, setView] = useState<'draft' | 'live'>('draft');
  const [siteLang, setSiteLang] = useState<Lang>(lang);
  const [adding, setAdding] = useState(false);
  const [review, setReview] = useState(false);
  const diff = useMemo(() => changes(published, draft, lang), [published, draft, lang]);
  const edit = (v: Partial<Site>) => { setDraft((d) => ({ ...d, ...v })); setView('draft'); };
  const publish = () => {
    const CHANGE: Forms = { one: 'تغيير واحد', two: 'تغييران', few: 'تغييرات', many: 'تغييراً', other: 'تغيير', en: ['change', 'changes'] };
    const list = (l: Lang) => changes(published, draft, l).map((d) => d.what[l]).slice(0, 4).join(l === 'ar' ? '، ' : ', ');
    decide({ kind: 'content', what: { ar: 'نُشرت واجهة الموقع', en: 'Homepage published' }, line: { ar: 'نشرتَ واجهة الموقع', en: 'You published the homepage' }, target: { ar: counted(diff.length, CHANGE, 'ar'), en: counted(diff.length, CHANGE, 'en') }, reason: { ar: list('ar'), en: list('en') } });
    setPublished(draft); setReview(false);
    toast(t('صارت المسودة هي المنشورة هنا (معاينة: لا يتغيّر الموقع)', 'The draft is now the published one here (preview: the site does not change)'));
  };
  const status = diff.length ? <span className="font-semibold text-ink">{counted(diff.length, CHANGES_N, lang)}</span> : <span className="inline-flex items-center gap-1.5 text-ok-fg"><Icon name="check" size={15} />{t('المنشور مطابق للمسودة', 'The draft is published')}</span>;
  const actions = <><Button v="secondary" disabled={!diff.length} onClick={() => setReview(true)}>{t('عاين التغييرات', 'Preview the changes')}</Button><Button disabled={!diff.length} onClick={() => setReview(true)} className="max-lg:flex-1">{t('انشر', 'Publish')}</Button></>;

  const versions = <Segmented label={t('النسخة المعروضة', 'Version shown')} value={view} onChange={setView} options={[{ v: 'draft', label: t('المسودة', 'Draft') }, { v: 'live', label: t('المنشور', 'Published') }]} />;

  return (
    <>
      <ScreenHead title={t('واجهة الموقع', 'Site content')} lead={<span className="flex items-start gap-2 text-wait-fg"><Icon name="info" size={16} className="mt-1" /><span><strong className="font-semibold">{t('مقترح يحتاج موافقتك: جداول وتخزين جديدة.', 'Proposed, needs your approval: new tables and storage.')}</strong> {t('ما تغيّره هنا لا يصل إلى الموقع.', 'What you change here does not reach the site.')}</span></span>}
        actions={wide ? <div className="flex items-center gap-2"><span role="status" className="me-2 text-small">{status}</span>{actions}</div> : undefined} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0">
          <FilterBar<Part> className="mb-3" label={t('أجزاء الصفحة', 'Parts of the page')} value={part} onChange={setPart}
            options={[{ v: 'clips', label: t('المقاطع', 'Clips'), count: draft.items.length }, { v: 'words', label: t('العنوان والأزرار', 'Headline and buttons') }, { v: 'campaigns', label: t('الحملات المميزة', 'Featured campaigns'), count: draft.feat.length }, { v: 'figures', label: t('الأرقام', 'Figures'), count: draft.stats.length }]}
            end={part === 'clips' ? <Button s="sm" v="secondary" icon="plus" onClick={() => setAdding(true)} className="max-md:h-11 max-md:w-full">{t('أضف مقطعاً', 'Add a clip')}</Button> : undefined} />
          {part === 'clips' && <Clips items={draft.items} focus={focus} onFocus={setFocus} onChange={(items) => edit({ items })} />}
          {part === 'words' && <Words site={draft} onChange={edit} onLang={setSiteLang} />}
          {part === 'campaigns' && <Featured feat={draft.feat} onChange={(feat) => edit({ feat })} />}
          {part === 'figures' && <Figures stats={draft.stats} onChange={(stats) => edit({ stats })} />}
        </div>

        {wide && (
          <aside aria-label={t('معاينة الصفحة الرئيسية', 'Homepage preview')} className="sticky top-[calc(var(--bar)+20px)]">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              {versions}
              <LangSwitch value={siteLang} onChange={setSiteLang} />
            </div>
            <Phone className="h-[calc(100svh-var(--bar)-190px)] min-h-[480px] max-h-[690px]"><MiniSite site={view === 'draft' ? draft : published} lang={siteLang} focus={focus} part={part} /></Phone>
          </aside>
        )}
      </div>

      {!wide && <div className="sticky bottom-15 z-30 -mx-4 mt-5 grid gap-2 border-t border-line bg-surface px-4 py-3 md:-mx-6 md:px-6">{diff.length > 0 ? <><p role="status" className="text-micro">{status}</p><div className="flex gap-2">{actions}</div></> : <Button v="secondary" icon="eye" onClick={() => setReview(true)}>{t('عاين الصفحة', 'Preview the page')}</Button>}</div>}
      <AddClip open={adding} onClose={() => setAdding(false)} onAdd={(x) => { edit({ items: [x, ...draft.items] }); setFocus(x.id); setAdding(false); toast(t('أُضيف المقطع إلى المسودة، في أول القائمة', 'Clip added to the draft, first in the list')); }} />
      <Dialog open={review} onClose={() => setReview(false)} title={diff.length ? t('قبل النشر', 'Before publishing') : t('معاينة الصفحة الرئيسية', 'Homepage preview')} wide={two} footer={diff.length === 0 ? undefined : <><Button v="ghost" onClick={() => { setDraft(published); setReview(false); toast(t('عادت المسودة إلى المنشور', 'The draft is back to the published page')); }} className="me-auto">{t('تجاهل المسودة', 'Discard the draft')}</Button><Button v="secondary" onClick={() => setReview(false)} className="max-md:hidden">{t('أكمل التعديل', 'Keep editing')}</Button><Button onClick={publish}>{t('انشر التغييرات', 'Publish the changes')}</Button></>}>
        <div className={cx('grid grid-cols-1 gap-6', diff.length > 0 && 'md:grid-cols-[minmax(0,1fr)_auto]')}>
          {diff.length > 0 && <div className="min-w-0">
            <h3 className="mb-1 text-small font-semibold">{counted(diff.length, CHANGES_N, lang)}</h3>
            <ul className="divide-y divide-line-soft">{diff.map((d) => (
              <li key={d.key} className="flex items-start gap-3 py-2.5 text-small leading-snug">
                {d.media ? <Thumb media={d.media} className="h-11 w-[25px] !rounded-[4px]" /> : <span className="grid h-11 w-[25px] place-items-center text-muted"><Icon name="edit" size={16} /></span>}
                <span className="min-w-0"><span className="block font-semibold">{d.what[lang]}</span>{d.before !== undefined && <span className="block text-muted line-through decoration-muted/50">{d.before}</span>}{d.after !== undefined && <span className="block">{d.after}</span>}</span>
              </li>))}</ul>
          </div>}
          <div className="flex justify-center gap-4 max-md:order-first">
            {two && diff.length > 0
              ? ([['live', t('المنشور', 'Published'), published], ['draft', t('المسودة', 'Draft'), draft]] as const).map(([k, label, s]) => <figure key={k} className="w-[224px] min-w-0"><Phone className="h-[430px]"><MiniSite site={s} lang={siteLang} focus={focus} part={part} still /></Phone><figcaption className="mt-2 text-center text-micro font-semibold text-muted">{label}</figcaption></figure>)
              : <div className="grid w-[272px] max-w-full grid-cols-1 gap-3">
                  <div className="flex items-center justify-between gap-2">{diff.length > 0 && versions}<LangSwitch value={siteLang} onChange={setSiteLang} /></div>
                  <Phone className="h-[min(520px,58svh)]"><MiniSite site={view === 'draft' ? draft : published} lang={siteLang} focus={focus} part={part} /></Phone>
                </div>}
          </div>
        </div>
      </Dialog>
    </>
  );
}
function LangSwitch({ value, onChange }: { value: Lang; onChange: (l: Lang) => void }) {
  const { t } = useApp();
  return <Segmented<Lang> label={t('لغة المعاينة', 'Preview language')} value={value} onChange={onChange} options={[{ v: 'ar', label: 'ع' }, { v: 'en', label: 'EN' }]} className="[&_button]:px-2.5" />;
}

/* ── Clips: order, visibility, words ─────────────────────────────────────────────────────── */
function Clips({ items, focus, onFocus, onChange }: { items: Item[]; focus: string; onFocus: (id: string) => void; onChange: (v: Item[]) => void }) {
  const { t, p, motion } = useApp();
  const list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  useFlip(list, items.map((x) => x.id).join(), motion === 'full');
  const latest = useRef(items);
  useEffect(() => { latest.current = items; });
  const move = (id: string, to: number) => {
    const from = latest.current.findIndex((x) => x.id === id);
    const at = Math.max(0, Math.min(items.length - 1, to));
    if (from === at) return;
    const next = [...latest.current];
    next.splice(at, 0, ...next.splice(from, 1));
    latest.current = next;
    onChange(next); onFocus(id);
    setSaid(t(`${next[at]!.title.ar}: الموضع ${at + 1} من ${next.length}`, `${next[at]!.title.en}: position ${at + 1} of ${next.length}`));
  };
  const patch = (id: string, v: Partial<Item>) => { onChange(items.map((x) => (x.id === id ? { ...x, ...v } : x))); onFocus(id); };
  // Row positions come from layout, not from the moving picture, so the glide never confuses the drag.
  const over = (e: PointerEvent, id: string) => {
    const ul = list.current;
    if (!ul || drag !== id) return;
    const y = e.clientY - ul.getBoundingClientRect().top;
    const rows = [...ul.children] as HTMLElement[];
    const at = rows.findIndex((r) => y < r.offsetTop + r.offsetHeight);
    move(id, at < 0 ? rows.length - 1 : at);
  };
  const keys = (e: KeyboardEvent, id: string, i: number) => {
    const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (d) { e.preventDefault(); move(id, i + d); }
  };
  return (
    <>
      <ul ref={list} aria-label={t('مقاطع الصفحة الرئيسية بترتيب ظهورها', 'Homepage clips in the order they appear')} className="relative overflow-hidden rounded-card bg-surface ring-1 ring-line">
        {items.map((x, i) => (
          <li key={x.id} data-flip={x.id} className={cx('relative border-b border-line-soft bg-surface last:border-b-0', drag === x.id && 'z-10 bg-blue-100! shadow-float', focus === x.id && drag !== x.id && 'before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-blue-600')}>
            <div className="flex items-center gap-2 py-1.5 ps-1.5 pe-2 md:gap-3 md:pe-3">
              <button type="button" aria-label={t(`رتّب: ${x.title.ar}. اسحب، أو استخدم السهمين للأعلى والأسفل.`, `Reorder: ${x.title.en}. Drag, or use the up and down arrow keys.`)} onKeyDown={(e) => keys(e, x.id, i)}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(x.id); setOpen(null); onFocus(x.id); }} onPointerMove={(e) => over(e, x.id)} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}
                className={cx('grid h-11 w-8 shrink-0 touch-none place-items-center rounded-control text-muted hover:bg-line-soft md:w-9', drag === x.id ? 'cursor-grabbing' : 'cursor-grab')}><Icon name="drag" size={18} /></button>
              <span aria-hidden="true" className="fig hidden w-4 text-center text-small text-muted md:block">{i + 1}</span>
              <button type="button" onClick={() => onFocus(x.id)} aria-pressed={focus === x.id} className={cx('flex min-w-0 flex-1 items-center gap-3 rounded-[6px] text-start leading-snug', !x.on && 'text-muted')}>
                <Still x={x} className={cx('h-[50px] w-7 shrink-0 rounded-[5px]', !x.on && 'opacity-45 grayscale')} />
                <span className="min-w-0"><span className="block truncate text-small font-semibold">{p(x.title)}</span><span className="flex gap-1 text-micro text-muted"><span className="shrink-0">{p(CATEGORY[x.category])} ·</span><bdi dir="ltr" className="min-w-0 truncate">{x.credit}</bdi>{!x.on && <span className="shrink-0">· {t('مخفي', 'Hidden')}</span>}</span></span>
              </button>
              <span className="hidden md:flex">
                <IconButton icon="chevron" size={16} label={t(`ارفع: ${x.title.ar}`, `Move up: ${x.title.en}`)} disabled={i === 0} onClick={() => move(x.id, i - 1)} className="!size-9 text-muted disabled:opacity-30 [&_svg]:-rotate-90 [&_svg]:rtl:[transform:none]" />
                <IconButton icon="chevron" size={16} label={t(`أنزل: ${x.title.ar}`, `Move down: ${x.title.en}`)} disabled={i === items.length - 1} onClick={() => move(x.id, i + 1)} className="!size-9 text-muted disabled:opacity-30 [&_svg]:rotate-90 [&_svg]:rtl:[transform:none]" />
              </span>
              <Switch on={x.on} label={t(`إظهار: ${x.title.ar}`, `Show: ${x.title.en}`)} onChange={(on) => patch(x.id, { on })} />
              <IconButton icon={open === x.id ? 'x' : 'edit'} size={17} label={open === x.id ? t('أغلق التعديل', 'Close the edit') : t(`عدّل: ${x.title.ar}`, `Edit: ${x.title.en}`)} aria-expanded={open === x.id} onClick={() => { setOpen(open === x.id ? null : x.id); onFocus(x.id); }} className="text-muted md:!size-9" />
            </div>
            {open === x.id && (
              <div className={cx('grid gap-3 border-t border-line-soft bg-paper px-4 py-3.5 sm:grid-cols-2 md:ps-[68px]', motion === 'full' && 'animate-fade')}>
                <Field label={t('العنوان بالعربية', 'Title in Arabic')}>{(ids) => <Input {...ids} dir="rtl" lang="ar" value={x.title.ar} maxLength={60} onChange={(e) => patch(x.id, { title: { ...x.title, ar: e.target.value } })} />}</Field>
                <Field label={t('العنوان بالإنجليزية', 'Title in English')}>{(ids) => <Input {...ids} dir="ltr" lang="en" value={x.title.en} maxLength={60} onChange={(e) => patch(x.id, { title: { ...x.title, en: e.target.value } })} />}</Field>
                <Field label={t('التصنيف', 'Category')}>{(ids) => <Select {...ids} value={x.category} onChange={(e) => patch(x.id, { category: e.target.value as Category })}>{(Object.keys(CATEGORY) as Category[]).map((k) => <option key={k} value={k}>{p(CATEGORY[k])}</option>)}</Select>}</Field>
                <Field label={t('مصدر المقطع', 'Source credit')}>{(ids) => <Input {...ids} dir="ltr" value={x.credit} maxLength={60} onChange={(e) => patch(x.id, { credit: e.target.value })} className="rtl:text-right" />}</Field>
                <div className="flex flex-wrap gap-2 sm:col-span-2">
                  <span className="flex gap-2 md:hidden"><Button v="secondary" s="sm" disabled={i === 0} onClick={() => move(x.id, i - 1)}>{t('ارفعه', 'Move up')}</Button><Button v="secondary" s="sm" disabled={i === items.length - 1} onClick={() => move(x.id, i + 1)}>{t('أنزله', 'Move down')}</Button></span>
                  <Button v="danger" s="sm" className="ms-auto" onClick={() => { onChange(items.filter((y) => y.id !== x.id)); setOpen(null); }}>{t('أزل من الصفحة', 'Remove from the page')}</Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="sr-only">{said}</p>
    </>
  );
}
function Still({ x, className = '' }: { x: Item; className?: string }) {
  return (
    <span aria-hidden="true" className={cx('relative block overflow-hidden bg-ink text-surface', className)}>
      {x.media ? <Poster media={x.media} /> : x.file ? <video src={`${x.file.url}#t=0.1`} muted playsInline preload="metadata" className="absolute inset-0 size-full object-cover" /> : x.ext && <span className="absolute inset-0 grid place-items-center"><PlatformIcon name={x.ext.platform} size={14} /></span>}
    </span>
  );
}
function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} title={label} onClick={() => onChange(!on)} className="grid h-11 w-12 shrink-0 place-items-center rounded-control">
      <span className={cx('flex h-6 w-10 items-center rounded-full p-0.5 transition-colors duration-150', on ? 'bg-blue-600' : 'bg-muted/55')}><span className={cx('size-5 rounded-full bg-surface transition-transform duration-150', on && 'translate-x-4 rtl:-translate-x-4')} /></span>
    </button>
  );
}

/* ── Headline and buttons ────────────────────────────────────────────────────────────────── */
function Words({ site, onChange, onLang }: { site: Site; onChange: (v: Partial<Site>) => void; onLang: (l: Lang) => void }) {
  const { t } = useApp();
  const parts = [['head', t('العنوان الرئيسي', 'Headline'), 48], ['cta', t('الزر الأول، للمعلن', 'First button, for advertisers'), 22], ['cta2', t('الزر الثاني، للكليبر', 'Second button, for clippers'), 22]] as const;
  return (
    <div className="divide-y divide-line-soft rounded-card bg-surface ring-1 ring-line">
      {parts.map(([k, label, max]) => (
        <fieldset key={k} className="px-4 py-4 md:px-5"><legend className="float-start mb-3 w-full text-small font-semibold">{label}</legend>
          <div className="clear-both grid gap-3 sm:grid-cols-2">
            {(['ar', 'en'] as const).map((l) => (
              <Field key={l} label={l === 'ar' ? t('بالعربية', 'In Arabic') : t('بالإنجليزية', 'In English')} hint={<span className="fig font-medium">{site[k][l].length} / {max}</span>} error={!site[k][l].trim() ? t('لا يُترك فارغاً.', 'It cannot be empty.') : undefined}>
                {(ids) => <Input {...ids} dir={l === 'ar' ? 'rtl' : 'ltr'} lang={l} maxLength={max} value={site[k][l]} onFocus={() => onLang(l)} onChange={(e) => onChange({ [k]: { ...site[k], [l]: e.target.value } })} className={k === 'head' ? 'font-display !text-[18px] font-extrabold' : ''} />}
              </Field>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

/* ── Featured campaigns and figures: chosen, never typed ─────────────────────────────────── */
function Pick({ on, full, onToggle, children }: { on: boolean; full: boolean; onToggle: () => void; children: ReactNode }) {
  return <label className={cx('flex items-center gap-3.5 px-4 py-2 text-small leading-snug md:px-5', full && !on ? 'cursor-not-allowed text-muted' : 'cursor-pointer hover:bg-paper')}><input type="checkbox" checked={on} disabled={full && !on} onChange={onToggle} className="size-[18px] shrink-0 accent-blue-600" />{children}</label>;
}
const flip = <V extends string>(l: V[], v: V) => (l.includes(v) ? l.filter((x) => x !== v) : l.length < MAX ? [...l, v] : l);
function Note({ n, children }: { n: number; children: ReactNode }) {
  const { t } = useApp();
  return <p className="flex items-center justify-between gap-3 border-b border-line-soft px-4 py-2.5 text-micro text-muted md:px-5"><span>{children}</span><span role="status" className="whitespace-nowrap">{t('اخترت', 'Chosen')} <span className="fig font-medium text-ink">{n} / {MAX}</span></span></p>;
}
function Featured({ feat, onChange }: { feat: string[]; onChange: (v: string[]) => void }) {
  const { t, p } = useApp();
  const live = useAdmin().liveCampaigns.filter((x) => x.status === 'active' || feat.includes(x.id));
  return (
    <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
      <Note n={feat.length}>{t('الحملات النشطة فقط. ترتيبها بحسب اختيارك.', 'Active campaigns only, in the order you choose them.')}</Note>
      <ul className="divide-y divide-line-soft">{live.map((x) => (
        <li key={x.id}><Pick on={feat.includes(x.id)} full={feat.length >= MAX} onToggle={() => onChange(flip(feat, x.id))}>
          <Thumb media={x.media} className="h-[50px] w-7 !rounded-[5px]" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p(x.name)}</span><span className="block truncate text-micro text-muted">{x.status === 'active' ? <>{p(x.client)} · {p(CATEGORY[x.category])}</> : t('متوقفة الآن، فلا تظهر في الموقع', 'Paused now, so the site does not show it')}</span></span>
          {feat.includes(x.id) && <Tag className="text-blue-700">{t(`الموضع ${feat.indexOf(x.id) + 1}`, `Position ${feat.indexOf(x.id) + 1}`)}</Tag>}
        </Pick></li>))}</ul>
    </div>
  );
}
function Figures({ stats, onChange }: { stats: StatKey[]; onChange: (v: StatKey[]) => void }) {
  const { t, p } = useApp();
  const world = useAdmin();
  return (
    <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
      <Note n={stats.length}>{t('أرقام يحسبها النظام من سجلاته. لا يُكتب رقم باليد.', 'Figures the system works out from its records. None can be typed.')}</Note>
      <ul className="divide-y divide-line-soft">{(Object.keys(STATS) as StatKey[]).map((k) => (
        <li key={k}><Pick on={stats.includes(k)} full={stats.length >= MAX} onToggle={() => onChange(flip(stats, k))}>
          <span className="min-w-0 flex-1"><span className="block font-semibold">{p(STATS[k].label)}</span><span className="flex items-center gap-1.5 text-micro text-muted"><Icon name="shield" size={13} />{p(STATS[k].from)}</span></span>
          <span className="inline-flex items-baseline gap-1.5"><span className="fig text-[18px]">{STATS[k].value(world)}</span>{STATS[k].money && <span className="text-micro text-muted">{t('ر.س', 'SAR')}</span>}</span>
        </Pick></li>))}</ul>
      <p className="border-t border-line-soft px-4 py-2.5 text-micro text-muted md:px-5">{t('هذه بيانات تجريبية، فلا تُنشر على موقع حقيقي. تظهر الأرقام الحقيقية بعد تسوية أول حملة فعلية.', 'These are demo data and would not go on a real site. Real figures appear once a real campaign is settled.')}</p>
    </div>
  );
}

/* ── The page itself, small. It redraws with every keystroke. ───────────────────────────── */
function Phone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-[30px] bg-ink p-2 shadow-clip', className)}><div className="h-full overflow-hidden rounded-[23px] bg-surface">{children}</div></div>;
}
function MiniSite({ site, lang, focus, part, still = false }: { site: Site; lang: Lang; focus: string; part: Part; still?: boolean }) {
  const { t, motion } = useApp();
  const world = useAdmin();
  const L = (x: Pair) => x[lang];
  const feat = world.liveCampaigns.filter((x) => x.status === 'active' && site.feat.includes(x.id)).sort((a, b) => site.feat.indexOf(a.id) - site.feat.indexOf(b.id));
  const shown = site.items.filter((x) => x.on);
  // A hidden clip hands the middle of the strip to its nearest visible neighbour.
  const here = site.items.findIndex((x) => x.id === focus);
  const at = Math.max(0, Math.min(shown.length - 1, site.items.slice(0, Math.max(0, here)).filter((x) => x.on).length));
  const rail = useRef<HTMLUListElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const smooth = motion === 'full' && !still ? 'smooth' : 'auto';
  const order = shown.map((x) => x.id).join();
  useLayoutEffect(() => {
    const el = rail.current, li = el?.children[at];
    if (!el || !li) return;
    const a = el.getBoundingClientRect(), b = li.getBoundingClientRect();
    el.scrollBy({ left: b.left + b.width / 2 - a.left - a.width / 2, behavior: smooth });
  }, [at, order, lang, smooth]);
  useEffect(() => {
    const el = page.current, target = el?.querySelector<HTMLElement>(`[data-part="${part}"]`);
    if (el && target) el.scrollTo({ top: part === 'clips' || part === 'words' ? 0 : Math.max(0, target.offsetTop - 180), behavior: smooth });
  }, [part, smooth]);
  const cur = shown[at];
  const cats = [...new Set(shown.map((x) => x.category))];
  return (
    <div ref={page} dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} tabIndex={0} role="group" aria-label={t('الصفحة الرئيسية مصغّرة', 'The homepage, small')} className="no-scrollbar relative h-full overflow-y-auto rounded-[23px]">
      <div data-part="words" className="on-dark bg-blue-600 px-4 pt-4 pb-5 text-surface">
        <p className="flex items-center gap-2 font-display text-[17px] font-black"><Mark size={20} onBlue />{L(BRAND)}</p>
        <p className={cx('font-display leading-[1.12] font-black text-balance', still ? 'mt-4 text-[22px]' : 'mt-6 text-[29px]')}>{L(site.head) || '…'}</p>
        <p className="mt-4 flex flex-wrap gap-1.5 text-[12px] font-semibold"><span className="rounded-[8px] bg-surface px-3 py-2 text-blue-700">{L(site.cta) || '…'}</span><span className="rounded-[8px] px-3 py-2 ring-1 ring-surface/55 ring-inset">{L(site.cta2) || '…'}</span></p>
      </div>
      <div data-part="clips" className="pt-4 pb-3">
        <p className="no-scrollbar flex gap-1 overflow-hidden px-3 text-[10.5px] font-semibold"><span className="shrink-0 rounded-[6px] bg-ink px-2 py-1 text-surface">{lang === 'ar' ? 'الكل' : 'All'}</span>{cats.map((k) => <span key={k} className="shrink-0 rounded-[6px] px-2 py-1 whitespace-nowrap text-muted ring-1 ring-line ring-inset">{L(CATEGORY[k])}</span>)}</p>
        <ul ref={rail} className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto py-1 [--w:42%]" tabIndex={0} aria-label={t('شريط المقاطع', 'Clip strip')}>
          {shown.map((x, i) => (
            <li key={x.id} className={cx('w-(--w) shrink-0 transition-[transform,opacity] duration-300 ease-out-soft first:ms-[calc(50%-var(--w)/2)] last:me-[calc(50%-var(--w)/2)]', i === at ? 'scale-100' : 'scale-[0.88] opacity-60')}>
              {i === at && x.media && !still ? <ClipPlayer media={x.media} label={L(x.title)} controls={false} rounded="rounded-[12px]" className="aspect-[9/16] w-full [&>button>span]:size-10 [&>button>span>svg]:size-5" /> : <Still x={x} className="aspect-[9/16] w-full rounded-[12px]" />}
            </li>
          ))}
        </ul>
        {cur ? <p className="mt-2 px-4 text-center leading-snug"><span className="block font-display text-[16px] font-extrabold">{L(cur.title)}</span><bdi dir="ltr" className="text-[11px] text-muted">{cur.credit}</bdi></p> : <p className="px-4 py-10 text-center text-micro text-muted">{t('لا مقاطع ظاهرة.', 'No clips are shown.')}</p>}
      </div>
      {feat.length > 0 && <div data-part="campaigns" className="border-t border-line-soft px-4 py-3">
        <p className="mb-2 font-display text-[15px] font-extrabold">{lang === 'ar' ? 'حملات مفتوحة' : 'Open campaigns'}</p>
        <ul className="grid gap-2">{feat.map((c) => <li key={c.id} className="flex items-center gap-2.5 text-[12px] leading-snug"><Thumb media={c.media} className="h-10 w-[23px] !rounded-[4px]" /><span><span className="block font-semibold">{L(c.name)}</span><span className="text-muted">{L(CATEGORY[c.category])}</span></span></li>)}</ul>
      </div>}
      {site.stats.length > 0 && <div data-part="figures" className="on-dark bg-ink px-4 py-4 text-surface">
        <dl className="grid gap-2.5">{site.stats.map((k) => <div key={k} className="flex items-baseline justify-between gap-3"><dt className="text-[12px] text-blue-on">{L(STATS[k].label)}</dt><dd className="fig text-[19px]">{STATS[k].value(world)}</dd></div>)}</dl>
        <p className="mt-3 text-[10.5px] font-semibold text-blue-300">{lang === 'ar' ? 'بيانات تجريبية' : 'Demo data'}</p>
      </div>}
    </div>
  );
}

/* ── Adding a clip: a public link, or a file that was approved ──────────────────────────── */
const LIMIT = 100 * 1024 * 1024;
const TYPES = ['video/mp4', 'video/webm'];
function AddClip({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (x: Item) => void }) {
  const { t } = useApp();
  return <Dialog open={open} onClose={onClose} title={t('أضف مقطعاً', 'Add a clip')} wide>{open && <AddForm onAdd={onAdd} onClose={onClose} />}</Dialog>;
}
function AddForm({ onAdd, onClose }: { onAdd: (x: Item) => void; onClose: () => void }) {
  const { t, p } = useApp();
  const fileId = useId();
  const [how, setHow] = useState<'link' | 'file'>('link');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<LocalFile | null>(null);
  const [fileErr, setFileErr] = useState('');
  const [ar, setAr] = useState('');
  const [en, setEn] = useState('');
  const [credit, setCredit] = useState('');
  const [cat, setCat] = useState<Category>('podcast');
  const [rights, setRights] = useState(false);
  const [tried, setTried] = useState(false);
  const ext = useMemo(() => parseClipUrl(url), [url]);
  const handle = ext?.url.match(/tiktok\.com\/(@[\w.]+)/)?.[1];
  useEffect(() => { if (handle) setCredit((c) => c || handle); }, [handle]);
  const choose = (f: File | undefined) => {
    if (!f) return;
    if (!TYPES.includes(f.type)) { setFile(null); setFileErr(t('نوع الملف غير مقبول. اختر MP4 أو WebM.', 'This file type is not accepted. Choose MP4 or WebM.')); return; }
    if (f.size > LIMIT) { setFile(null); setFileErr(t(`حجم الملف ${(f.size / 1048576).toFixed(0)} ميغابايت، والحد 100.`, `The file is ${(f.size / 1048576).toFixed(0)} MB; the limit is 100.`)); return; }
    setFileErr(''); setFile({ url: URL.createObjectURL(f), name: f.name, size: f.size });
  };
  const source = how === 'link' ? !!ext : !!file;
  const req = t('هذا الحقل مطلوب.', 'This field is required.');
  const submit = () => {
    setTried(true);
    if (!source || !ar.trim() || !en.trim() || !credit.trim() || !rights) return;
    onAdd({ id: `n${Date.now()}`, ...(how === 'link' ? { ext: ext! } : { file: file! }), title: { ar: ar.trim(), en: en.trim() }, credit: credit.trim(), category: cat, on: true });
  };
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} className="grid gap-6 md:grid-cols-[minmax(0,1fr)_232px]">
      <div className="grid min-w-0 content-start gap-4">
        <Segmented label={t('مصدر المقطع', 'Where the clip comes from')} value={how} onChange={setHow} options={[{ v: 'link', label: t('رابط من المنصة', 'Platform link') }, { v: 'file', label: t('ملف معتمد', 'Approved file') }]} className="justify-self-start" />
        {how === 'link' ? (
          <Field label={t('رابط المقطع', 'Clip link')} error={(url.trim() && !ext) || (tried && !ext) ? t('الصق رابط مقطع من تيك توك أو ريلز أو شورتس، كاملاً.', 'Paste the full link of a TikTok, Reels or Shorts clip.') : undefined}
            hint={ext ? <span role="status" className="inline-flex items-center gap-1.5 font-semibold text-ok-fg"><Icon name="check" size={14} />{t(`مقطع ${PLATFORM[ext.platform].format.ar}، رقمه`, `${PLATFORM[ext.platform].format.en} clip, number`)} <bdi dir="ltr">{ext.id}</bdi></span> : t('يُعرض بمشغّل المنصة الرسمي. لا يُنزَّل شيء.', 'Shown in the platform’s official player. Nothing is downloaded.')}>
            {(ids) => <Input {...ids} data-autofocus dir="ltr" type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.tiktok.com/@name/video/…" className="text-start" />}
          </Field>
        ) : (
          <div className="grid gap-1.5">
            <label htmlFor={fileId} className="text-small font-semibold">{t('ملف المقطع', 'Clip file')}</label>
            <span className={cx('relative flex min-h-14 items-center gap-3 rounded-control border border-dashed px-3.5 text-small transition-colors focus-within:outline-3 focus-within:outline-focus', fileErr ? 'border-no-fg' : 'border-muted/50 hover:bg-paper')}>
              <Icon name={file ? 'check' : 'upload'} size={18} className={file ? 'text-ok-fg' : 'text-muted'} />
              <span className="min-w-0 truncate">{file ? <><bdi dir="ltr">{file.name}</bdi> <span className="text-muted">({(file.size / 1048576).toFixed(1)} {t('م.ب', 'MB')})</span></> : t('اختر ملفاً، أو اسحبه إلى هنا', 'Choose a file, or drop it here')}</span>
              <input id={fileId} type="file" accept={TYPES.join()} aria-describedby={`${fileId}-n`} aria-invalid={!!fileErr || undefined} onChange={(e) => choose(e.target.files?.[0])} className="absolute inset-0 cursor-pointer opacity-0" />
            </span>
            <p id={`${fileId}-n`} role="status" className={cx('text-micro', fileErr || (tried && !file) ? 'font-semibold text-no-fg' : 'text-muted')}>{fileErr || (tried && !file ? t('اختر ملفاً.', 'Choose a file.') : t('MP4 أو WebM حتى 100 ميغابايت. يُفحص على جهازك ولا يُرفع.', 'MP4 or WebM up to 100 MB. Checked on your device, never uploaded.'))}</p>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('العنوان بالعربية', 'Title in Arabic')} error={tried && !ar.trim() ? req : undefined}>{(ids) => <Input {...ids} dir="rtl" lang="ar" maxLength={60} value={ar} onChange={(e) => setAr(e.target.value)} />}</Field>
          <Field label={t('العنوان بالإنجليزية', 'Title in English')} error={tried && !en.trim() ? req : undefined}>{(ids) => <Input {...ids} dir="ltr" lang="en" maxLength={60} value={en} onChange={(e) => setEn(e.target.value)} />}</Field>
          <Field label={t('التصنيف', 'Category')}>{(ids) => <Select {...ids} value={cat} onChange={(e) => setCat(e.target.value as Category)}>{(Object.keys(CATEGORY) as Category[]).map((k) => <option key={k} value={k}>{p(CATEGORY[k])}</option>)}</Select>}</Field>
          <Field label={t('مصدر المقطع', 'Source credit')} error={tried && !credit.trim() ? req : undefined}>{(ids) => <Input {...ids} dir="ltr" maxLength={60} value={credit} onChange={(e) => setCredit(e.target.value)} placeholder="@name" className="rtl:text-right" />}</Field>
        </div>
        <label className={cx('flex cursor-pointer items-start gap-3 rounded-control px-3.5 py-3 text-small ring-1 ring-inset', tried && !rights ? 'ring-no-fg' : rights ? 'bg-blue-100 ring-blue-600' : 'ring-line')}>
          <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} aria-invalid={(tried && !rights) || undefined} className="mt-1 size-[18px] shrink-0 accent-blue-600" />
          <span><span className="block font-semibold">{t('لدينا إذن مكتوب بنشره', 'We have written permission to publish it')}</span><span className={cx('block text-micro', tried && !rights ? 'font-semibold text-no-fg' : 'text-muted')}>{tried && !rights ? t('لا يُضاف مقطع بلا إذن.', 'No clip is added without permission.') : t('يُسجَّل باسمك مع التاريخ.', 'Recorded under your name, with the date.')}</span></span>
        </label>
        <div className="flex flex-wrap gap-2"><Button type="submit" className="max-sm:flex-1">{t('أضف إلى المسودة', 'Add to the draft')}</Button><Button v="secondary" onClick={onClose}>{t('إلغاء', 'Cancel')}</Button></div>
      </div>
      <div className="max-md:order-first max-md:mx-auto max-md:w-[150px]">
        {how === 'link' && ext ? <EmbedPlayer key={ext.url} source={ext} />
          : how === 'file' && file ? <video key={file.url} src={file.url} controls muted playsInline aria-label={t('معاينة الملف من جهازك', 'Preview of the file from your device')} className="aspect-[9/16] w-full rounded-card bg-ink object-contain" />
            : <div className="grid aspect-[9/16] place-content-center justify-items-center gap-2 rounded-card bg-paper p-5 text-center text-micro text-muted ring-1 ring-line ring-inset max-md:hidden"><span className="flex gap-3 text-muted" aria-hidden="true"><PlatformIcon name="tiktok" size={18} /><PlatformIcon name="instagram" size={18} /><PlatformIcon name="youtube" size={18} /></span>{how === 'link' ? t('يظهر المشغّل هنا بعد لصق الرابط', 'The player appears here once you paste a link') : t('يظهر المقطع هنا بعد اختيار الملف', 'The clip appears here once you choose a file')}</div>}
      </div>
    </form>
  );
}
