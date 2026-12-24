import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useApp } from '@/app/state';
import { campaign, clipReward, formatDay, PLATFORM, readings, type Clip, type ClipStatus, type Platform } from '@/data/demo';
import { formatCount } from '@/data/rules';
import { Spark } from '@/ui/charts';
import { Icon, PlatformIcon } from '@/ui/icons';
import { Button, ClipStatusBadge, Count, cx, Empty, FilterChip, Money, Panel, PlatformTag, Segmented, Select } from '@/ui/kit';
import { ScreenHead } from '@/shell/PanelShell';
import { useClipVideo } from '@/video/player';
import { ClipThumb, Poster, useViewer } from '@/video/viewer';
import { NewButton } from './Overview';
import { N, OpinionButtons, OpinionMark } from './parts';
import { DUHA, myClips, PLATFORMS, set, SUMMER, useStore, waiting } from './store';

type Status = 'all' | ClipStatus;

export function Clips() {
  const { t, p, motion } = useApp();
  const s = useStore();
  const [platform, setPlatform] = useState<Platform | 'all'>('all');
  const [status, setStatus] = useState<Status>('all');
  const [sort, setSort] = useState<'views' | 'new'>('views');
  const grid = useRef<HTMLUListElement>(null);
  const base = useMemo(() => myClips.filter((x) => (s.clipCampaign === 'all' || x.campaign === s.clipCampaign) && (platform === 'all' || x.platform === platform)), [s.clipCampaign, platform]);
  const shown = useMemo(() => base.filter((x) => status === 'all' || x.status === status).sort((a, b) => (sort === 'views' ? b.views - a.views || (b.reading ?? 0) - (a.reading ?? 0) : b.postedAt.localeCompare(a.postedAt) || b.views - a.views)), [base, status, sort]);
  const best = myClips.reduce((a, b) => (b.views > a.views ? b : a)).id;
  const list = shown.map((x) => x.id);
  const chips: { v: Status; label: string }[] = [
    { v: 'all', label: t('الكل', 'All') }, { v: 'approved', label: t('مقبول', 'Accepted') }, { v: 'review', label: t('قيد المراجعة', 'Under review') },
    { v: 'changes', label: t('بحاجة لتعديل', 'Needs an edit') }, { v: 'rejected', label: t('مرفوض', 'Rejected') },
  ];
  const first = useRef(true);
  useGSAP(() => {
    if (first.current) { first.current = false; return; }
    if (motion === 'calm') return;
    gsap.fromTo('[data-tile]', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', stagger: { each: 0.018, from: 'start' }, clearProps: 'transform,opacity' });
  }, { scope: grid, dependencies: [list.join()] });

  return (
    <>
      <ScreenHead title={t('المقاطع', 'Clips')} lead={<span className="max-sm:hidden">{t('القرار في كل مقطع للوكالة. تبدي رأيك قبل القرار.', 'The agency decides on every clip. You can give your opinion first.')}</span>} actions={<NewButton />} />
      <Awaiting />

      <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 py-1 md:mx-0 md:flex-wrap md:px-0">
        <Pick label={t('الحملة', 'Campaign')} value={s.clipCampaign} onChange={(v) => set({ clipCampaign: v as 'all' })} options={[['all', t('كل الحملات', 'All campaigns')], ['duha', p(DUHA.name)], ['summer', p(SUMMER.name)]]} />
        <Pick label={t('المنصة', 'Platform')} value={platform} onChange={(v) => setPlatform(v as Platform)} options={[['all', t('كل المنصات', 'All platforms')], ...PLATFORMS.map((k) => [k, p(PLATFORM[k])] as [string, string])]} />
        <span aria-hidden="true" className="mx-1.5 h-6 w-px shrink-0 bg-line" />
        <div role="group" aria-label={t('الحالة', 'Status')} className="flex gap-1.5">
          {chips.map((c) => <FilterChip key={c.v} on={status === c.v} onClick={() => setStatus(c.v)}>{c.label}<span className={cx('fig text-micro', status === c.v ? 'text-blue-300' : 'text-muted')}>{base.filter((x) => c.v === 'all' || x.status === c.v).length}</span></FilterChip>)}
        </div>
      </div>
      <div className="mt-3 mb-3 flex items-center justify-between gap-3">
        <p role="status" className="text-small text-muted"><N n={shown.length} noun="clip" /></p>
        <Segmented value={sort} onChange={setSort} label={t('الترتيب', 'Sort by')} options={[{ v: 'views', label: t('الأعلى مشاهدة', 'Most viewed') }, { v: 'new', label: t('الأحدث', 'Newest') }]} />
      </div>

      {shown.length === 0 ? (
        <div className="rounded-card bg-surface ring-1 ring-line"><Empty icon="clip" title={t('لا مقاطع هنا', 'No clips here')} body={t('اختر حالة أخرى، أو اعرض المقاطع كلها.', 'Choose another status, or show every clip.')} action={<Button v="secondary" onClick={() => { setStatus('all'); setPlatform('all'); set({ clipCampaign: 'all' }); }}>{t('اعرض كل المقاطع', 'Show all clips')}</Button>} /></div>
      ) : (
        <ul ref={grid} className="grid grid-cols-3 gap-x-2 gap-y-3.5 md:grid-cols-4 md:gap-x-2.5 md:gap-y-4 lg:grid-cols-5 lg:gap-x-3 xl:grid-cols-6">
          {shown.map((x) => <Tile key={x.id} x={x} list={list} best={x.id === best} />)}
        </ul>
      )}
      <p className="mt-6 border-t border-line pt-3 text-micro text-muted">{t('تعرض المعاينة 18 مقطعاً من 67 سُلّمت للحملتين. المبالغ محاكاة.', 'This preview shows 18 of the 67 clips submitted to both campaigns. Amounts are simulated.')}</p>
    </>
  );
}

function Pick({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return <span className="max-w-[150px] shrink-0 md:max-w-[210px]"><Select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-10! w-full truncate py-0 text-small! font-semibold">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></span>;
}

/** The only part of this screen that asks for something. */
function Awaiting() {
  const { t, p } = useApp();
  const { opinions } = useStore();
  const left = waiting.filter((x) => !opinions[x.id]).length;
  return (
    <Panel className="mb-5 overflow-hidden" pad={false} title={t('بانتظار رأيك', 'Waiting for your opinion')}
      action={<span role="status" className="text-small text-muted">{left ? t('اختياري. القرار للوكالة.', 'Optional. The agency decides.') : t('أبديت رأيك في الكل. القرار للوكالة.', 'You reviewed them all. The agency decides.')}</span>}>
      <ul className="no-scrollbar flex overflow-x-auto pb-4 pt-2 max-md:snap-x max-md:scroll-px-4 md:grid md:grid-cols-3">
        {waiting.map((x) => (
          <li key={x.id} className="flex w-[322px] shrink-0 snap-start gap-3.5 border-s border-line-soft ps-4 pe-3 first:border-0 md:w-auto md:px-5">
            <ClipThumb x={x} list={waiting.map((w) => w.id)} audience="advertiser" className="w-[84px] shrink-0 self-start" />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="line-clamp-2 text-[15px] leading-snug font-semibold">{p(x.title)}</p>
              <p className="mt-1 truncate text-micro text-muted">{p(campaign(x.campaign).name)}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-micro text-muted"><PlatformTag name={x.platform} /><span>{t('منذ ', '')}<N n={x.waitingHours ?? 0} noun="hour" />{t('', ' ago')}</span></p>
              <p className="mt-1 text-micro text-muted"><Count v={x.reading ?? 0} className="text-[15px] text-ink" /> {t('آخر قراءة، لم تُعتمد', 'latest reading, not approved')}</p>
              <OpinionButtons x={x} words className="mt-auto pt-2" />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** One clip. It plays without sound while the pointer rests on it, and opens on click. */
function Tile({ x, list, best }: { x: Clip; list: string[]; best: boolean }) {
  const { t, p, lang } = useApp();
  const { open } = useViewer();
  const { opinions } = useStore();
  const [over, setOver] = useState(false);
  const [focus, setFocus] = useState(false);
  const v = useClipVideo({ media: x.media, active: over, loop: false });
  const opinion = opinions[x.id];
  const show = over || focus;
  const n = x.views || x.reading || 0;
  return (
    <li data-tile className="min-w-0">
      <button type="button" onClick={() => open(x.id, list, 'advertiser')} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(true); }} onPointerLeave={() => setOver(false)}
        onFocus={(e) => setFocus(e.currentTarget.matches(':focus-visible'))} onBlur={() => setFocus(false)}
        aria-label={t(`شاهد «${x.title.ar}»، ${PLATFORM[x.platform].ar}، ${formatCount(n)} ${x.views ? 'مشاهدة معتمدة' : 'في آخر قراءة'}`, `Watch “${p(x.title)}”, ${PLATFORM[x.platform].en}, ${formatCount(n)} ${x.views ? 'approved views' : 'in the latest reading'}`)}
        className={cx('relative block aspect-[9/16] w-full overflow-hidden rounded-[10px] bg-ink text-surface md:rounded-card', best && 'ring-2 ring-blue-600 ring-offset-2 ring-offset-paper')}>
        <Poster media={x.media} />
        <video {...v.props} aria-hidden="true" tabIndex={-1} className={cx('absolute inset-0 size-full object-cover transition-opacity duration-200', v.playing ? 'opacity-100' : 'opacity-0')} />
        <span className="absolute start-1.5 top-1.5 flex flex-col items-start gap-1 md:start-2 md:top-2">
          {best && <span className="rounded-chip bg-blue-600 px-2 py-1 text-[11.5px] leading-none font-semibold">{t('الأعلى مشاهدة', 'Most watched')}</span>}
          {x.status !== 'approved' && <ClipStatusBadge s={x.status} />}
        </span>
        <span className={cx('absolute inset-x-1.5 bottom-1.5 flex items-center justify-between transition-opacity duration-150 md:inset-x-2 md:bottom-2', show && 'opacity-0')}>
          <span className="flex h-6 items-center gap-1 rounded-chip bg-ink/70 px-1.5"><Icon name="play" size={11} /><Count v={n} className="text-[13px] md:text-[14px]" /></span>
          <span className="grid size-6 place-items-center rounded-chip bg-ink/70"><PlatformIcon name={x.platform} size={12} /></span>
        </span>
        <span aria-hidden="true" className={cx('absolute inset-x-0 bottom-0 grid gap-1.5 bg-ink/88 p-3 text-start text-micro transition-transform duration-200 ease-out-soft', show ? 'translate-y-0' : 'translate-y-full')}>
          <span className="flex items-end justify-between gap-2"><Count v={n} className="text-[20px]" /><Spark values={readings(x)} width={52} height={20} className="text-blue-300" /></span>
          <span className="text-blue-on">{x.views ? t('مشاهدة معتمدة', 'approved views') : t('آخر قراءة، لم تُعتمد', 'latest reading, not approved')}</span>
          <span className="flex items-center justify-between gap-2 border-t border-surface/20 pt-1.5"><span className="text-blue-on">{t('صُرف عليه', 'Spent')}</span>{x.status === 'approved' ? <Money v={clipReward(x).total} className="text-[14px]" /> : <span>–</span>}</span>
          <span className="flex items-center justify-between gap-2"><span className="text-blue-on">{t('نُشر', 'Posted')}</span><span>{formatDay(x.postedAt, lang)}</span></span>
        </span>
      </button>
      <div className="mt-2 px-0.5">
        <p className="truncate text-[12px] font-semibold md:text-[13.5px]">{p(x.title)}</p>
        <p className="flex min-h-5 items-center justify-between gap-2 text-[11.5px] text-muted md:text-micro"><span dir="ltr" className="truncate">{x.handle}</span>{opinion && <OpinionMark v={opinion.v} className="shrink-0 max-md:[&]:hidden" />}</p>
      </div>
    </li>
  );
}
