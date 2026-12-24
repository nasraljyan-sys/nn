import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import { useApp } from '@/app/state';
import { clipReward, clips, formatDay, PLATFORM, readAt, type Clip, type ClipStatus, type Pair, type Platform } from '@/data/demo';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Button, ClipStatusBadge, Count, cx, Dialog, Field, FilterChip, IconButton, Money, PlatformTag, Select, SourceTag, Textarea, useDemoAction } from '@/ui/kit';
import { ClipThumb } from '@/video/viewer';
import { clipsAr, DUHA, useBelow } from './parts';

gsap.registerPlugin(Flip);

export type ClipFilter = 'all' | ClipStatus;
export type ClipMode = 'wall' | 'table';
type SortKey = 'views' | 'date';
const mine = clips.filter((x) => x.campaign === 'duha');
const FILTERS: { v: ClipFilter; label: Pair }[] = [
  { v: 'all', label: { ar: 'الكل', en: 'All' } }, { v: 'review', label: { ar: 'قيد المراجعة', en: 'Under review' } }, { v: 'approved', label: { ar: 'مقبولة', en: 'Accepted' } },
  { v: 'changes', label: { ar: 'بحاجة لتعديل', en: 'Need an edit' } }, { v: 'rejected', label: { ar: 'مرفوضة', en: 'Rejected' } },
];
const REASONS: Pair[] = [
  { ar: 'المعنى تغيّر أو العنوان مضلل', en: 'Meaning changed or misleading title' }, { ar: 'الوصف أو الوسم ناقص', en: 'Caption or tag missing' }, { ar: 'لا يناسب هوية العلامة', en: 'Does not suit the brand' }, { ar: 'سبب آخر', en: 'Another reason' },
];
const STEP = 6;
const most = Math.max(...mine.map((x) => x.views));

export function Clips({ platform, setPlatform, filter, setFilter, mode, setMode, opinions, setOpinion }: {
  mode: ClipMode; setMode: (m: ClipMode) => void; platform: Platform | null; setPlatform: (p: Platform | null) => void; filter: ClipFilter; setFilter: (f: ClipFilter) => void; opinions: Record<string, 'like' | 'dislike'>; setOpinion: (id: string, v: 'like' | 'dislike') => void;
}) {
  const { t, p, lang, motion } = useApp();
  const demo = useDemoAction();
  const [sort, setSort] = useState<{ k: SortKey; down: boolean }>({ k: 'views', down: true });
  const [all, setAll] = useState(false);
  const [against, setAgainst] = useState<Clip | null>(null);
  const root = useRef<HTMLElement>(null);
  const phone = useBelow(48);
  const tablet = useBelow(64);

  const onPlatform = useMemo(() => mine.filter((x) => !platform || x.platform === platform), [platform]);
  const list = useMemo(() => onPlatform.filter((x) => filter === 'all' || x.status === filter)
    .sort((a, b) => (sort.down ? -1 : 1) * (sort.k === 'views' ? a.views - b.views : a.postedAt.localeCompare(b.postedAt))), [onPlatform, filter, sort]);
  const shown = all ? list : list.slice(0, phone ? 4 : mode === 'wall' ? (tablet ? 8 : 16) : STEP);
  const ids = list.map((x) => x.id);

  // Items that stay move to their new place; new ones fade in.
  const flip = useRef<Flip.FlipState | null>(null);
  const items = () => root.current?.querySelectorAll('[data-item]') ?? [];
  const remember = () => { flip.current = motion === 'full' ? Flip.getState(items()) : null; };
  const seenPlatform = useRef(platform);
  useGSAP(() => {
    const state = flip.current; flip.current = null;
    const moved = seenPlatform.current !== platform; seenPlatform.current = platform;
    if (motion === 'calm') return;
    if (state) Flip.from(state, { targets: items(), duration: 0.42, ease: 'power2.inOut', scale: true, onEnter: (els) => gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.3, delay: 0.1 }) });
    else if (moved) gsap.fromTo(items(), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.28, stagger: 0.02, ease: 'power2.out', clearProps: 'transform' });
  }, { scope: root, dependencies: [filter, sort, platform, all] });

  const sortBy = (k: SortKey) => { remember(); setSort((s) => ({ k, down: s.k === k ? !s.down : true })); };
  const say = (x: Clip, v: 'like' | 'dislike') => { setOpinion(x.id, v); demo('سُجّل رأيك. القرار للوكالة.', 'Your opinion was recorded. The agency decides.'); };
  const opinionOf = (x: Clip) => opinions[x.id] ?? x.opinion;

  const opinion = (x: Clip, full = false) => {
    const v = opinionOf(x);
    if (x.status !== 'review') return v ? <Said v={v} /> : <span className="text-small text-muted">{t('لا رأي منكم', 'No opinion')}</span>;
    return (
      <div role="group" aria-label={t(`رأيك في: ${x.title.ar}`, `Your opinion on: ${p(x.title)}`)} className={cx('flex gap-1.5', full && 'grid grid-cols-2')}>
        <button type="button" aria-pressed={v === 'like'} onClick={() => say(x, 'like')} className={cx('inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[8px] px-3 text-small font-semibold whitespace-nowrap ring-1 ring-inset transition-colors max-md:min-h-11', v === 'like' ? 'bg-ok-bg text-ok-fg ring-ok-fg/30' : 'ring-line hover:bg-line-soft')}><Icon name="thumbUp" size={16} />{t('أرى قبوله', 'Accept')}</button>
        <button type="button" aria-pressed={v === 'dislike'} onClick={() => setAgainst(x)} className={cx('inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[8px] px-3 text-small font-semibold whitespace-nowrap ring-1 ring-inset transition-colors max-md:min-h-11', v === 'dislike' ? 'bg-no-bg text-no-fg ring-no-fg/30' : 'ring-line hover:bg-line-soft')}><Icon name="thumbDown" size={16} />{t('أرى رفضه', 'Reject')}</button>
      </div>
    );
  };
  /* A client sees approved readings only (BR-4.3). */
  const pending = (x: Clip) => (x.status === 'rejected' ? t('لا تُحتسب', 'Not counted') : t('تظهر بعد اعتمادها', 'Shown once approved'));
  const views = (x: Clip) => (x.views ? <Count v={x.views} className="text-[17px]" /> : <span className="text-small text-muted">{pending(x)}</span>);
  const th = (k: SortKey, label: string) => (
    <th scope="col" aria-sort={sort.k === k ? (sort.down ? 'descending' : 'ascending') : 'none'} className="px-3 py-1 text-start font-semibold">
      <button type="button" onClick={() => sortBy(k)} className={cx('-ms-2 inline-flex min-h-9 items-center gap-1 rounded-chip px-2 whitespace-nowrap hover:bg-line-soft', sort.k === k && 'text-ink')}>{label}<Icon name={sort.k === k ? 'down' : 'sort'} size={14} className={cx('transition-transform duration-200', sort.k === k && !sort.down && 'rotate-180')} /></button>
    </th>
  );

  return (
    <section ref={root} id="clips" aria-labelledby="clips-h" className="min-w-0 scroll-mt-32">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div><h2 id="clips-h" className="d-2">{t('المقاطع', 'Clips')}</h2><p className="text-small text-muted">{t(`أحدث ${clipsAr(mine.length)} من ${DUHA.submitted} سُلّمت`, `The latest ${mine.length} of ${DUHA.submitted} submitted`)}</p></div>
        <div className="flex min-w-0 max-w-full items-center gap-2">
          <div className="no-scrollbar -mx-4 flex min-w-0 gap-1.5 overflow-x-auto px-4 py-1 md:mx-0 md:px-0">
            {platform && <button type="button" onClick={() => setPlatform(null)} aria-label={t(`أزل تصفية ${PLATFORM[platform].ar}`, `Remove the ${PLATFORM[platform].en} filter`)} className="inline-flex min-h-10 shrink-0 animate-fade items-center gap-2 rounded-control bg-blue-100 px-3 text-small font-semibold text-blue-700"><PlatformIcon name={platform} size={14} />{p(PLATFORM[platform])}<Icon name="x" size={15} /></button>}
            {FILTERS.map((f) => {
              const n = f.v === 'all' ? onPlatform.length : onPlatform.filter((x) => x.status === f.v).length;
              return <FilterChip key={f.v} on={filter === f.v} onClick={() => { remember(); setFilter(f.v); }}>{p(f.label)}<span className="fig text-[13px]">{n}</span></FilterChip>;
            })}
          </div>
          <div role="group" aria-label={t('طريقة العرض', 'Layout')} className="hidden shrink-0 rounded-control bg-line-soft p-1 md:flex">
            {(['wall', 'table'] as const).map((m) => <IconButton key={m} icon={m === 'table' ? 'table' : 'grid'} size={18} aria-pressed={mode === m} label={m === 'table' ? t('جدول', 'Table') : t('مقاطع', 'Posters')} onClick={() => setMode(m)} className={cx('!size-9 !rounded-[7px]', mode === m ? 'bg-surface shadow-card' : 'text-muted')} />)}
          </div>
        </div>
      </header>

      {list.length === 0 && <p role="status" className="border-y border-line py-10 text-center text-muted">{t('لا مقاطع هنا. اختر حالة أخرى أو اعرض كل المنصات.', 'No clips here. Choose another status, or show every platform.')}</p>}

      {list.length > 0 && (mode === 'table' || phone) && (
        <>
          <div className="hidden overflow-x-auto rounded-card bg-surface ring-1 ring-line md:block" tabIndex={0} role="region" aria-labelledby="clips-h">
            <table className="w-full text-[15px]">
              <thead className="border-b border-line text-micro text-muted"><tr>
                <th scope="col" className="py-1 ps-5 pe-3 text-start font-semibold">{t('المقطع', 'Clip')}</th>
                {th('date', t('نُشر في', 'Posted'))}
                {th('views', t('مشاهدات معتمدة', 'Approved views'))}
                <th scope="col" className="hidden px-3 py-1 text-start font-semibold whitespace-nowrap lg:table-cell">{t('صُرف عليه (محاكاة)', 'Spent (simulated)')}</th>
                <th scope="col" className="px-3 py-1 text-start font-semibold">{t('الحالة', 'Status')}</th>
                <th scope="col" className="py-1 ps-3 pe-5 text-start font-semibold">{t('رأيكم', 'Your opinion')}</th>
              </tr></thead>
              <tbody>
                {shown.map((x) => (
                  <tr key={x.id} data-item data-flip-id={x.id} className="border-b border-line-soft transition-colors last:border-0 hover:bg-paper">
                    <th scope="row" className="py-2.5 ps-5 pe-3 text-start font-normal"><span className="flex items-center gap-3.5"><ClipThumb x={x} list={ids} glyph="sm" className="w-12 shrink-0 !rounded-[6px]" /><span className="min-w-0"><span className="block max-w-[34ch] font-semibold text-balance">{p(x.title)}</span><span className="mt-0.5 flex flex-wrap gap-x-3 text-small text-muted"><PlatformTag name={x.platform} /><span dir="ltr">{x.handle}</span></span></span></span></th>
                    <td className="px-3 whitespace-nowrap text-muted">{formatDay(x.postedAt, lang)}</td>
                    <td className="px-3 lg:w-[24%]">
                      <span className="flex flex-wrap items-baseline gap-x-3">{views(x)}{x.views > 0 && <SourceTag source={x.source} at={readAt(x)} />}</span>
                      {x.views > 0 && <span aria-hidden="true" className={cx("mt-1.5 block h-1.5 max-w-[240px] rounded-full", x.views === most ? "bg-blue-600" : "bg-blue-300")} style={{ width: `${(x.views / most) * 100}%` }} />}
                    </td>
                    <td className="hidden px-3 lg:table-cell">{x.views ? <Money v={clipReward(x).total} className="text-[17px]" /> : <span className="text-small text-muted">{t('لا شيء بعد', 'Nothing yet')}</span>}</td>
                    <td className="px-3"><ClipStatusBadge s={x.status} /></td>
                    <td className="py-2 ps-3 pe-5">{opinion(x)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="border-t border-line md:hidden">
            {shown.map((x) => (
              <li key={x.id} data-item data-flip-id={`m-${x.id}`} className="border-b border-line py-3.5">
                <div className="flex gap-3.5">
                  <ClipThumb x={x} list={ids} glyph="sm" className="w-16 shrink-0" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="font-semibold text-balance">{p(x.title)}</p>
                    <p className="flex flex-wrap gap-x-3 text-small text-muted"><span dir="ltr">{x.handle}</span><PlatformTag name={x.platform} withName={false} /></p>
                    <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                      <span>{x.views ? <><Count v={x.views} className="text-[20px]" /><span className="block text-micro text-muted">{t('مشاهدة معتمدة', 'approved views')}</span></> : views(x)}</span>
                      <span className="grid justify-items-end gap-1"><ClipStatusBadge s={x.status} />{x.status !== 'review' && opinionOf(x) && <Said v={opinionOf(x)!} />}</span>
                    </div>
                  </div>
                </div>
                {x.status === 'review' && <div className="mt-3">{opinion(x, true)}</div>}
              </li>
            ))}
          </ul>
        </>
      )}

      {list.length > 0 && mode === 'wall' && !phone && (
        <ul className="hidden gap-x-3 gap-y-5 md:grid md:grid-cols-4 lg:grid-cols-8">
          {shown.map((x) => (
            <li key={x.id} data-item data-flip-id={x.id} className="min-w-0">
              <span className="relative block"><ClipThumb x={x} list={ids} glyph="sm" className="w-full" /><span className="pointer-events-none absolute start-2 top-2 grid size-6 place-items-center rounded-chip bg-ink/75 text-surface"><PlatformTag name={x.platform} withName={false} /></span></span>
              <p className="mt-2 flex items-baseline justify-between gap-2">{x.views ? <span><Count v={x.views} className="text-[19px]" /><span className="sr-only"> {t('مشاهدة معتمدة', 'approved views')}</span></span> : <span className="min-h-7 text-micro text-muted">{pending(x)}</span>}{opinionOf(x) && <span className={opinionOf(x) === 'like' ? 'text-ok-fg' : 'text-no-fg'}><Icon name={opinionOf(x) === 'like' ? 'thumbUp' : 'thumbDown'} size={15} /><span className="sr-only">{opinionOf(x) === 'like' ? t('رأيكم: يُقبل', 'Your opinion: accept') : t('رأيكم: يُرفض', 'Your opinion: reject')}</span></span>}</p>
              <p className="truncate text-micro text-muted"><span dir="ltr">{x.handle}</span></p>
              {x.status !== 'approved' && <ClipStatusBadge s={x.status} className="mt-1" />}
              {x.status === 'review' && (
                <div role="group" aria-label={t(`رأيك في: ${x.title.ar}`, `Your opinion on: ${p(x.title)}`)} className="mt-2 grid grid-cols-2 gap-1.5">
                  <IconButton icon="thumbUp" size={17} label={t('أرى قبوله', 'I would accept it')} aria-pressed={opinionOf(x) === 'like'} onClick={() => say(x, 'like')} className={cx('!h-9 !w-full !rounded-[8px] ring-1 ring-inset', opinionOf(x) === 'like' ? 'bg-ok-bg text-ok-fg ring-ok-fg/30' : 'bg-surface ring-line')} />
                  <IconButton icon="thumbDown" size={17} label={t('أرى رفضه', 'I would reject it')} aria-pressed={opinionOf(x) === 'dislike'} onClick={() => setAgainst(x)} className={cx('!h-9 !w-full !rounded-[8px] ring-1 ring-inset', opinionOf(x) === 'dislike' ? 'bg-no-bg text-no-fg ring-no-fg/30' : 'bg-surface ring-line')} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {list.length > shown.length && <Button v="secondary" className="mt-4 max-md:w-full" onClick={() => { remember(); setAll(true); }}>{t(`اعرض البقية (${list.length - shown.length})`, `Show the rest (${list.length - shown.length})`)}</Button>}
      <p className="mt-4 text-small text-muted">{t('رأيكم يُسجَّل ولا يقرر. القرار للوكالة، ويُؤخذ الرأي ما دام المقطع قيد المراجعة.', 'Your opinion is recorded and does not decide. The agency decides, and takes opinions while a clip is under review.')}</p>
      <AgainstDialog key={against?.id ?? 'none'} x={against} onClose={() => setAgainst(null)} onSend={() => { if (against) say(against, 'dislike'); setAgainst(null); }} />
    </section>
  );
}

function Said({ v }: { v: 'like' | 'dislike' }) {
  const { t } = useApp();
  return <span className="inline-flex items-center gap-1.5 text-micro whitespace-nowrap text-muted"><Icon name={v === 'like' ? 'thumbUp' : 'thumbDown'} size={14} />{v === 'like' ? t('رأيكم: قبول', 'You: accept') : t('رأيكم: رفض', 'You: reject')}</span>;
}

/** A client who would reject a clip says why, in writing. It still does not decide. */
function AgainstDialog({ x, onClose, onSend }: { x: Clip | null; onClose: () => void; onSend: () => void }) {
  const { t, p } = useApp();
  const [why, setWhy] = useState('');
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const bad = !why || note.trim().length < 5;
  return (
    <Dialog open={!!x} onClose={onClose} title={t('لماذا ترى رفضه؟', 'Why would you reject it?')}
      footer={<><Button v="secondary" onClick={onClose}>{t('تراجع', 'Go back')}</Button><Button onClick={() => (bad ? setTried(true) : onSend())}>{t('سجّل الرأي', 'Record the opinion')}</Button></>}>
      {x && (
        <div className="grid grid-cols-[72px_minmax(0,1fr)] gap-4">
          <ClipThumbStill x={x} />
          <div className="self-center"><p className="font-semibold">{p(x.title)}</p><p className="text-small text-muted">{t('يُسجَّل رأيك، والقرار للوكالة.', 'Your opinion is recorded. The agency decides.')}</p></div>
          <div className="col-span-2 grid gap-4">
            <Field label={t('السبب', 'Reason')} {...(tried && !why ? { error: t('اختر السبب.', 'Choose a reason.') } : {})}>{(i) => <Select {...i} data-autofocus value={why} onChange={(e) => setWhy(e.target.value)}><option value="">{t('اختر السبب', 'Choose the reason')}</option>{REASONS.map((r) => <option key={r.en} value={r.en}>{p(r)}</option>)}</Select>}</Field>
            <Field label={t('التوضيح', 'Note')} hint={t('تقرؤه الوكالة، ولا يقرؤه الكليبر.', 'The agency reads it; the clipper does not.')} {...(tried && note.trim().length < 5 ? { error: t('اكتب توضيحاً قصيراً.', 'Write a short note.') } : {})}>{(i) => <Textarea {...i} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
          </div>
        </div>
      )}
    </Dialog>
  );
}
function ClipThumbStill({ x }: { x: Clip }) { return <img src={`./media/${x.media}.jpg`} alt="" className="aspect-[9/16] w-full rounded-[8px] object-cover" />; }
