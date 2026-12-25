'use client';

import { createContext, startTransition, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useApp } from './app';
import { campaign, clip, clipReward, formatDay, readAt, type Clip, type MediaKey } from './data';
import { Icon } from './icons';
import { ClipStatusBadge, Count, cx, DemoTag, Dialog, IconButton, Money, PlatformTag, SourceTag } from './kit';
import { ClipPlayer, PlaceholderTag, poster } from './player';

interface Viewer { open: (id: string, list?: string[]) => void }
const Ctx = createContext<Viewer>({ open: () => {} });
export const useViewer = () => useContext(Ctx);

export function ViewerProvider({ children }: { children: ReactNode }) {
  const { t, lang, dir } = useApp();
  const [s, setS] = useState<{ id: string; list: string[] } | null>(null);
  const open = useCallback<Viewer['open']>((id, list = [id]) => startTransition(() => setS({ id, list })), []);
  const value = useMemo(() => ({ open }), [open]);
  const x = s ? clip(s.id) : null;
  const i = s ? s.list.indexOf(s.id) : -1;
  const step = (d: number) => setS((v) => { if (!v) return v; const n = v.list[(v.list.indexOf(v.id) + d + v.list.length) % v.list.length]; return n ? { ...v, id: n } : v; });
  const many = (s?.list.length ?? 0) > 1;
  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={!!s} onClose={() => setS(null)} title={x ? t(x.title) : ''} wide>
        {x && s && (
          <div className="grid gap-5 md:grid-cols-[minmax(0,300px)_1fr]" onKeyDown={(e) => { if (!many) return; if (e.key === 'ArrowRight') step(dir === 'rtl' ? -1 : 1); if (e.key === 'ArrowLeft') step(dir === 'rtl' ? 1 : -1); }}>
            <ClipPlayer key={x.id} media={x.media} label={t(x.title)} active eager className="mx-auto aspect-[9/16] w-full max-w-[250px] md:max-w-none"><PlaceholderTag className="absolute start-2.5 top-4" /></ClipPlayer>
            <div className="grid content-start gap-4">
              <div className="flex flex-wrap items-center gap-2"><ClipStatusBadge s={x.status} /><PlatformTag name={x.platform} className="text-small text-muted" /><span dir="ltr" className="text-small text-muted">{x.handle}</span><DemoTag className="text-muted" /></div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line-soft py-4">
                {x.views > 0 ? <Fact label={t('viewer.approvedViews')}><Count v={x.views} className="text-[24px]" /></Fact>
                  /* As in the client's own dashboard: approved readings only (BR-4.3). */
                  : <Fact label={t('viewer.views')}><span className="text-small text-muted">{x.status === 'rejected' ? t('viewer.notCounted') : t('viewer.shownOnceApproved')}</span></Fact>}
                <Fact label={t('viewer.spent')}>{x.status === 'approved' ? <Money v={clipReward(x).total} className="text-[24px]" sim /> : <span className="text-small text-muted">{x.status === 'rejected' ? t('viewer.nothingClipWasRejected') : t('viewer.countedOnceAccepted')}</span>}</Fact>
                <Fact label={t('viewer.campaign')}><span className="text-small font-medium">{t(campaign(x.campaign).name)}</span></Fact>
                <Fact label={t('viewer.posted')}><span className="text-small font-medium">{formatDay(x.postedAt, lang, true)}</span></Fact>
              </dl>
              {x.views > 0 && <SourceTag source={x.source} at={readAt(x)} />}
              {x.reason && <div className="rounded-control bg-line-soft p-3 text-small"><p className="font-semibold">{t(x.reason.text)}</p></div>}
              <p className="flex gap-2 text-micro text-muted"><Icon name="info" size={15} className="mt-0.5" />{t('viewer.placeholderMadePreviewSoThere')}</p>
              {many && <div className="flex items-center gap-1"><IconButton icon="next" label={t('viewer.previous')} className="[&_svg]:rotate-180 ring-1 ring-line" onClick={() => step(-1)} /><IconButton icon="next" label={t('viewer.next')} className="ring-1 ring-line" onClick={() => step(1)} /><span className="fig ms-2 text-small text-muted">{i + 1} / {s.list.length}</span></div>}
            </div>
          </div>
        )}
      </Dialog>
    </Ctx.Provider>
  );
}
function Fact({ label, children }: { label: string; children: ReactNode }) { return <div className="min-w-0"><dt className="text-micro text-muted">{label}</dt><dd className="mt-0.5">{children}</dd></div>; }

/** A still of a clip that opens the viewer. The poster is the content; the glyph says it plays. */
export function ClipThumb({ x, list, className = '', glyph = 'md' }: { x: Clip; list?: string[]; className?: string; glyph?: 'sm' | 'md' }) {
  const { t } = useApp();
  const { open } = useViewer();
  return (
    <button type="button" onClick={() => open(x.id, list)} aria-label={t('viewer.watch', { title: t(x.title) })} className={cx('group/th relative block aspect-[9/16] overflow-hidden rounded-[8px] bg-ink', className)}>
      <Poster media={x.media} className="transition-transform duration-300 ease-out-soft group-hover/th:scale-[1.05]" />
      <span className={cx('absolute inset-0 m-auto grid place-items-center rounded-full bg-surface/92 text-blue-700', glyph === 'sm' ? 'size-6' : 'size-10')}><Icon name="play" size={glyph === 'sm' ? 12 : 18} /></span>
    </button>
  );
}
export function Poster({ media, className = '' }: { media: MediaKey | 'wide' | 'wideraw'; className?: string }) {
  return <img src={poster(media)} alt="" loading="lazy" decoding="async" className={cx('absolute inset-0 size-full object-cover', className)} />;
}
