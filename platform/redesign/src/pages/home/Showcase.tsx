import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, CATEGORY, clips, type Category, type Clip } from '@/data/demo';
import { Icon } from '@/ui/icons';
import { cx, FilterChip, IconButton, PlatformTag } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag } from '@/video/player';

const pick = (ids: string) => ids.split(' ').map((id) => clips.find((c) => c.id === id)!);
const ALL = pick('c19 c17 c01 c21 c02 c22 c24 c03 c05 c06');

/** One clip in focus, its neighbours waiting. Native swipe and scroll-snap; only the centred clip plays. */
export function Showcase() {
  const { t, p, dir, motion } = useApp();
  const [cat, setCat] = useState<Category | 'all'>('all');
  const list: Clip[] = cat === 'all' ? ALL : clips.filter((c) => campaign(c.campaign).category === cat && c.status === 'approved').slice(0, 8);
  const rail = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(cat === 'all' ? 2 : 0);
  const now = useRef(at);
  const cur = list[Math.min(at, list.length - 1)]!;

  /** Signed distance of each card's middle from the rail's middle. */
  const offsets = useCallback(() => {
    const el = rail.current;
    if (!el) return [];
    const box = el.getBoundingClientRect(), mid = box.left + box.width / 2;
    return [...el.children].map((c) => { const r = c.getBoundingClientRect(); return r.left + r.width / 2 - mid; });
  }, []);
  const to = useCallback((i: number, smooth = true) => {
    const x = offsets()[i];
    // A scroll by nothing makes a snapping rail jump one clip back.
    if (x !== undefined && Math.abs(x) > 1) rail.current?.scrollBy({ left: x, behavior: smooth && motion === 'full' ? 'smooth' : 'auto' });
  }, [offsets, motion]);
  useLayoutEffect(() => {
    const first = cat === 'all' ? 2 : 0;
    setAt(first);
    now.current = first;
    // Also fires once on start, and keeps the same clip centred when the screen turns or resizes.
    const ro = new ResizeObserver(() => to(now.current, false));
    if (rail.current) ro.observe(rail.current);
    return () => ro.disconnect();
  }, [cat, dir, to]);
  const frame = useRef(0);
  const onScroll = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      let best = 0;
      const all = offsets();
      all.forEach((x, i) => { if (Math.abs(x) < Math.abs(all[best]!)) best = i; });
      now.current = best;
      setAt(best);
    });
  };
  const move = (d: number) => to(Math.max(0, Math.min(list.length - 1, at + d)));
  const cats: (Category | 'all')[] = ['all', 'podcast', 'food', 'sport', 'travel', 'tech'];

  return (
    <section id="clips" className="overflow-hidden bg-surface pt-14 pb-14 lg:pt-24 lg:pb-16" aria-roledescription={t('شريط مقاطع', 'carousel')} aria-label={t('أمثلة مقاطع', 'Sample clips')}>
      <div className="shell flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <h2 data-reveal className="d-1 max-w-[18em]">{t('شاهدها كما يشاهدها جمهورك', 'Watch them the way your audience does')}</h2>
        <div className="no-scrollbar -mx-4 flex max-w-[100vw] gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:px-1" role="group" aria-label={t('نوع المحتوى', 'Content type')}>
          {cats.map((k) => <FilterChip key={k} on={cat === k} onClick={() => setCat(k)}>{k === 'all' ? t('الكل', 'All') : p(CATEGORY[k])}</FilterChip>)}
        </div>
      </div>
      <ul ref={rail} key={cat} onScroll={onScroll} tabIndex={0} aria-label={t('المقاطع، استخدم الأسهم للتنقل', 'Clips, use the arrow keys')}
        onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === 'ArrowLeft') { e.preventDefault(); move(dir === 'rtl' ? 1 : -1); } if (e.key === 'ArrowRight') { e.preventDefault(); move(dir === 'rtl' ? -1 : 1); } }}
        className="no-scrollbar mt-7 flex animate-fade snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain py-6 [--w:min(72vw,300px)] md:gap-4 lg:mt-9">
        {list.map((c, i) => {
          const on = i === at;
          return (
            <li key={c.id} aria-current={on ? 'true' : undefined} className={cx('w-(--w) shrink-0 snap-center transition-[transform,opacity] duration-400 ease-out-soft first:ms-[calc(50%-var(--w)/2)] last:me-[calc(50%-var(--w)/2)]', on ? 'scale-100' : 'scale-[0.88] opacity-60')} onClickCapture={(e) => { if (!on) { e.preventDefault(); e.stopPropagation(); to(i); } }}>
              <ClipPlayer media={c.media} label={p(c.title)} active={on} controls={on} className="aspect-[9/16] w-full" rounded="rounded-stage"><PlaceholderTag className="absolute start-3 top-4" /></ClipPlayer>
            </li>
          );
        })}
      </ul>
      <div className="shell mt-1 grid justify-items-center gap-3 text-center" aria-live="polite">
        <div key={cur.id} className="grid animate-fade justify-items-center gap-1.5">
          <p className="d-2">{p(cur.title)}</p>
          <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-small text-muted"><span>{p(campaign(cur.campaign).name)}</span><PlatformTag name={cur.platform} /><span dir="ltr">{cur.handle}</span></p>
        </div>
        <div className="flex items-center gap-2">
          <IconButton icon="chevron" label={t('المقطع السابق', 'Previous clip')} disabled={at === 0} onClick={() => move(-1)} className="ring-1 ring-line disabled:opacity-35 [&_svg]:rotate-180" />
          <span className="fig min-w-14 text-small text-muted">{at + 1} / {list.length}</span>
          <IconButton icon="chevron" label={t('المقطع التالي', 'Next clip')} disabled={at >= list.length - 1} onClick={() => move(1)} className="ring-1 ring-line disabled:opacity-35" />
        </div>
        <p className="flex max-w-[62ch] items-start gap-2 text-micro text-muted"><Icon name="info" size={15} className="mt-0.5" />{t('مقاطع مؤقتة أعددناها لهذه المعاينة، وليست أعمالاً سابقة. مكانها لمقاطع حملاتك المعتمدة، ومعها رابط المنشور الأصلي.', 'Placeholder clips made for this preview, not past work. Their place is for your approved campaign clips, each with a link to the original post.')}</p>
      </div>
    </section>
  );
}
