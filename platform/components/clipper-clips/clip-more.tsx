import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { MyClip } from '@/lib/clips/types';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { ClipLink } from '@/components/clips/clip-link';
import { TimeLeft } from '@/components/clips/time-left';
import { buttonClass } from '@/components/ui/button';

/** What a line of the list holds back: the clip's address in full, its moments, and the way to its page. */
export async function ClipMore({ clip, locale }: { clip: MyClip; locale: Locale }) {
  const t = await getTranslations('clipperClips.more');
  const fix = clip.status === 'needs_changes';
  const moments: [string, ReactNode][] = [[t('submitted'), <time key="s" dateTime={clip.submitted_at}>{formatDateTime(clip.submitted_at, locale)}</time>]];
  if (clip.decided_at !== null) moments.push([t('decided'), <time key="d" dateTime={clip.decided_at}>{formatDateTime(clip.decided_at, locale)}</time>]);
  if (fix && clip.fix_deadline !== null) moments.push([t('deadline'), <TimeLeft key="t" until={clip.fix_deadline} locale={locale} />]);
  return (
    <div className="mb-3 flex min-w-0 flex-wrap items-end justify-between gap-x-8 gap-y-4 rounded-control bg-paper p-4 lg:ms-15">
      <div className="flex min-w-0 flex-col gap-3">
        <ClipLink url={clip.url} platform={clip.platform} />
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          {moments.map(([label, value]) => (
            <div key={label} className="flex flex-col">
              <dt className="text-label text-muted">{label}</dt>
              <dd className="text-small font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {fix ? <p className="text-small">{t('fix')}</p> : null}
      </div>
      <Link href={`/clipper/clips/${clip.clip_id}${fix ? '#fix' : ''}`} className={buttonClass(fix ? 'primary' : 'secondary')}>
        {t(fix ? 'fixAction' : 'openAction')}
      </Link>
    </div>
  );
}
