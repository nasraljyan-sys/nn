import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/app/state';
import { campaign, campaigns, CATEGORY, PLATFORM, type Campaign, type Category, type Platform } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { ScreenHead } from '@/shell/PanelShell';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Button, buttonClass, Count, cx, Dialog, Empty, FilterChip, Input, Money, Percent, PlatformTag, Segmented, Select, useDemoAction } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag } from '@/video/player';
import { Poster } from '@/video/viewer';
import { Calculator } from './Calculator';
import { Check, Eligibility, LeftBar, Rate, Txt, useDay, useFlip, useNouns } from './parts';
import { arrival, HOLD_DAYS, pctLeft, useClipper } from './store';

type Sort = 'rate' | 'left' | 'soon';
/** A 32px circle inside the 44px target, so it stays clear of the captions burnt into the clips. */
const SMALL_SOUND = 'p-1.5 bg-clip-content backdrop-blur-none!';
const plain = (s: string) => s.toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

export function CampaignsScreen() {
  const { t, p } = useApp();
  const n = useNouns();
  const { picked, pick } = useClipper();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [plat, setPlat] = useState<Platform | 'all'>('all');
  const [sort, setSort] = useState<Sort>('rate');
  const [sheet, setSheet] = useState(false);
  // A link that named one campaign: beside the list it fills the panel, on phones it opens the sheet over its film.
  useEffect(() => {
    const id = arrival.id;
    if (!id) return;
    arrival.id = null;
    pick(id);
    if (matchMedia('(min-width: 48rem)').matches) return;
    document.getElementById(`film-${id}`)?.scrollIntoView();
    setSheet(true);
  }, [pick]);
  const list = useMemo(() => {
    const k = plain(q);
    return campaigns
      .filter((c) => c.status === 'active' && (cat === 'all' || c.category === cat) && (plat === 'all' || c.platforms.includes(plat)))
      .filter((c) => !k || [c.name.ar, c.name.en, c.client.ar, c.client.en, CATEGORY[c.category].ar, CATEGORY[c.category].en].some((s) => plain(s).includes(k)))
      .sort((a, b) => (sort === 'rate' ? b.rate - a.rate : sort === 'left' ? pctLeft(b) - pctLeft(a) : a.endsAt.localeCompare(b.endsAt)));
  }, [q, cat, plat, sort]);
  const shown = list.find((c) => c.id === picked) ?? list[0];
  const reset = () => { setQ(''); setCat('all'); setPlat('all'); };
  const rows = useFlip<HTMLUListElement>(list.map((c) => c.id).join());

  const search = (
    <label className="relative block min-w-0 flex-1">
      <span className="sr-only">{t('ابحث في الحملات', 'Search campaigns')}</span>
      <Icon name="search" size={18} className="pointer-events-none absolute inset-y-0 start-3 my-auto text-muted" />
      <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('حملة أو معلن', 'Campaign or advertiser')} className="ps-10" />
    </label>
  );
  const sorter = (
    <Select aria-label={t('الترتيب', 'Sort by')} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
      <option value="rate">{t('الأعلى سعراً', 'Highest rate')}</option>
      <option value="left">{t('الأكثر ميزانية', 'Most budget left')}</option>
      <option value="soon">{t('تنتهي قريباً', 'Ending soon')}</option>
    </Select>
  );
  const kinds = (['all', ...(Object.keys(CATEGORY) as Category[])] as const).map((k) => <FilterChip key={k} on={cat === k} onClick={() => setCat(k)}>{k === 'all' ? t('كل المجالات', 'All categories') : p(CATEGORY[k])}</FilterChip>);
  const none = <Empty icon="search" title={t('لا حملات بهذه الاختيارات', 'No campaigns match')} body={t('جرّب مجالاً أو منصة أخرى.', 'Try another category or platform.')} action={<Button v="secondary" onClick={reset}>{t('اعرض كل الحملات', 'Show all campaigns')}</Button>} />;

  return (
    <>
      <ScreenHead title={t('الحملات المفتوحة', 'Open campaigns')} />
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] lg:grid-cols-[minmax(0,1fr)_440px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 max-md:contents">
            <div className="flex flex-1 gap-2 max-md:mb-2">{search}<span className="w-[152px] shrink-0 md:hidden lg:block">{sorter}</span></div>
            <Segmented<Platform | 'all'> className="max-md:hidden" label={t('المنصة', 'Platform')} value={plat} onChange={setPlat} options={[{ v: 'all', label: t('الكل', 'All') }, ...(Object.keys(PLATFORM) as Platform[]).map((x) => ({ v: x, label: <><PlatformIcon name={x} size={16} /><span className="sr-only">{p(PLATFORM[x])}</span></> }))]} />
          </div>
          <div className="no-scrollbar relative -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0.5 md:pt-0.5">
            <span className="hidden shrink-0 md:block lg:hidden"><span className="block w-[150px]">{sorter}</span></span>
            <span className="contents md:hidden">{(Object.keys(PLATFORM) as Platform[]).map((x) => <FilterChip key={x} on={plat === x} onClick={() => setPlat(plat === x ? 'all' : x)}><PlatformIcon name={x} size={15} />{p(PLATFORM[x])}</FilterChip>)}<span aria-hidden="true" className="my-2 w-px shrink-0 bg-line" /></span>
            {kinds}
          </div>
          <p role="status" className="mt-3 mb-2 text-small text-muted"><Txt>{list.length ? n.campaigns(list.length) : ''}</Txt></p>

          {/* From 768px: a list that drives the panel beside it. */}
          <div className="@container overflow-hidden rounded-card bg-surface ring-1 ring-line max-md:hidden">
            {list.length ? <ul ref={rows} className="relative divide-y divide-line-soft">{list.map((c) => <li key={c.id} data-flip={c.id}><Row c={c} on={c.id === shown?.id} onPick={() => pick(c.id)} /></li>)}</ul> : none}
          </div>
          {/* Phones: one film at a time, its facts stay above the tab bar while it passes. */}
          <div className="grid gap-7 md:hidden">
            {list.length ? list.map((c) => <Film key={c.id} c={c} onOpen={() => { pick(c.id); setSheet(true); }} />) : <div className="rounded-card bg-surface ring-1 ring-line">{none}</div>}
          </div>
        </div>
        {shown && <Detail key={shown.id} c={shown} />}
      </div>
      <DetailSheet c={campaign(picked)} open={sheet} onClose={() => setSheet(false)} />
    </>
  );
}

function Row({ c, on, onPick }: { c: Campaign; on: boolean; onPick: () => void }) {
  const { t, p } = useApp();
  const day = useDay();
  const { joined } = useClipper();
  const left = pctLeft(c);
  return (
    <button type="button" aria-pressed={on} onClick={onPick} className={cx('relative grid w-full grid-cols-[54px_minmax(0,1fr)] gap-x-4 px-4 py-3 text-start -outline-offset-4 transition-colors duration-150 @lg:grid-cols-[54px_minmax(0,1fr)_132px]', on ? 'bg-blue-100' : 'hover:bg-paper')}>
      {on && <span aria-hidden="true" className="absolute inset-y-0 start-0 w-[3px] bg-blue-600" />}
      <span className="relative block aspect-[9/16] w-[54px] overflow-hidden rounded-[8px] bg-ink @max-lg:row-span-2"><Poster media={c.media} /></span>
      <span className="flex min-w-0 flex-col">
        <span className="d-4 truncate">{p(c.name)}</span>
        <span className="mt-0.5 flex items-center gap-2 truncate text-small text-muted">{p(c.client)}<span className="inline-flex gap-1.5">{c.platforms.map((x) => <PlatformTag key={x} name={x} withName={false} />)}</span>{joined.has(c.id) && <span className="font-semibold text-ok-fg">{t('أنت مشارك', 'Joined')}</span>}</span>
        <span className={cx('mt-auto hidden flex-wrap gap-x-4 pt-1.5 text-micro @lg:flex', on ? 'text-ink' : 'text-muted')}>
          <span>{t('من', 'From')} <Count v={c.minViews} className="text-small text-ink" /> {t('مشاهدة', 'views')}</span>
          <span>{t('سقف المقطع', 'Clip cap')} <Money v={c.clipCap} className="text-small text-ink" /></span>
          <span>{t('حتى', 'Until')} <Txt>{day(c.endsAt)}</Txt></span>
        </span>
      </span>
      <span className="flex flex-col @max-lg:mt-2 @lg:items-stretch">
        <Rate c={c} className="text-[24px]" small="text-muted" />
        <span className="mt-auto pt-1.5"><LeftBar pct={left} className={on ? 'bg-surface' : ''} /><span className="mt-1 flex justify-between text-micro text-muted">{t('متبقٍ', 'Left')}<Percent v={left} className="text-small text-ink" /></span></span>
      </span>
    </button>
  );
}

/* ── Detail ──────────────────────────────────────────────────────────────── */
function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex items-baseline justify-between gap-3 border-b border-line-soft py-[5px] last:border-0"><dt className="text-small text-muted">{label}</dt><dd className="text-end text-small font-semibold">{children}</dd></div>;
}
function Terms({ c }: { c: Campaign }) {
  const { t, p } = useApp();
  const day = useDay();
  const n = useNouns();
  return (
    <dl>
      <Fact label={t('المتبقي', 'Budget left')}><Percent v={pctLeft(c)} className="text-[17px]" /></Fact>
      <Fact label={t('أدنى مشاهدات', 'Minimum views')}><Count v={c.minViews} className="text-[17px]" /></Fact>
      <Fact label={t('سقف المقطع', 'Clip cap')}><Money v={c.clipCap} className="text-[17px]" /></Fact>
      <Fact label={t('مدة الانتظار', 'Hold')}><Txt>{n.days(HOLD_DAYS)}</Txt></Fact>
      <Fact label={t('طول المقطع', 'Length')}><Txt>{p(c.clipLength)}</Txt></Fact>
      <Fact label={t('تنتهي في', 'Ends on')}><Txt>{day(c.endsAt)}</Txt></Fact>
    </dl>
  );
}
function Rules({ c }: { c: Campaign }) {
  const { t, p } = useApp();
  const col = (title: string, items: Campaign['must'], ok: boolean) => (
    <div><h3 className="mb-1.5 text-small font-semibold">{title}</h3><ul className="grid gap-1.5 text-small">{items.map((x) => <li key={x.en} className="flex gap-2"><Icon name={ok ? 'check' : 'alert'} size={16} className={cx('mt-[3px]', ok ? 'text-ok-fg' : 'text-muted')} />{p(x)}</li>)}</ul></div>
  );
  return <div className="grid gap-x-5 gap-y-4 @sm:grid-cols-2">{col(t('يلزم', 'Required'), c.must, true)}{col(t('انتبه', 'Take care'), c.never, false)}</div>;
}
/** Join first, then submit (BR-3.1). Joining records that the terms were read. */
function Next({ c }: { c: Campaign }) {
  const { t, href } = useApp();
  const { joined, join, setSubmitFor } = useClipper();
  const demo = useDemoAction();
  const [read, setRead] = useState(false);
  /* This preview draws one full campaign page, so only that campaign links to it. */
  const page = c.id === 'duha' && <a href={href('campaign', 'clipper')} className={buttonClass('secondary', 'md')}>{t('صفحة الحملة', 'Campaign page')}</a>;
  if (joined.has(c.id)) return <div className="flex gap-2"><a href={href('clipper', 'submit')} onClick={() => setSubmitFor(c.id)} className={buttonClass('primary', 'md', 'flex-1')}>{t('سلّم مقطعاً', 'Submit a clip')}</a>{page}</div>;
  return (
    <div className="w-full">
      <Check on={read} onChange={setRead}><span className="text-small">{t('قرأت الشروط والتعليمات وأوافق عليها', 'I read the terms and instructions, and accept them')}</span></Check>
      <div className="mt-1 flex gap-2"><Button className="flex-1" disabled={!read} onClick={() => { join(c.id); demo('انضممت إلى الحملة.', 'You joined the campaign.'); }}>{t('انضم إلى الحملة', 'Join the campaign')}</Button>{page}</div>
    </div>
  );
}
/** A soft edge over the end of a scrolling area for as long as part of it is still below. */
function MoreBelow() {
  const end = useRef<HTMLSpanElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!end.current) return;
    const io = new IntersectionObserver(([e]) => setMore(!e?.isIntersecting));
    io.observe(end.current);
    return () => io.disconnect();
  }, []);
  return <><span ref={end} aria-hidden="true" className="block h-px" /><span aria-hidden="true" className="pointer-events-none sticky -bottom-5 z-10 block h-0"><span className={cx('absolute -inset-x-5 bottom-0 h-14 bg-gradient-to-t from-surface to-transparent transition-opacity duration-150', !more && 'opacity-0')} /></span></>;
}
function Body({ c, player }: { c: Campaign; player: boolean }) {
  const { t, p } = useApp();
  return (
    <div className="@container"><div className="grid gap-4">
      {player ? (
        <div className="grid grid-cols-[minmax(0,42%)_minmax(0,1fr)] gap-4">
          <ClipPlayer media={c.media} label={p(c.name)} active eager soundClassName={cx('end-0.5 bottom-1.5', SMALL_SOUND)} className="aspect-[9/16] w-full self-start"><PlaceholderTag className="absolute start-2 bottom-3" /></ClipPlayer>
          <div className="flex min-w-0 flex-col"><h2 className="d-3">{p(c.name)}</h2><p className="mt-0.5 mb-2 text-small text-muted">{p(c.client)} · {p(CATEGORY[c.category])}</p><Rate c={c} className="text-[34px]" small="text-muted" />{c.model === 'hybrid' && <p className="mt-0.5 text-small text-muted">+ <Money v={c.fixed} className="text-ink" /> {t('لكل مقطع مقبول', 'per accepted clip')}</p>}<div className="mt-auto pt-1"><Terms c={c} /></div></div>
        </div>
      ) : <div><Rate c={c} className="text-[38px]" small="text-muted" />{c.model === 'hybrid' && <p className="mt-0.5 text-small text-muted">+ <Money v={c.fixed} className="text-ink" /> {t('لكل مقطع مقبول', 'per accepted clip')}</p>}<div className="mt-1"><Terms c={c} /></div></div>}
      <Eligibility c={c} />
      <div className="border-t border-line-soft pt-3"><h3 className="mb-1 text-small font-semibold">{t('التعليمات', 'Instructions')}</h3><p className="text-small leading-relaxed">{p(c.brief)}</p></div>
      <Rules c={c} />
      <Calculator key={c.id} c={c} />
    </div><MoreBelow /></div>
  );
}
function Detail({ c }: { c: Campaign }) {
  const { p, motion } = useApp();
  return (
    <aside aria-label={p(c.name)} className="sticky top-[calc(var(--bar)+68px)] flex max-h-[calc(100svh-var(--bar)-206px)] flex-col overflow-hidden rounded-card bg-surface ring-1 ring-line max-md:hidden lg:top-[calc(var(--bar)+20px)] lg:max-h-[calc(100svh-var(--bar)-104px)]">
      <div className={cx('min-h-0 flex-1 overflow-y-auto p-5', motion === 'full' && 'animate-fade')} tabIndex={0} role="region" aria-label={p(c.name)}>
        <Body c={c} player />
      </div>
      <div className="border-t border-line p-4"><Next c={c} /></div>
    </aside>
  );
}
function DetailSheet({ c, open, onClose }: { c: Campaign; open: boolean; onClose: () => void }) {
  const { p } = useApp();
  return <Dialog open={open} onClose={onClose} title={p(c.name)} footer={<div className="w-full"><Next key={c.id} c={c} /></div>}><Body c={c} player={false} /></Dialog>;
}

/* ── Phone feed ──────────────────────────────────────────────────────────── */
function Film({ c, onOpen }: { c: Campaign; onOpen: () => void }) {
  const { t, p } = useApp();
  const day = useDay();
  const { joined } = useClipper();
  const left = pctLeft(c);
  // The film that crosses the middle of the screen plays. It is keyed on that, because a player that
  // gave way to another one while off screen would otherwise stay stopped when its turn comes.
  const box = useRef<HTMLElement>(null);
  const [mid, setMid] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const io = new IntersectionObserver(([e]) => setMid(!!e?.isIntersecting), { rootMargin: '-48% 0px -48% 0px' });
    io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <article ref={box} id={`film-${c.id}`} aria-label={p(c.name)} className="relative scroll-mt-[calc(var(--bar)+64px)]">
      <ClipPlayer key={mid ? 'on' : 'off'} media={c.media} label={p(c.name)} active={mid} soundClassName={cx('end-0.5 top-0.5', SMALL_SOUND)} className="aspect-[2/3] w-full" rounded="rounded-t-card" />
      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-10 rounded-b-card bg-surface ring-1 ring-line">
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 px-3.5 pt-3">
          <div className="min-w-0"><h2 className="d-4 truncate">{p(c.name)}</h2><Rate c={c} className="text-[25px]" small="text-muted" /></div>
          <Button v={joined.has(c.id) ? 'secondary' : 'primary'} onClick={onOpen}>{joined.has(c.id) ? t('التفاصيل', 'Details') : t('اقرأ وانضم', 'Read and join')}</Button>
        </div>
        <dl className="mt-2.5 grid grid-cols-4 divide-x divide-line-soft border-t border-line-soft text-center">
          {([[t('متبقٍ', 'Left'), <Percent key="a" v={left} />], [t('أدنى مشاهدات', 'Min views'), <span key="b" className="fig">{formatCount(c.minViews)}</span>], [t('سقف المقطع', 'Clip cap'), <span key="c" className="whitespace-nowrap"><span className="fig">{formatCount(c.clipCap / 100)}</span> <span className="text-micro font-medium">{t('ر.س', 'SAR')}</span></span>], [t('تنتهي', 'Ends'), <Txt key="d">{day(c.endsAt)}</Txt>]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse px-1 py-2"><dt className="text-micro text-muted">{k}</dt><dd className="text-[15px] font-semibold">{v}</dd></div>)}
        </dl>
      </div>
      <p className="mt-2.5 flex flex-wrap items-center gap-x-3 px-1 text-small text-muted"><span className="inline-flex gap-2">{c.platforms.map((x) => <PlatformTag key={x} name={x} withName={false} />)}</span><span><Txt>{p(c.clipLength)}</Txt></span>{joined.has(c.id) && <span className="font-semibold text-ok-fg">{t('أنت مشارك', 'Joined')}</span>}</p>
    </article>
  );
}
