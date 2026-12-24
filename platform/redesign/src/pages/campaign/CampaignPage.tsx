import { useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { BRAND, useApp } from '@/app/state';
import { clips } from '@/data/demo';
import { Icon, Mark } from '@/ui/icons';
import { Button, buttonClass, cx, Money, Segmented } from '@/ui/kit';
import '@/pages/advertiser/parts'; // adds the opinion buttons to the clip viewer
import { setOpinion, useStore } from '@/pages/advertiser/store';
import { AdvertiserView, PauseDialog, type PauseRequest } from './AdvertiserView';
import { ClipperView } from './ClipperView';
import type { ClipFilter, ClipMode } from './Clips';
import { arCount, DUHA, type View } from './parts';
import { Stage } from './Stage';

/**
 * One campaign, seen by the two people it concerns. #campaign is the advertiser's page and
 * #campaign-clipper the clipper's: same episode, same clips, and only what each may know.
 */
export default function CampaignPage() {
  const { t, p, sub, go, href, motion } = useApp();
  const view: View = sub === 'clipper' ? 'clipper' : 'advertiser';
  const [cut, setCut] = useState('c01');
  const [filter, setFilter] = useState<ClipFilter>('all');
  const [mode, setMode] = useState<ClipMode>('wall');
  const { opinions: said } = useStore(); // the dashboard's own store, so an opinion given in one place shows in the other
  const opinions = useMemo(() => Object.fromEntries(Object.entries(said).flatMap(([id, o]) => (o ? [[id, o.v]] : []))), [said]);
  const [pause, setPause] = useState<PauseRequest | null>(null);
  const [asking, setAsking] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const waiting = clips.filter((x) => x.campaign === 'duha' && x.status === 'review' && !opinions[x.id]).length;

  const toClips = () => {
    setFilter(waiting ? 'review' : 'all');
    if (waiting) setMode('table');
    document.getElementById('clips')?.scrollIntoView({ behavior: motion === 'full' ? 'smooth' : 'instant', block: 'start' });
  };
  const last = useRef(view);
  useGSAP(() => {
    if (last.current === view) return;
    last.current = view;
    if (motion === 'full') gsap.from(body.current, { opacity: 0, y: 20, duration: 0.4, ease: 'power2.out', clearProps: 'transform,opacity' });
  }, { scope: body, dependencies: [view, motion] });

  const review = waiting ? t(`أبدِ رأيك في ${arCount(waiting, 'مقطع واحد', 'مقطعين', 'مقاطع', 'مقطعاً', 'مقطع')}`, `Give your opinion on ${waiting} ${waiting === 1 ? 'clip' : 'clips'}`) : t('اعرض كل المقاطع', 'See all clips');
  const submit = t('سلّم مقطعاً', 'Submit a clip');
  const action = view === 'advertiser'
    ? <Button s="lg" onClick={toClips}>{review}</Button>
    : <a href={href('clipper', 'submit')} className={buttonClass('primary', 'lg')}><Icon name="upload" size={19} />{submit}</a>;
  const second = view === 'advertiser' && !pause ? <Button v="outlineWhite" s="sm" className="max-desk:!hidden !h-11 !ring-0 !text-blue-on" onClick={() => setAsking(true)}>{t('اطلب إيقاف الحملة', 'Request a pause')}</Button> : pause && view === 'advertiser' ? <p className="flex items-center min-h-11 justify-center gap-2 text-small text-blue-on"><Icon name="clock" size={16} />{t('طلب الإيقاف بانتظار رد الوكالة', 'Pause request sent to the agency')}</p> : null;

  return (
    <div className="pb-[76px] md:pb-0">
      <a href="#main-content" onClick={(e) => { e.preventDefault(); document.getElementById('main-content')?.focus(); }} className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-14 focus:z-[70] focus:rounded-control focus:bg-surface focus:px-4 focus:py-2">{t('تخطَّ إلى المحتوى', 'Skip to content')}</a>
      <header className="sticky top-(--bar) z-50 border-b border-line bg-surface">
        <div className="shell flex h-14 items-center gap-1.5 md:gap-3">
          <a href={href('home')} aria-label={p(BRAND)} className="flex min-h-11 items-center gap-2.5"><Mark size={28} /><span className="hidden font-display text-[22px] leading-none font-black md:inline">{p(BRAND)}</span></a>
          <span aria-hidden="true" className="ms-2 hidden h-6 w-px bg-line md:block" />
          <a href={href(view)} className="inline-flex min-h-11 items-center gap-1.5 rounded-control px-2 text-small font-semibold text-muted transition-colors hover:text-ink">
            <span className="rotate-180"><Icon name="chevron" size={18} /></span><span className="whitespace-nowrap">{view === 'advertiser' ? t('لوحة المعلن', 'Dashboard') : t('لوحة الكليبر', 'Dashboard')}</span>
          </a>
          <Segmented className="ms-auto" value={view} onChange={(v) => go('campaign', v === 'clipper' ? 'clipper' : '')} label={t('من ينظر إلى الحملة', 'Who is looking at the campaign')}
            options={(['advertiser', 'clipper'] as const).map((v) => {
              const short = v === 'advertiser' ? t('المعلن', 'Advertiser') : t('الكليبر', 'Clipper');
              return { v, label: <><span className="md:hidden">{short}</span><span className="hidden md:inline">{v === 'advertiser' ? t('كما يراها المعلن', 'As the advertiser sees it') : t('كما يراها الكليبر', 'As the clipper sees it')}</span></> };
            })} />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Stage view={view} selected={cut} onSelect={setCut} action={action} second={second} />
        <div ref={body}>
          {view === 'advertiser'
            ? <AdvertiserView filter={filter} setFilter={setFilter} mode={mode} setMode={setMode} opinions={opinions} setOpinion={(id, v) => setOpinion(id, { v })} pause={pause} askPause={() => setAsking(true)} />
            : <ClipperView />}
        </div>
      </main>
      <div className={cx('fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden')}>
        <div className="shell flex items-center gap-4 py-3 [&>a]:flex-1 [&>button]:flex-1">
          {view === 'clipper' && <p className="shrink-0 leading-tight"><Money v={DUHA.rate} className="text-[21px]" /><span className="block text-micro text-muted">{t('لكل 1,000 مشاهدة', 'per 1,000 views')}</span></p>}
          {action}
        </div>
      </div>
      <PauseDialog open={asking} onClose={() => setAsking(false)} onSend={(r) => { setPause(r); setAsking(false); }} />
    </div>
  );
}
