import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { Figure, TotalFigure } from '@/lib/results/narrow';
import { SourcedNumber } from '@/components/ui/sourced-number';

/**
 * Views as a clipper and a client read them: the number, where it came from and when it was
 * read, never one without the others (D8, BR-4.2). Who read it is the agency's own.
 */
export async function ClipViews({ figure, locale, size }: { figure: Figure | null; locale: Locale; size?: 'md' | 'lg' }) {
  const t = await getTranslations('rewards');
  if (figure === null) return <p className="text-small text-muted">{t('views.none')}</p>;
  return (
    <SourcedNumber
      value={formatCount(figure.views)}
      unit={t('views.unit')}
      source={figure.source === 'api' ? 'platform' : 'manual'}
      sourceLabel={t(`source.${figure.source}`)}
      readAt={t('views.readAt', { when: formatDateTime(figure.captured_at, locale) })}
      size={size}
    />
  );
}

/** The views of many clips together, with the source they share, or that they do not. */
export async function TotalViews({ total, locale, size }: { total: TotalFigure; locale: Locale; size?: 'md' | 'lg' }) {
  const t = await getTranslations('results');
  const tr = await getTranslations('rewards');
  const { views, clips, source, latest_at: latest } = total;
  if (source === null || latest === null) return <p className="text-small text-muted">{tr('views.none')}</p>;
  return (
    <SourcedNumber
      value={formatCount(views)}
      unit={t('views.approved')}
      source={source === 'api' ? 'platform' : 'manual'}
      sourceLabel={source === 'mixed' ? t('source.mixed') : tr(`source.${source}`)}
      readAt={`${t('views.of', { count: clips, shown: formatCount(clips) })} · ${t('views.latest', { when: formatDateTime(latest, locale) })}`}
      size={size}
    />
  );
}

/** The one figure a screen is about: all the approved views, large, with where they came from under them. */
export async function KeyViews({ total, label, locale }: { total: TotalFigure; /** Above the figure, where other figures stand beside it. */ label?: string; locale: Locale }) {
  const t = await getTranslations('results');
  const tr = await getTranslations('rewards');
  const { views, clips, source, latest_at: latest } = total;
  if (source === null || latest === null) return <p className="text-small text-muted">{tr('views.none')}</p>;
  return (
    <div className="flex min-w-0 flex-col">
      {label ? <p className="text-micro font-medium text-muted group-data-on/cell:text-blue-700">{label}</p> : null}
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="num text-[34px] leading-tight font-black">{formatCount(views)}</span>
        <span className="text-label text-muted">{t('views.approved')}</span>
      </p>
      <p className="text-micro mt-1 text-muted">
        <span className="font-semibold">{source === 'mixed' ? t('source.mixed') : tr(`source.${source}`)}</span>
        {' · '}
        {t('views.of', { count: clips, shown: formatCount(clips) })}
        {' · '}
        {t('views.latest', { when: formatDateTime(latest, locale) })}
      </p>
    </div>
  );
}
