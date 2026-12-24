import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, clip, clipReward, formatDay, readAt, type Clip, type MediaKey } from '@/data/demo';
import { Icon } from '@/ui/icons';
import { ClipStatusBadge, Count, cx, DemoTag, Dialog, IconButton, Money, PlatformTag, SourceTag } from '@/ui/kit';
import { ClipPlayer, PlaceholderTag, poster } from './player';

/** Who is looking. It decides which facts the viewer may show (BR-8.3). */
export type Audience = 'advertiser' | 'clipper' | 'agency';
interface Viewer { open: (id: string, list?: string[], audience?: Audience) => void }
const Ctx = createContext<Viewer>({ open: () => {} });
export const useViewer = () => useContext(Ctx);
/** What a side of the business adds under a clip's facts, such as the client's opinion buttons. Set by that side's own screens. */
export const viewerExtra: Partial<Record<Audience, (x: Clip) => ReactNode>> = {};

export function ViewerProvider({ children }: { children: ReactNode }) {
  const { t, p, lang, dir } = useApp();
  const [s, setS] = useState<{ id: string; list: string[]; audience: Audience } | null>(null);
  const open = useCallback<Viewer['open']>((id, list = [id], audience = 'advertiser') => setS({ id, list, audience }), []);
  const value = useMemo(() => ({ open }), [open]);
  const x = s ? clip(s.id) : null;
  const i = s ? s.list.indexOf(s.id) : -1;
  const step = (d: number) => setS((v) => { if (!v) return v; const n = v.list[(v.list.indexOf(v.id) + d + v.list.length) % v.list.length]; return n ? { ...v, id: n } : v; });
  const many = (s?.list.length ?? 0) > 1;
  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={!!s} onClose={() => setS(null)} title={x ? p(x.title) : ''} wide>
        {x && s && (
          <div className="grid gap-5 md:grid-cols-[minmax(0,300px)_1fr]" onKeyDown={(e) => { if (!many) return; if (e.key === 'ArrowRight') step(dir === 'rtl' ? -1 : 1); if (e.key === 'ArrowLeft') step(dir === 'rtl' ? 1 : -1); }}>
            <ClipPlayer key={x.id} media={x.media} label={p(x.title)} active eager className="mx-auto aspect-[9/16] w-full max-w-[250px] md:max-w-none"><PlaceholderTag className="absolute start-2.5 top-4" /></ClipPlayer>
            <div className="grid content-start gap-4">
              <div className="flex flex-wrap items-center gap-2"><ClipStatusBadge s={x.status} /><PlatformTag name={x.platform} className="text-small text-muted" /><span dir="ltr" className="text-small text-muted">{x.handle}</span><DemoTag className="text-muted" /></div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line-soft py-4">
                {x.views > 0 ? <Fact label={t('مشاهدات معتمدة', 'Approved views')}><Count v={x.views} className="text-[24px]" /></Fact>
                  : s.audience === 'agency' ? <Fact label={t('آخر قراءة، لم تُعتمد', 'Latest reading, not approved')}><Count v={x.reading ?? 0} className="text-[24px]" /></Fact>
                    /* Clients and clippers see approved readings only (BR-4.3). */
                    : <Fact label={t('المشاهدات', 'Views')}><span className="text-small text-muted">{x.status === 'rejected' ? t('لا تُحتسب', 'Not counted') : t('تظهر بعد اعتمادها', 'Shown once approved')}</span></Fact>}
                <Fact label={s.audience !== 'clipper' ? t('صُرف عليه', 'Spent on it') : x.handle === '@rayan.demo' ? t('مكافأتك', 'Your reward') : t('المكافأة', 'Reward')}>{x.status === 'approved' ? <Money v={clipReward(x).total} className="text-[24px]" sim /> : <span className="text-small text-muted">{x.status === 'rejected' ? t('لا شيء، المقطع مرفوض', 'Nothing, the clip was rejected') : t('يُحتسب بعد القبول', 'Counted once accepted')}</span>}</Fact>
                <Fact label={t('الحملة', 'Campaign')}><span className="text-small font-medium">{p(campaign(x.campaign).name)}</span></Fact>
                <Fact label={t('نُشر في', 'Posted on')}><span className="text-small font-medium">{formatDay(x.postedAt, lang, true)}</span></Fact>
              </dl>
              {x.views > 0 && <SourceTag source={x.source} at={readAt(x)} />}
              {x.reason && <div className="rounded-control bg-line-soft p-3 text-small"><p className="font-semibold">{p(x.reason.text)}</p>{s.audience !== 'advertiser' && <p className="text-muted">{p(x.reason.note)}</p>}</div>}
              {viewerExtra[s.audience]?.(x)}
              <p className="flex gap-2 text-micro text-muted"><Icon name="info" size={15} className="mt-0.5" />{t('مقطع مؤقت من إعدادنا لهذه المعاينة، فلا رابط أصلي له. المقاطع الحقيقية تُفتح من هنا على منصتها.', 'A placeholder made for this preview, so there is no original post. Real clips open on their platform from here.')}</p>
              {many && <div className="flex items-center gap-1"><IconButton icon="chevron" label={t('السابق', 'Previous')} className="[&_svg]:rotate-180 ring-1 ring-line" onClick={() => step(-1)} /><IconButton icon="chevron" label={t('التالي', 'Next')} className="ring-1 ring-line" onClick={() => step(1)} /><span className="fig ms-2 text-small text-muted">{i + 1} / {s.list.length}</span></div>}
            </div>
          </div>
        )}
      </Dialog>
    </Ctx.Provider>
  );
}
function Fact({ label, children }: { label: string; children: ReactNode }) { return <div className="min-w-0"><dt className="text-micro text-muted">{label}</dt><dd className="mt-0.5">{children}</dd></div>; }

/** A still of a clip that opens the viewer. The poster is the content; the glyph says it plays. */
export function ClipThumb({ x, list, audience, className = '', glyph = 'md' }: { x: Clip; list?: string[]; audience?: Audience; className?: string; glyph?: 'sm' | 'md' }) {
  const { t, p } = useApp();
  const { open } = useViewer();
  return (
    <button type="button" onClick={() => open(x.id, list, audience)} aria-label={t(`شاهد: ${x.title.ar}`, `Watch: ${p(x.title)}`)} className={cx('group/th relative block aspect-[9/16] overflow-hidden rounded-[8px] bg-ink', className)}>
      <Poster media={x.media} className="transition-transform duration-300 ease-out-soft group-hover/th:scale-[1.05]" />
      <span className={cx('absolute inset-0 m-auto grid place-items-center rounded-full bg-surface/92 text-blue-700', glyph === 'sm' ? 'size-6' : 'size-10')}><Icon name="play" size={glyph === 'sm' ? 12 : 18} /></span>
    </button>
  );
}
export function Poster({ media, className = '' }: { media: MediaKey | 'wide' | 'wideraw'; className?: string }) {
  return <img src={poster(media)} alt="" loading="lazy" decoding="async" className={cx('absolute inset-0 size-full object-cover', className)} />;
}
