import { useState } from 'react';
import { useApp } from '@/app/state';
import { arrival } from '@/pages/clipper/store';
import { campaigns, CATEGORY, formatDay, PLATFORM, type Campaign, type Category } from '@/data/demo';
import { formatAmount, formatCount } from '@/data/rules';
import { Icon, PlatformIcon } from '@/ui/icons';
import { buttonClass, cx, DemoTag, FilterChip } from '@/ui/kit';
import { ClipPlayer, poster } from '@/video/player';

/** Open campaigns as the public sees them: terms and the share of budget left, never the amounts. */
export function Campaigns() {
  const { t, p } = useApp();
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [open, setOpen] = useState<string | null>('league');
  const list = campaigns.filter((c) => cat === 'all' || c.category === cat);
  const used = [...new Set(campaigns.map((c) => c.category))];
  return (
    <section id="campaigns" className="bg-surface py-14 lg:py-24" aria-label={t('الحملات المفتوحة', 'Open campaigns')}>
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div data-reveal className="flex flex-wrap items-center gap-x-4 gap-y-2"><h2 className="d-1">{t('حملات تنتظر من يقصّها', 'Campaigns waiting to be clipped')}</h2><DemoTag className="text-muted" /></div>
          <div className="no-scrollbar -mx-4 flex max-w-[100vw] gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:px-1" role="group" aria-label={t('نوع المحتوى', 'Content type')}>
            <FilterChip on={cat === 'all'} onClick={() => setCat('all')}>{t('الكل', 'All')}</FilterChip>
            {used.map((k) => <FilterChip key={k} on={cat === k} onClick={() => setCat(k)}>{p(CATEGORY[k])}</FilterChip>)}
          </div>
        </div>
        <ul data-reveal="children" className="mt-8 border-b border-line">
          {list.map((c) => <Row key={c.id} c={c} open={open === c.id} onToggle={() => setOpen((v) => (v === c.id ? null : c.id))} />)}
        </ul>
      </div>
    </section>
  );
}

function Row({ c, open, onToggle }: { c: Campaign; open: boolean; onToggle: () => void }) {
  const { t, p, lang, href } = useApp();
  const left = Math.round(((c.budget - c.spent - c.reserved) / c.budget) * 100);
  const facts: [string, React.ReactNode][] = [
    [t('الحد الأدنى', 'Minimum'), <><span className="fig">{formatCount(c.minViews)}</span> {t('مشاهدة', 'views')}</>],
    [t('سقف المقطع', 'Clip cap'), <><span className="fig">{formatAmount(c.clipCap)}</span> {t('ر.س', 'SAR')}</>],
    [t('طول المقطع', 'Clip length'), p(c.clipLength)],
    [t('ينتهي', 'Ends'), formatDay(c.endsAt, lang, true)],
  ];
  return (
    <li className="border-t border-line">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`cmp-${c.id}`} onClick={onToggle} className="group/r grid w-full grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3 text-start md:grid-cols-[64px_minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_28px] md:gap-x-6">
          <span className={cx('relative aspect-[3/4] overflow-hidden rounded-[8px] bg-ink transition-[transform] duration-300 ease-out-soft', !open && 'md:group-hover/r:scale-110')}><img src={poster(c.media)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /></span>
          <span className="min-w-0"><span className="line-clamp-2 font-display text-[18.5px] leading-tight font-extrabold transition-colors group-hover/r:text-blue-700 md:text-[25px]">{p(c.name)}</span><span className="mt-0.5 block truncate text-small text-muted">{p(c.client)} <span aria-hidden="true">/</span> {p(CATEGORY[c.category])}</span></span>
          <span className="hidden items-center gap-3 text-muted md:flex">{c.platforms.map((x) => <span key={x} title={p(PLATFORM[x])}><PlatformIcon name={x} size={19} /><span className="sr-only">{p(PLATFORM[x])}</span></span>)}</span>
          <span className="text-end md:text-start"><span className="block leading-none"><span className="fig text-[22px] md:text-[26px]">{formatAmount(c.rate)}</span></span><span className="mt-1 block text-micro text-muted">{t('ر.س لكل ألف', 'SAR per 1,000')}</span></span>
          <span className="col-start-2 col-end-4 grid gap-1.5 md:col-auto"><span className="flex justify-between gap-2 text-micro text-muted"><span className="md:max-lg:hidden">{t('متبقٍ من الميزانية', 'Budget left')}</span><span className="hidden md:max-lg:inline">{t('المتبقي', 'Left')}</span><span className="fig text-[14px] text-ink">{left}%</span></span><span className="h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-blue-600" style={{ width: `${left}%` }} /></span></span>
          <Icon name="down" size={22} className={cx('hidden text-muted transition-transform duration-300 md:block', open && 'rotate-180')} />
        </button>
      </h3>
      <div id={`cmp-${c.id}`} className={cx('grid transition-[grid-template-rows] duration-450 ease-out-soft', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')} inert={!open}>
        <div className="overflow-hidden">
          <div className="grid gap-6 pt-2 pb-8 sm:grid-cols-[210px_minmax(0,1fr)] md:ps-[88px] lg:gap-10">
            {open && <ClipPlayer media={c.media} label={p(c.name)} active className="aspect-[9/16] w-full max-w-[210px] max-sm:mx-auto" />}
            <div className="grid content-center gap-5">
              <p className="max-w-[56ch] text-[17px] leading-8">{p(c.brief)}</p>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">{facts.map(([a, b]) => <div key={a}><dt className="text-micro text-muted">{a}</dt><dd className="mt-0.5 text-[15px] font-semibold">{b}</dd></div>)}</dl>
              <ul className="grid gap-1.5 text-[15px]">{c.must.map((m) => <li key={m.en} className="flex gap-2.5"><Icon name="check" size={18} strokeWidth={2.4} className="mt-1 text-ok-fg" />{p(m)}</li>)}{c.never.map((m) => <li key={m.en} className="flex gap-2.5"><Icon name="x" size={18} strokeWidth={2.4} className="mt-1 text-no-fg" />{p(m)}</li>)}</ul>
              <div><a href={c.id === 'duha' ? href('campaign', 'clipper') : href('clipper', 'campaigns')} onClick={() => { arrival.id = c.id; }} className={buttonClass('primary')}>{t('افتح الحملة', 'Open the campaign')}<Icon name="arrow" size={18} /></a></div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
