import { useEffect, useState } from 'react';
import { useApp } from '@/app/state';
import { PLATFORM, type Platform } from '@/data/demo';
import { Icon, PlatformIcon } from '@/ui/icons';
import { buttonClass, cx } from '@/ui/kit';

export interface ExternalClip { platform: Platform; id: string; url: string; embed: string }

/**
 * Turns a public post link into the platform's own official player address.
 * Returns null for anything else; no page is scraped and no file is downloaded.
 */
export function parseClipUrl(input: string): ExternalClip | null {
  let u: URL;
  try { u = new URL(input.trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^(www|m)\./, '');
  let m: RegExpMatchArray | null;
  if (host === 'tiktok.com' && (m = u.pathname.match(/^\/(@[\w.]+)\/video\/(\d{6,25})/)))
    return { platform: 'tiktok', id: m[2]!, url: `https://www.tiktok.com/${m[1]}/video/${m[2]}`, embed: `https://www.tiktok.com/player/v1/${m[2]}?controls=1&rel=0` };
  if (host === 'instagram.com' && (m = u.pathname.match(/^\/(?:[\w.]+\/)?(?:reel|reels|p)\/([\w-]{5,20})/)))
    return { platform: 'instagram', id: m[1]!, url: `https://www.instagram.com/reel/${m[1]}/`, embed: `https://www.instagram.com/reel/${m[1]}/embed` };
  if ((host === 'youtube.com' && (m = u.pathname.match(/^\/shorts\/([\w-]{11})/))) || (host === 'youtu.be' && (m = u.pathname.match(/^\/([\w-]{11})/))))
    return { platform: 'youtube', id: m[1]!, url: `https://www.youtube.com/shorts/${m[1]}`, embed: `https://www.youtube-nocookie.com/embed/${m[1]}?playsinline=1&rel=0` };
  return null;
}

/** A click-to-load official player. Nothing is requested from the platform before the click. */
export function EmbedPlayer({ source, className = '' }: { source: ExternalClip; className?: string }) {
  const { t, p } = useApp();
  const [open, setOpen] = useState(false);
  const [blocked, setBlocked] = useState(false); // this page's own rules refuse outside players
  useEffect(() => {
    if (!open) return;
    const refused = (e: SecurityPolicyViolationEvent) => { if (/^(frame|child|default)-src/.test(e.effectiveDirective || e.violatedDirective)) setBlocked(true); };
    document.addEventListener('securitypolicyviolation', refused);
    return () => document.removeEventListener('securitypolicyviolation', refused);
  }, [open]);
  const name = p(PLATFORM[source.platform]);
  return (
    <div className={cx('on-dark relative grid aspect-[9/16] overflow-hidden rounded-card bg-ink text-surface', className)}>
      {blocked ? (
        <p role="status" className="grid place-content-center justify-items-center gap-3 p-5 pb-16 text-center text-small"><PlatformIcon name={source.platform} size={34} />{t(`هذه المعاينة الخاصة لا تسمح بمشغّلات خارجية. يفتح المقطع في ${name}.`, `This private preview does not allow outside players. The clip opens on ${name}.`)}</p>
      ) : open ? (
        <iframe src={source.embed} title={t(`مشغّل ${name}`, `${name} player`)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 size-full" />
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="grid place-content-center justify-items-center gap-3 p-4 -outline-offset-4"><PlatformIcon name={source.platform} size={34} /><span className="text-small font-semibold">{t(`شغّل من ${name}`, `Play from ${name}`)}</span></button>
      )}
      <a href={source.url} target="_blank" rel="noopener noreferrer" className={buttonClass('white', 'sm', 'absolute inset-x-3 bottom-3 z-10')}><Icon name="external" size={15} />{t('افتح المقطع الأصلي', 'Open the original')}</a>
    </div>
  );
}
