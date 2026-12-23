import { getTranslations } from 'next-intl/server';
import type { ClipperClipView } from '@/lib/clips/offers';
import type { ClipperClipDetail } from '@/lib/clips/types';
import type { Locale } from '@/lib/i18n/routing';
import { TimeLeft, WaitedSince } from '@/components/clips/time-left';
import { LocalText } from '@/components/campaigns/long-text';
import { buttonClass } from '@/components/ui/button';
import { Stage } from '@/components/ui/stage';

/** Where the clip stands, in the clipper's words, and what they can do about it. */
export async function ClipStage({ detail, view, canAppeal = false, locale }: { detail: ClipperClipDetail; view: ClipperClipView; canAppeal?: boolean; locale: Locale }) {
  const t = await getTranslations('clipperClips.page.stage');
  const ta = await getTranslations('appeals.mine');
  const { clip, rounds } = detail;
  const last = rounds.at(-1);
  return (
    <Stage compact titleAs="h2" title={t(`${view}.title`)}>
      <p className="text-body max-w-[60ch] text-blue-on">{t(`${view}.body`)}</p>
      {view === 'waiting' ? (
        <p className="text-small text-blue-on">
          <WaitedSince since={clip.resubmitted_at ?? clip.submitted_at} locale={locale} />
        </p>
      ) : null}
      {view === 'rejected' && last && last.reason_label_ar !== null ? (
        <p className="text-body font-semibold">
          <LocalText ar={last.reason_label_ar} en={last.reason_label_en} locale={locale} />
        </p>
      ) : null}
      {view === 'fix' && clip.fix_deadline !== null ? (
        <>
          <p className="text-body font-semibold">
            <TimeLeft until={clip.fix_deadline} locale={locale} />
          </p>
          <div>
            <a href="#fix" className={buttonClass('on-stage')}>
              {t('fix.action')}
            </a>
          </div>
        </>
      ) : null}
      {canAppeal ? (
        <div>
          <a href="#appeal" className={buttonClass('on-stage')}>
            {ta('toAppeal')}
          </a>
        </div>
      ) : null}
    </Stage>
  );
}
